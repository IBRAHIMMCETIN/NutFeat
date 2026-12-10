import { Feather } from "@expo/vector-icons";
import {
  ACTIVITY_LEVEL_LABELS_TR,
  CONSENT_LABELS_TR,
  DEFAULT_STEPS_TARGET,
  GENDER_LABELS_TR,
  NUTRITION_GOAL_LABELS_TR,
  ageFromBirthDate,
  compareMeasurementsChronologically,
  isoDateInTimeZone,
  type ClientConsentType,
  type ClientProfile,
  type NotificationPrefs,
} from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState, type ComponentProps } from "react";
import { Alert, Platform, Pressable, Switch, Text, View } from "react-native";
import { Avatar } from "../components/Avatar";
import { BrandMark } from "../components/Brand";
import { DietaryPreferencesForm } from "../components/DietaryPreferencesForm";
import { ClientProfileForm } from "../components/ClientProfileForm";
import { Body, Card, ErrorText, Eyebrow, Heading, Screen, softList } from "../components/ui";
import { useAuth } from "../lib/auth";
import { isoToTr } from "../lib/date-input";
import { successHaptic, tapHaptic } from "../lib/haptics";
import { useClientId, useMe, useMeasurements, useToday } from "../lib/queries";
import { healthProvider, useHealthLinkEnabled, useHealthSync, useToggleHealthLink } from "../lib/health";
import { fileSize, putFileToS3 } from "../lib/upload";

type FeatherName = ComponentProps<typeof Feather>["name"];

const PREF_ROWS: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
  { key: "mealReminders", label: "Öğün hatırlatıcıları", hint: "Plandaki öğün saatlerinde" },
  { key: "waterReminders", label: "Su hatırlatıcıları", hint: "11:00, 15:00 ve 19:00" },
  { key: "supplementReminders", label: "Akşam takviye hatırlatması", hint: "21:00" },
  {
    key: "dietitianComments",
    label: "Diyetisyen geri bildirimleri",
    hint: "Yorum, tahlil değerlendirmesi, yeni plan",
  },
];

type AvatarSource = "camera" | "library";

/** Profil fotoğrafı (kamera veya galeri): kare kırpılmış, 512 px JPEG (~80 KB) olarak doğrudan S3'e yüklenir. */
async function pickAvatar(source: AvatarSource): Promise<string | null> {
  if (source === "camera") {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) throw new Error("Kamera izni verilmedi.");
  } else if (Platform.OS === "ios") {
    const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!p.granted) throw new Error("Fotoğraf erişim izni verilmedi.");
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
    exif: false,
  };
  const res =
    source === "camera"
      ? await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front })
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return null;
  const ctx = ImageManipulator.manipulate(asset.uri);
  ctx.resize({ width: 512, height: 512 });
  const saved = await (await ctx.renderAsync()).saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  return saved.uri;
}

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("tr-TR");

/** Profil özeti satırı (ikon + etiket + değer). */
function InfoRow({ icon, label, value }: { icon: FeatherName; label: string; value: string }) {
  return (
    <View style={softList.item}>
      <Feather name={icon} size={16} color="#9C7A47" />
      <View style={softList.text}>
        <Body className="text-xs leading-[18px]">{label}</Body>
        <Text className="font-sans-medium text-sm leading-5 text-text-primary" selectable>
          {value}
        </Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { api, signOut, state } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  const measurements = useMeasurements();
  const profile = me.data?.profile as ClientProfile | null | undefined;
  const name = profile?.fullName ?? (state.status === "signedIn" ? state.user.name : "");

  const avatar = useMutation({
    mutationFn: async (source: AvatarSource | "remove") => {
      if (source === "remove") return api.setAvatar(null);
      const uri = await pickAvatar(source);
      if (!uri) return null;
      const sizeBytes = await fileSize(uri);
      const ticket = await api.avatarUploadUrl({ mimeType: "image/jpeg", sizeBytes });
      await putFileToS3(ticket, uri);
      return api.setAvatar(ticket.key);
    },
    onSuccess: (r) => {
      if (r) successHaptic();
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });
  const chooseAvatar = () => {
    tapHaptic();
    Alert.alert("Profil fotoğrafı", "Yeni fotoğrafı nereden eklemek istersiniz?", [
      { text: "Kamera ile çek", onPress: () => avatar.mutate("camera") },
      { text: "Galeriden seç", onPress: () => avatar.mutate("library") },
      ...(me.data?.avatarUrl
        ? [
            {
              text: "Fotoğrafı kaldır",
              style: "destructive" as const,
              onPress: () => avatar.mutate("remove"),
            },
          ]
        : []),
      { text: "Vazgeç", style: "cancel" as const },
    ]);
  };
  const confirmSignOut = () =>
    Alert.alert(
      "Güvenli çıkış",
      "Oturumunuz bu cihazda kapatılacak ve önbellekteki verileriniz temizlenecek.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Çıkış yap", style: "destructive", onPress: () => void signOut() },
      ],
    );
  const dietitian = me.data?.dietitian ?? null;
  const age = profile?.birthDate ? ageFromBirthDate(profile.birthDate, isoDateInTimeZone(new Date())) : null;
  const latestWeight = [...(measurements.data?.items ?? [])]
    .sort(compareMeasurementsChronologically)
    .at(-1)?.weightKg;
  const prefs = useMutation({
    mutationFn: (patch: Partial<NotificationPrefs>) => api.updateNotificationPrefs(patch),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["me"] }),
  });

  return (
    <Screen>
      <View className="flex-row items-center gap-3 pt-2">
        <Pressable onPress={() => router.back()} hitSlop={12} className="rounded-full p-1">
          <Feather name="chevron-left" size={24} color="#2B241E" />
        </Pressable>
        <View className="flex-1 gap-1">
          <Eyebrow>Hesabım</Eyebrow>
          <Heading className="text-3xl">Profilim</Heading>
        </View>
        <BrandMark size={44} />
      </View>

      <Card className="items-center gap-3 py-8">
        <Pressable
          onPress={chooseAvatar}
          accessibilityRole="button"
          accessibilityLabel="Profil fotoğrafını değiştir"
        >
          <Avatar name={name} uri={me.data?.avatarUrl} size="xl" />
          <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-2 border-offwhite bg-accent-gold-dark">
            <Feather name="camera" size={14} color="#FFFFFF" />
          </View>
        </Pressable>
        <Text className="font-serif text-2xl text-text-primary">{name}</Text>
        {profile?.goal && (
          <View className="rounded-full border border-accent-gold/50 bg-champagne px-3 py-1">
            <Text className="font-sans-medium text-xs text-accent-gold-dark">
              {NUTRITION_GOAL_LABELS_TR[profile.goal]}
            </Text>
          </View>
        )}
        {avatar.isPending && <Body className="text-xs">Fotoğraf yükleniyor…</Body>}
        <ErrorText error={avatar.error} />
        <View className="w-full flex-row gap-2 pt-2">
          {(
            [
              ["Boy", profile?.heightCm ? `${nf1.format(profile.heightCm)} cm` : "—"],
              ["Yaş", age != null ? String(age) : "—"],
              ["Güncel kilo", latestWeight != null ? `${nf1.format(latestWeight)} kg` : "—"],
            ] as const
          ).map(([k, v]) => (
            <View
              key={k}
              className="flex-1 items-center gap-0.5 rounded-2xl border border-hairline bg-ivory py-3"
            >
              <Body className="text-[11px]">{k}</Body>
              <Text className="font-serif text-lg text-text-primary">{v}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card className="gap-3">
        <Text className="font-serif text-lg text-text-primary">İletişim Bilgileri</Text>
        <View style={softList.stack}>
          <InfoRow icon="mail" label="E-posta" value={profile?.email ?? "—"} />
          <InfoRow icon="phone" label="Telefon" value={profile?.phone?.trim() || "Eklenmemiş"} />
        </View>
        <Body className="text-xs leading-[18px]">
          E-posta adresiniz giriş bilginizdir; değişiklik için diyetisyeninizle iletişime geçin.
        </Body>
      </Card>

      <Card className="gap-3">
        <Text className="font-serif text-lg text-text-primary">Diyetisyenim & Kliniğim</Text>
        {dietitian ? (
          <>
            <View className="flex-row items-center gap-3">
              <Avatar name={dietitian.name} uri={dietitian.avatarUrl} size="lg" />
              <View className="flex-1 gap-0.5">
                <Text className="font-sans-semibold text-base text-text-primary">{dietitian.name}</Text>
                {dietitian.title && <Body className="text-xs">{dietitian.title}</Body>}
                {dietitian.clinicName && (
                  <View className="flex-row items-center gap-1">
                    <Feather name="map-pin" size={12} color="#9C7A47" />
                    <Body className="text-xs">{dietitian.clinicName}</Body>
                  </View>
                )}
              </View>
            </View>
            <Pressable
              onPress={() => router.push("/messages")}
              accessibilityRole="button"
              className="flex-row items-center justify-center gap-2 rounded-2xl border border-hairline bg-champagne py-3"
            >
              <Feather name="message-circle" size={16} color="#9C7A47" />
              <Text className="font-sans-semibold text-sm text-accent-gold-dark">Diyetisyenime Yaz</Text>
            </Pressable>
          </>
        ) : (
          <Body className="text-xs">Bağlı diyetisyen bilgisi bulunamadı.</Body>
        )}
      </Card>

      <PersonalDetailsCard profile={profile} latestWeightKg={latestWeight ?? null} />

      <Card className="gap-4">
        <View className="gap-1">
          <Text className="font-serif text-lg text-text-primary">Beslenme Tercihleri & Alerjenler</Text>
          <Body className="text-xs">
            Diyetisyeniniz diyet listenizi yazarken bu bilgileri görür ve dikkate alır.
          </Body>
        </View>
        <DietaryPreferencesForm profile={profile} submitTitle="Tercihlerimi Kaydet" />
      </Card>

      <Card className="gap-3">
        <Text className="font-serif text-lg text-text-primary">Bildirimler</Text>
        <View style={softList.stack}>
          {PREF_ROWS.map((row) => (
            <View key={row.key} style={softList.item}>
              <View style={softList.text}>
                <Text className="font-sans-medium text-sm leading-5 text-text-primary">{row.label}</Text>
                <Body className="text-xs leading-[18px]">{row.hint}</Body>
              </View>
              <Switch
                value={profile?.notificationPrefs[row.key] !== false}
                onValueChange={(v) => prefs.mutate({ [row.key]: v })}
                trackColor={{ true: "#C5A87C", false: "#EAE0D2" }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </View>
        <ErrorText error={prefs.error} />
      </Card>

      <HealthLinkCard />

      <PrivacyCard />

      <Pressable
        onPress={confirmSignOut}
        accessibilityRole="button"
        accessibilityLabel="Güvenli çıkış"
        className="flex-row items-center justify-center gap-2 rounded-2xl border border-status-danger/30 bg-status-danger/10 py-4"
      >
        <Feather name="log-out" size={16} color="#B86B63" />
        <Text className="font-sans-semibold text-sm text-status-danger">Güvenli Çıkış</Text>
      </Pressable>
    </Screen>
  );
}

/** Sağlık Uygulaması Bağlantısı (Apple Health / Health Connect): aç/kapa + izin isteme akışı. */
/**
 * Kişisel bilgiler (salt okunur özet) + "Bilgileri Düzenle" modu: ad-soyad, telefon, doğum tarihi,
 * cinsiyet, boy, hedef kilo, sağlık/alerji notları ve günlük su/adım hedefleri.
 */
function PersonalDetailsCard({
  profile,
  latestWeightKg,
}: {
  profile: ClientProfile | null | undefined;
  latestWeightKg: number | null;
}) {
  const clientId = useClientId();
  const [editing, setEditing] = useState(false);
  if (!profile) return null;
  if (editing) {
    return (
      <View className="gap-3">
        <Text className="px-1 font-serif text-lg text-text-primary">Bilgileri Düzenle</Text>
        <ClientProfileForm
          audience="client"
          clientId={clientId}
          profile={profile}
          latestWeightKg={latestWeightKg}
          onDone={() => setEditing(false)}
        />
      </View>
    );
  }
  const rows: [FeatherName, string, string][] = [
    ["user", "Ad soyad", profile.fullName],
    ["phone", "Telefon", profile.phone?.trim() || "Eklenmemiş"],
    ["calendar", "Doğum tarihi", profile.birthDate ? isoToTr(profile.birthDate) : "Eklenmemiş"],
    ["users", "Cinsiyet", profile.gender ? GENDER_LABELS_TR[profile.gender] : "Eklenmemiş"],
    ["maximize-2", "Boy", profile.heightCm ? `${nf1.format(profile.heightCm)} cm` : "Eklenmemiş"],
    [
      "flag",
      "Hedef kilo",
      profile.targetWeightKg ? `${nf1.format(profile.targetWeightKg)} kg` : "Eklenmemiş",
    ],
    [
      "activity",
      "Aktivite",
      profile.activityLevel ? ACTIVITY_LEVEL_LABELS_TR[profile.activityLevel] : "Eklenmemiş",
    ],
    ["droplet", "Günlük su hedefi", `${nf0.format(profile.targets.waterMl)} ml`],
    ["trending-up", "Günlük adım hedefi", nf0.format(profile.targets.steps ?? DEFAULT_STEPS_TARGET)],
  ];
  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-serif text-lg text-text-primary">Kişisel Bilgiler & Hedefler</Text>
      </View>
      <View style={softList.stack}>
        {rows.map(([icon, label, value]) => (
          <InfoRow key={label} icon={icon} label={label} value={value} />
        ))}
      </View>
      {(profile.medicalNotes || profile.dietaryNotes) && (
        <View className="gap-1 rounded-2xl border border-hairline bg-ivory p-3">
          <Body className="text-[11px]">Sağlık & alerji notları</Body>
          {profile.medicalNotes ? (
            <Body className="text-xs text-text-primary">{profile.medicalNotes}</Body>
          ) : null}
          {profile.dietaryNotes ? (
            <Body className="text-xs text-text-primary">{profile.dietaryNotes}</Body>
          ) : null}
        </View>
      )}
      <Pressable
        onPress={() => {
          tapHaptic();
          setEditing(true);
        }}
        accessibilityRole="button"
        style={{
          minHeight: 48,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          borderRadius: 16,
          backgroundColor: "#8C6D46",
        }}
      >
        <Feather name="edit-3" size={16} color="#FFFFFF" />
        <Text style={{ color: "#FFFFFF", fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold" }}>
          Bilgileri Düzenle
        </Text>
      </Pressable>
    </Card>
  );
}

function HealthLinkCard() {
  const enabled = useHealthLinkEnabled();
  const toggle = useToggleHealthLink();
  const { sync } = useHealthSync();
  const today = useToday();
  const recorded = today.isSuccess
    ? { steps: today.data?.summary?.steps ?? 0, sleep: today.data?.sleep ?? null }
    : undefined;
  const on = enabled.data === true;
  return (
    <Card className="gap-3">
      <Text className="font-serif text-lg text-text-primary">Sağlık Uygulaması Bağlantısı</Text>
      <View style={softList.item}>
        <Feather name="activity" size={18} color="#9C7A47" />
        <View style={softList.text}>
          <Text className="font-sans-medium text-sm leading-5 text-text-primary">
            Apple Health / Google Health Connect ile Adım & Uyku Senkronu
          </Text>
          <Body className="text-xs leading-[18px]">
            {Platform.OS === "android" ? "Google Health Connect" : "Apple Health"} bağlantısıyla günlük
            adımınız ve dün geceki uyku süreniz ana ekran açıldığında ve yenilediğinizde otomatik alınır. Elle
            girdiğiniz daha yüksek adım ve kendi uyku değeriniz korunur.
          </Body>
        </View>
        <Switch
          value={on}
          disabled={toggle.isPending || enabled.isLoading}
          onValueChange={(v) => {
            tapHaptic();
            toggle.mutate(v, {
              onSuccess: (isOn) => {
                if (!isOn) return;
                successHaptic();
                // Bugünkü kayıtla karşılaştırılır: elle girilen daha yüksek değer ezilmez.
                if (recorded !== undefined) void sync(recorded);
              },
            });
          }}
          trackColor={{ true: "#C5A87C", false: "#EAE0D2" }}
          thumbColor="#FFFFFF"
          accessibilityLabel={`${healthProvider.name} bağlantısı`}
        />
      </View>
      {toggle.isPending && <Body className="text-xs">İzin isteniyor…</Body>}
      <ErrorText error={toggle.error} />
    </Card>
  );
}

const PRIVACY_ROWS: ClientConsentType[] = [
  "KVKK_GENERAL",
  "HEALTH_DATA_EXPLICIT",
  "PROGRESS_PHOTOS_EXPLICIT",
];

const shortDateTime = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

/** Gizlilik & KVKK: rıza durumları, gelişim fotoğrafı rızasını geri çekme ve toplu kalıcı silme. */
function PrivacyCard() {
  const { api } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  const clientId = useClientId();
  const consents = me.data?.consents ?? {};
  const photosGranted = me.data?.progressPhotos?.consentGranted === true;

  const done = (title: string, n: number) => {
    successHaptic();
    void qc.invalidateQueries({ queryKey: ["me"] });
    void qc.invalidateQueries({ queryKey: ["progressPhotos"] });
    Alert.alert(title, n > 0 ? `${n} fotoğraf kalıcı olarak silindi.` : "Silinecek fotoğraf bulunmuyordu.");
  };
  const withdraw = useMutation({
    mutationFn: () => api.withdrawConsent({ type: "PROGRESS_PHOTOS_EXPLICIT" }),
    onSuccess: (r) => done("Açık rızanız geri çekildi", r.deletedRecords),
  });
  const purge = useMutation({
    mutationFn: () => api.deleteAllProgressPhotos(clientId),
    onSuccess: (r) => done("Fotoğraflarınız silindi", r.deletedRecords),
  });

  return (
    <Card className="gap-3">
      <View className="gap-1">
        <Text className="font-serif text-lg text-text-primary">Gizlilik & KVKK</Text>
        <Body className="text-xs leading-[18px]">
          Verdiğiniz onaylar tarih ve metin sürümüyle kayıt altındadır.
        </Body>
      </View>
      <View style={softList.stack}>
        {PRIVACY_ROWS.map((type) => {
          const entry = consents[type];
          const on = entry?.status === "GRANTED";
          return (
            <View key={type} style={softList.item}>
              <Feather name={on ? "check-circle" : "circle"} size={16} color={on ? "#7A9178" : "#6B6056"} />
              <View style={softList.text}>
                <Text className="font-sans-medium text-sm leading-5 text-text-primary">
                  {CONSENT_LABELS_TR[type]}
                </Text>
                <Body className="text-xs leading-[18px]">
                  {entry
                    ? `${on ? "Onaylandı" : "Geri çekildi"} · ${shortDateTime(entry.at)} · ${entry.policyVersion}`
                    : "Onay verilmedi"}
                </Body>
              </View>
            </View>
          );
        })}
        {(
          [
            ["disclosure", "file-text", "Aydınlatma Metni (tam metin)"],
            ["health", "shield", "Sağlık Verisi Açık Rıza Metni (tam metin)"],
          ] as const
        ).map(([doc, icon, title]) => (
          <Pressable key={doc} onPress={() => router.push(`/legal?doc=${doc}`)} style={softList.item}>
            <Feather name={icon} size={16} color="#9C7A47" />
            <Text style={softList.text} className="font-sans-medium text-sm leading-5 text-text-primary">
              {title}
            </Text>
            <Feather name="chevron-right" size={16} color="#6B6056" />
          </Pressable>
        ))}
        <Pressable onPress={() => router.push("/progress-photos")} style={softList.item}>
          <Feather name="image" size={16} color="#9C7A47" />
          <Text style={softList.text} className="font-sans-medium text-sm leading-5 text-text-primary">
            Vücut Gelişim Fotoğraflarım
          </Text>
          <Feather name="chevron-right" size={16} color="#6B6056" />
        </Pressable>
        <Pressable
          disabled={purge.isPending}
          onPress={() =>
            Alert.alert(
              "Tüm gelişim fotoğrafları silinsin mi?",
              "Tüm fotoğraflarınız sunucudan ve veritabanından kalıcı olarak silinir. Bu işlem geri alınamaz.",
              [
                { text: "Vazgeç", style: "cancel" },
                { text: "Tümünü Kalıcı Sil", style: "destructive", onPress: () => purge.mutate() },
              ],
            )
          }
          style={[softList.item, softList.danger]}
        >
          <Feather name="trash-2" size={16} color="#B86B63" />
          <Text style={softList.text} className="font-sans-medium text-sm leading-5 text-status-danger">
            {purge.isPending ? "Siliniyor…" : "Tüm Fotoğraflarımı Sil"}
          </Text>
        </Pressable>
        {photosGranted && (
          <Pressable
            disabled={withdraw.isPending}
            onPress={() =>
              Alert.alert(
                "Açık rızanızı geri çekmek istiyor musunuz?",
                "Gelişim fotoğrafı rızanız geri çekilir ve tüm fotoğraflarınız kalıcı olarak silinir. Diyetisyeniniz de artık fotoğraf göremez. Bu işlem geri alınamaz.",
                [
                  { text: "Vazgeç", style: "cancel" },
                  { text: "Geri Çek ve Sil", style: "destructive", onPress: () => withdraw.mutate() },
                ],
              )
            }
            style={[softList.item, softList.danger]}
          >
            <Feather name="slash" size={16} color="#B86B63" />
            <Text style={softList.text} className="font-sans-medium text-sm leading-5 text-status-danger">
              {withdraw.isPending ? "İşleniyor…" : "Açık Rızayı Geri Çek ve Tüm Fotoğraflarımı Sil"}
            </Text>
          </Pressable>
        )}
      </View>
      <ErrorText error={withdraw.error ?? purge.error} />
    </Card>
  );
}

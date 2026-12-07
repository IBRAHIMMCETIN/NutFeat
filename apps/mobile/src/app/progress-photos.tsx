import { Feather } from "@expo/vector-icons";
import {
  CONSENT_POLICY_VERSION,
  isoDateInTimeZone,
  type PhotoAngle,
  type ProgressPhotoSession,
} from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from "react-native";
import { Body, Card, ErrorText, Eyebrow, Field, Heading, PrimaryButton, Screen } from "../components/ui";
import { useAuth } from "../lib/auth";
import { isoToTr, trToIso } from "../lib/date-input";
import { successHaptic, tapHaptic } from "../lib/haptics";
import { pickProgressPhoto } from "../lib/photo";
import {
  ANGLES,
  ANGLE_LABELS_TR,
  PHOTO_CONSENT_POINTS,
  defaultComparison,
  longDateLabel,
  sessionCaption,
} from "../lib/progress-photos";
import { useClientId, useMe } from "../lib/queries";
import { fileSize, putFileToS3 } from "../lib/upload";

const GOLD = "#8C6D46";

function Header() {
  const router = useRouter();
  return (
    <View className="flex-row items-center gap-3 pt-2">
      <Pressable onPress={() => router.back()} hitSlop={12} className="rounded-full p-1">
        <Feather name="chevron-left" size={24} color="#2B241E" />
      </Pressable>
      <View className="flex-1 gap-1">
        <Eyebrow>Gizli · Yalnızca siz ve diyetisyeniniz</Eyebrow>
        <Heading className="text-3xl">Vücut Gelişim Fotoğrafları</Heading>
      </View>
    </View>
  );
}

/** 18 yaş altı veya doğum tarihi eksik: modül kilitli. */
function LockedCard({ reason }: { reason: "UNDER_AGE" | "BIRTH_DATE_REQUIRED" }) {
  const router = useRouter();
  return (
    <Card className="items-center gap-3 py-8">
      <View className="h-14 w-14 items-center justify-center rounded-full bg-champagne">
        <Feather name="lock" size={24} color={GOLD} />
      </View>
      <Text className="text-center font-serif text-xl text-text-primary">
        {reason === "UNDER_AGE" ? "Bu modül 18 yaş altı için kapalı" : "Doğum tarihiniz gerekli"}
      </Text>
      <Body className="text-center leading-5">
        {reason === "UNDER_AGE"
          ? "Çocukların ve gençlerin mahremiyetini korumak için 18 yaşından küçük danışanlar vücut gelişim fotoğrafı yükleyemez. İlerlemenizi Ölçümler sekmesinden takip edebilirsiniz."
          : "Gelişim fotoğrafları yalnızca 18 yaş ve üzeri danışanlar için açıktır. Lütfen profilinizdeki Kişisel Bilgiler bölümüne doğum tarihinizi ekleyin."}
      </Body>
      {reason === "BIRTH_DATE_REQUIRED" && (
        <PrimaryButton title="Profilime Git" onPress={() => router.push("/profile")} />
      )}
    </Card>
  );
}

/** Fotoğraf modülü ilk açıldığında ayrı, ön işaretsiz açık rıza. */
function ConsentCard() {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [checked, setChecked] = useState(false);
  const grant = useMutation({
    mutationFn: () =>
      api.grantConsent({
        type: "PROGRESS_PHOTOS_EXPLICIT",
        policyVersion: CONSENT_POLICY_VERSION,
        accepted: true,
      }),
    onSuccess: () => {
      successHaptic();
      void qc.invalidateQueries({ queryKey: ["me"] });
      void qc.invalidateQueries({ queryKey: ["progressPhotos"] });
    },
  });
  return (
    <Card className="gap-4">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-champagne">
          <Feather name="shield" size={18} color={GOLD} />
        </View>
        <Text className="flex-1 font-serif text-lg text-text-primary">Fotoğraflarınız için açık rıza</Text>
      </View>
      <Body className="leading-5">
        Vücut fotoğrafları özel nitelikli kişisel veridir. Yüklemeden önce lütfen aşağıdakileri okuyun:
      </Body>
      <View className="gap-2.5">
        {PHOTO_CONSENT_POINTS.map((p) => (
          <View key={p} className="flex-row gap-2.5">
            <Feather name="check-circle" size={15} color={GOLD} style={{ marginTop: 2 }} />
            <Text className="flex-1 font-sans text-sm leading-5 text-text-primary">{p}</Text>
          </View>
        ))}
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => setChecked((v) => !v)}
        className="flex-row gap-3 rounded-2xl bg-bg-surface p-3"
      >
        <View
          className={`mt-0.5 h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 ${checked ? "border-accent-gold-dark bg-accent-gold-dark" : "border-accent-gold bg-white"}`}
        >
          {checked && <Feather name="check" size={14} color="#FFFFFF" />}
        </View>
        <Text className="flex-1 font-sans text-sm leading-5 text-text-primary">
          Vücut gelişim fotoğraflarımın yukarıdaki koşullarla işlenmesine ve şifreli bulut altyapısında
          saklanmasına açık rıza veriyorum.
        </Text>
      </Pressable>
      <ErrorText error={grant.error} />
      <PrimaryButton
        title="Onaylıyorum"
        onPress={() => grant.mutate()}
        loading={grant.isPending}
        disabled={!checked}
      />
    </Card>
  );
}

function Slot({
  angle,
  uri,
  busy,
  onPick,
  onDelete,
}: {
  angle: PhotoAngle;
  uri?: string;
  busy: boolean;
  onPick: () => void;
  onDelete?: () => void;
}) {
  return (
    <View className="flex-1 gap-1.5">
      <Pressable
        onPress={onPick}
        disabled={busy}
        className="aspect-[3/4] items-center justify-center overflow-hidden rounded-2xl border border-dashed border-accent-gold bg-bg-surface"
      >
        {busy ? (
          <ActivityIndicator color={GOLD} />
        ) : uri ? (
          <Image source={{ uri }} className="h-full w-full" resizeMode="cover" />
        ) : (
          <View className="items-center gap-1">
            <Feather name="plus" size={20} color={GOLD} />
            <Text className="font-sans text-[11px] text-text-secondary">Ekle</Text>
          </View>
        )}
      </Pressable>
      <View className="flex-row items-center justify-between">
        <Text className="font-sans-medium text-xs text-text-primary">{ANGLE_LABELS_TR[angle]}</Text>
        {uri && onDelete && (
          <Pressable
            onPress={onDelete}
            hitSlop={10}
            accessibilityLabel={`${ANGLE_LABELS_TR[angle]} fotoğrafını sil`}
          >
            <Feather name="trash-2" size={14} color="#B86B63" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function CompareView({ sessions }: { sessions: ProgressPhotoSession[] }) {
  const initial = useMemo(() => defaultComparison(sessions), [sessions]);
  const [before, setBefore] = useState(initial.before);
  const [after, setAfter] = useState(initial.after);
  const [angle, setAngle] = useState<PhotoAngle>("FRONT");
  useEffect(() => {
    setBefore((b) => (b && sessions.some((s) => s.date === b) ? b : initial.before));
    setAfter((a) => (a && sessions.some((s) => s.date === a) ? a : initial.after));
  }, [sessions, initial]);

  if (sessions.length < 2) return null;
  const byDate = new Map(sessions.map((s) => [s.date, s]));
  const asc = [...sessions].sort((a, b) => a.date.localeCompare(b.date));

  const Picker = ({ value, onChange }: { value: string | null; onChange: (d: string) => void }) => (
    <View className="flex-row flex-wrap gap-1.5">
      {asc.map((s) => (
        <Pressable
          key={s.date}
          onPress={() => onChange(s.date)}
          className={`rounded-full border px-2.5 py-1 ${value === s.date ? "border-accent-gold-dark bg-accent-gold-dark" : "border-hairline bg-offwhite"}`}
        >
          <Text
            className={`font-sans text-[11px] ${value === s.date ? "text-white" : "text-text-secondary"}`}
          >
            {isoToTr(s.date)}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  const side = (label: string, date: string | null) => {
    const photo = date ? byDate.get(date)?.photos[angle] : undefined;
    return (
      <View className="flex-1 gap-1.5">
        <Text className="font-sans-semibold text-[11px] uppercase tracking-[1.5px] text-accent-gold-dark">
          {label}
        </Text>
        <View className="aspect-[3/4] items-center justify-center overflow-hidden rounded-2xl bg-bg-elevated">
          {photo ? (
            <Image source={{ uri: photo.url }} className="h-full w-full" resizeMode="cover" />
          ) : (
            <Body className="px-2 text-center text-xs">
              Bu tarihte {ANGLE_LABELS_TR[angle].toLowerCase()} fotoğraf yok
            </Body>
          )}
        </View>
        <Text className="font-sans text-xs text-text-secondary">{date ? longDateLabel(date) : "—"}</Text>
      </View>
    );
  };

  return (
    <Card className="gap-4">
      <Text className="font-serif text-lg text-text-primary">Yan Yana Karşılaştırma</Text>
      <View className="flex-row gap-2">
        {ANGLES.map((a) => (
          <Pressable
            key={a}
            onPress={() => setAngle(a)}
            className={`flex-1 items-center rounded-xl py-2 ${angle === a ? "bg-champagne" : "bg-bg-surface"}`}
          >
            <Text
              className={`font-sans-medium text-xs ${angle === a ? "text-accent-gold-dark" : "text-text-secondary"}`}
            >
              {ANGLE_LABELS_TR[a]}
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="gap-2">
        <Body className="text-xs">Önce</Body>
        <Picker value={before} onChange={setBefore} />
        <Body className="text-xs">Sonra</Body>
        <Picker value={after} onChange={setAfter} />
      </View>
      <View className="flex-row gap-3">
        {side("Önce", before)}
        {side("Sonra", after)}
      </View>
    </Card>
  );
}

export default function ProgressPhotosScreen() {
  const { api } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const clientId = useClientId();
  const me = useMe();
  const status = me.data?.progressPhotos;
  const enabled = !!clientId && !!status?.eligibility.allowed && status.consentGranted;

  const photos = useQuery({
    queryKey: ["progressPhotos", clientId],
    enabled,
    queryFn: () => api.progressPhotos(clientId),
    // Görüntüleme bağlantıları 10 dk geçerlidir; süresi dolmadan yenilenir.
    staleTime: 5 * 60_000,
    refetchInterval: 8 * 60_000,
  });
  const sessions = photos.data?.sessions ?? [];

  const today = isoDateInTimeZone(new Date());
  const [dateText, setDateText] = useState(isoToTr(today));
  const [label, setLabel] = useState("");
  const date = trToIso(dateText);
  const draft = sessions.find((s) => s.date === date);
  const [busyAngle, setBusyAngle] = useState<PhotoAngle | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["progressPhotos", clientId] });

  const upload = useMutation({
    mutationFn: async ({
      angle,
      source,
      date,
    }: {
      angle: PhotoAngle;
      source: "camera" | "library";
      date: string | null;
    }) => {
      if (!date) throw new Error("Tarihi GG.AA.YYYY biçiminde girin.");
      if (date > today) throw new Error("Gelecek tarihli fotoğraf eklenemez.");
      setBusyAngle(angle);
      const picked = await pickProgressPhoto(source);
      if (!picked) return null;
      const sizeBytes = await fileSize(picked.uri);
      const ticket = await api.progressPhotoUploadUrl(clientId, {
        date,
        angle,
        mimeType: picked.mimeType,
        sizeBytes,
      });
      await putFileToS3(ticket, picked.uri);
      return api.createProgressPhoto(clientId, {
        photoId: ticket.photoId,
        date,
        angle,
        imageKey: ticket.key,
        mimeType: picked.mimeType,
        ...(label.trim() ? { label: label.trim() } : {}),
      });
    },
    onSuccess: (res) => {
      if (res) successHaptic();
      void refresh();
    },
    onSettled: () => setBusyAngle(null),
  });

  const remove = useMutation({
    mutationFn: ({ date: d, angle }: { date: string; angle: PhotoAngle }) =>
      api.deleteProgressPhoto(clientId, d, angle),
    onSuccess: () => void refresh(),
  });

  const choose = (angle: PhotoAngle, target: string | null = date) => {
    tapHaptic();
    Alert.alert(
      `${ANGLE_LABELS_TR[angle]} fotoğraf`,
      "Fotoğraf kaynağını seçin. Konum ve EXIF bilgileri otomatik silinir.",
      [
        { text: "Kamera", onPress: () => upload.mutate({ angle, source: "camera", date: target }) },
        { text: "Galeri", onPress: () => upload.mutate({ angle, source: "library", date: target }) },
        { text: "Vazgeç", style: "cancel" },
      ],
    );
  };

  const confirmDelete = (d: string, angle: PhotoAngle) =>
    Alert.alert(
      "Fotoğraf kalıcı olarak silinsin mi?",
      `${longDateLabel(d)} · ${ANGLE_LABELS_TR[angle]}. Bu işlem geri alınamaz; dosya sunucudan da silinir.`,
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Kalıcı Olarak Sil", style: "destructive", onPress: () => remove.mutate({ date: d, angle }) },
      ],
    );

  return (
    <Screen refreshing={photos.isRefetching} onRefresh={enabled ? () => void photos.refetch() : undefined}>
      <Header />
      {me.isLoading || !status ? (
        <ActivityIndicator color={GOLD} />
      ) : !status.eligibility.allowed ? (
        <LockedCard reason={status.eligibility.reason} />
      ) : !status.consentGranted ? (
        <ConsentCard />
      ) : (
        <>
          <Card className="gap-4">
            <Text className="font-serif text-lg text-text-primary">Yeni kayıt</Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Field
                  label="Tarih"
                  value={dateText}
                  onChangeText={setDateText}
                  placeholder="GG.AA.YYYY"
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              <View className="flex-1">
                <Field
                  label="Etiket (isteğe bağlı)"
                  value={label}
                  onChangeText={setLabel}
                  placeholder="Başlangıç, Hafta 4…"
                  maxLength={40}
                />
              </View>
            </View>
            <View className="flex-row gap-3">
              {ANGLES.map((a) => (
                <Slot
                  key={a}
                  angle={a}
                  uri={draft?.photos[a]?.url}
                  busy={busyAngle === a}
                  onPick={() => choose(a)}
                  onDelete={date ? () => confirmDelete(date, a) : undefined}
                />
              ))}
            </View>
            <Body className="text-xs leading-4">
              Aynı ışıkta, sade bir zeminde ve benzer kıyafetle çekmeniz karşılaştırmayı kolaylaştırır.
            </Body>
            <ErrorText error={upload.error ?? remove.error} />
          </Card>

          <CompareView sessions={sessions} />

          <ErrorText error={photos.error} />
          {photos.isLoading && <ActivityIndicator color={GOLD} />}
          {sessions.map((s) => (
            <Card key={s.date} className="gap-3">
              <View className="flex-row items-baseline justify-between">
                <Text className="font-serif text-lg text-text-primary">{longDateLabel(s.date)}</Text>
                <Text className="font-sans-medium text-xs text-accent-gold-dark">
                  {sessionCaption(s, sessions)}
                </Text>
              </View>
              <View className="flex-row gap-3">
                {ANGLES.map((a) => (
                  <Slot
                    key={a}
                    angle={a}
                    uri={s.photos[a]?.url}
                    busy={false}
                    onPick={() => {
                      setDateText(isoToTr(s.date));
                      choose(a, s.date);
                    }}
                    onDelete={() => confirmDelete(s.date, a)}
                  />
                ))}
              </View>
            </Card>
          ))}
          {!photos.isLoading && sessions.length === 0 && (
            <Body className="text-center">
              Henüz fotoğraf yok. İlk kaydınız “Başlangıç” olarak görünecek.
            </Body>
          )}

          <Pressable
            onPress={() => router.push("/profile")}
            className="flex-row items-center justify-center gap-2 py-2"
          >
            <Feather name="shield" size={14} color={GOLD} />
            <Text className="font-sans text-sm text-accent-gold-dark">
              Rıza yönetimi ve tüm fotoğrafları silme
            </Text>
          </Pressable>
        </>
      )}
    </Screen>
  );
}

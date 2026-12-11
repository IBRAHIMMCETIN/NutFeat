import { Feather } from "@expo/vector-icons";
import { UpdateDietitianProfileInputSchema } from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Avatar } from "../../../components/Avatar";
import { PledgeSheet } from "../../../components/clinic/ClientPhotos";
import { ClinicLogoCard } from "../../../components/clinic/ClinicLogoCard";
import {
  ClinicButton,
  ClinicCard,
  ClinicField,
  ClinicHeader,
  ClinicScreen,
  ErrorNote,
  Muted,
  SectionTitle,
  StatusPill,
  clinic,
  cs,
} from "../../../components/clinic/ClinicUI";
import { useAuth } from "../../../lib/auth";
import { useDisplayName } from "../../../lib/clinic-me";
import { useClinicDashboard } from "../../../lib/clinic-queries";
import { successHaptic, tapHaptic } from "../../../lib/haptics";
import { useMe } from "../../../lib/queries";

type IconName = ComponentProps<typeof Feather>["name"];
const str = (v: unknown) => (typeof v === "string" ? v : "");

function Row({
  icon,
  title,
  detail,
  onPress,
  right,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress?: () => void;
  right?: ReactNode;
}) {
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      onPress={() => {
        tapHaptic();
        onPress?.();
      }}
      style={[
        cs.row,
        {
          minHeight: 52,
          borderRadius: 14,
          backgroundColor: clinic.bg,
          paddingHorizontal: 14,
          paddingVertical: 10,
        },
      ]}
    >
      <Feather name={icon} size={18} color={clinic.goldDark} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text className="font-sans-medium text-text-primary" style={{ fontSize: 14 }}>
          {title}
        </Text>
        {detail ? (
          <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
            {detail}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <Feather name="chevron-right" size={18} color={clinic.muted} /> : null)}
    </Pressable>
  );
}

/** Klinik & Profil: diyetisyen profili, klinik/marka logosu, klinik durumu, bildirim izni, KVKK & gizlilik taahhüdü ve çıkış. */
export default function ClinicProfileScreen() {
  const { api, state, signOut } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  const dash = useClinicDashboard();
  const displayName = useDisplayName();
  const profile = (me.data?.profile ?? {}) as Record<string, unknown>;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [pledgeOpen, setPledgeOpen] = useState(false);

  useEffect(() => {
    setName(str(profile.name) || displayName);
    setTitle(str(profile.title));
    setClinicName(str(profile.clinicName));
  }, [me.data]);

  const perm = useQuery({
    queryKey: ["notif-permission"],
    queryFn: () => Notifications.getPermissionsAsync(),
  });
  const save = useMutation({
    mutationFn: () => {
      const parsed = UpdateDietitianProfileInputSchema.safeParse({
        name: name.trim(),
        title: title.trim(),
        clinicName: clinicName.trim(),
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin.");
      return api.updateMyProfile(parsed.data);
    },
    onSuccess: () => {
      successHaptic();
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const status = str(profile.status);
  const quota = typeof profile.clientQuota === "number" ? profile.clientQuota : null;
  const pledgeDone = me.data?.photoPledgeRequired === false;
  const granted = perm.data?.granted === true;

  return (
    <ClinicScreen
      header={<ClinicHeader eyebrow="Klinik & Profil" title="Profilim" />}
      refreshing={me.isRefetching}
      onRefresh={() => void me.refetch()}
    >
      <PledgeSheet visible={pledgeOpen} onClose={() => setPledgeOpen(false)} />
      <ClinicCard>
        <View style={cs.row}>
          <Avatar name={displayName || "?"} uri={me.data?.avatarUrl} size="lg" />
          <View style={{ flex: 1, gap: 3 }}>
            <Text className="font-serif text-text-primary" style={{ fontSize: 21 }} numberOfLines={2}>
              {displayName || "Diyetisyen"}
            </Text>
            <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
              {str(profile.title) || "Unvan eklenmedi"}
              {str(profile.clinicName) ? ` · ${str(profile.clinicName)}` : ""}
            </Text>
            <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }} numberOfLines={1}>
              {state.status === "signedIn" ? state.user.email : ""}
            </Text>
          </View>
        </View>
        {editing ? (
          <View style={{ gap: 10 }}>
            <ClinicField label="Ad Soyad" value={name} onChangeText={setName} maxLength={120} />
            <ClinicField label="Unvan (ör. Uzm. Dyt.)" value={title} onChangeText={setTitle} maxLength={80} />
            <ClinicField label="Klinik adı" value={clinicName} onChangeText={setClinicName} maxLength={120} />
            <ErrorNote error={save.error} />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <ClinicButton title="Vazgeç" variant="secondary" onPress={() => setEditing(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <ClinicButton
                  title="Kaydet"
                  icon="check"
                  loading={save.isPending}
                  onPress={() => save.mutate()}
                />
              </View>
            </View>
          </View>
        ) : (
          <ClinicButton
            title="Profili Düzenle"
            icon="edit-2"
            variant="secondary"
            onPress={() => setEditing(true)}
          />
        )}
      </ClinicCard>

      <ClinicLogoCard
        name={str(profile.name) || displayName}
        title={str(profile.title)}
        clinicName={str(profile.clinicName)}
      />

      <ClinicCard>
        <SectionTitle
          action={
            <StatusPill
              label={status === "DISABLED" ? "Pasif" : "Aktif"}
              tone={status === "DISABLED" ? "danger" : "success"}
            />
          }
        >
          Klinik Durumu
        </SectionTitle>
        <Row
          icon="users"
          title="Aktif danışan"
          detail={
            dash.data ? `${dash.data.activeClientsCount}${quota != null ? ` / ${quota} kontenjan` : ""}` : "—"
          }
        />
        <Row
          icon="clipboard"
          title="Bekleyen öğün incelemesi"
          detail={dash.data ? String(dash.data.pendingMealsCount) : "—"}
        />
        <Muted>Plan editörü, öğün inceleme kuyruğu ve tahliller web panelinde tam ekran çalışır.</Muted>
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>Bildirim Ayarları</SectionTitle>
        <Row
          icon="bell"
          title="Cihaz bildirim izni"
          detail={
            perm.isLoading
              ? "Kontrol ediliyor…"
              : granted
                ? "Açık"
                : "Kapalı — sistem ayarlarından açabilirsiniz"
          }
          right={<StatusPill label={granted ? "Açık" : "Kapalı"} tone={granted ? "success" : "warning"} />}
          onPress={async () => {
            if (granted) return void Linking.openSettings();
            const res = await Notifications.requestPermissionsAsync();
            if (!res.granted) void Linking.openSettings();
            void perm.refetch();
          }}
        />
        <Row
          icon="message-circle"
          title="Okunmamış mesaj rozetleri"
          detail="Sohbet açıkken mesajlar 2 sn'de bir canlı güncellenir; rozetler 15 sn'de bir"
        />
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>KVKK & Gizlilik</SectionTitle>
        <Row
          icon="shield"
          title="Danışan Mahremiyeti Taahhütnamesi"
          detail={pledgeDone ? "Onaylandı — danışan fotoğraflarını görüntüleyebilirsiniz" : "Onay bekliyor"}
          right={
            <StatusPill
              label={pledgeDone ? "Onaylı" : "Bekliyor"}
              tone={pledgeDone ? "success" : "warning"}
            />
          }
          onPress={() => setPledgeOpen(true)}
        />
        <Row
          icon="file-text"
          title="KVKK Aydınlatma Metni"
          onPress={() => router.push("/legal?doc=disclosure" as never)}
        />
        <Row
          icon="heart"
          title="Sağlık Verisi Açık Rıza Metni"
          onPress={() => router.push("/legal?doc=health" as never)}
        />
      </ClinicCard>

      <ClinicButton
        title="Çıkış Yap"
        icon="log-out"
        variant="danger"
        onPress={() =>
          Alert.alert("Çıkış yap", "Klinik Modu oturumunuz kapatılsın mı?", [
            { text: "Vazgeç", style: "cancel" },
            { text: "Çıkış Yap", style: "destructive", onPress: () => void signOut() },
          ])
        }
      />
      <Muted style={{ alignItems: "center" }}>NutFeat · Beslenme, Dönüşüm & Başarı · %100 reklamsız</Muted>
    </ClinicScreen>
  );
}

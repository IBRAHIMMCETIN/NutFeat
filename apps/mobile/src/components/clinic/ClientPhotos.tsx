import { Feather } from "@expo/vector-icons";
import {
  CONSENT_POLICY_VERSION,
  DIETITIAN_PHOTO_PLEDGE_ACK,
  DIETITIAN_PHOTO_PLEDGE_POINTS,
  progressPhotoWatermark,
  type PhotoAngle,
  type ProgressPhotoSession,
} from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AppState, Image, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "../../lib/auth";
import { useDisplayName } from "../../lib/clinic-me";
import { successHaptic, tapHaptic } from "../../lib/haptics";
import { ANGLES, ANGLE_LABELS_TR, defaultComparison, longDateLabel } from "../../lib/progress-photos";
import { useMe } from "../../lib/queries";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ConsentButton,
  EmptyBlock,
  ErrorNote,
  Loading,
  Muted,
  SectionTitle,
  clinic,
  cs,
} from "./ClinicUI";

/** Uygulama arka plana geçtiğinde (uygulama değiştirici önizlemesi, ekran kaydı) görseller bulanıklaşır. */
function useAppObscured(): boolean {
  const [obscured, setObscured] = useState(AppState.currentState !== "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setObscured(s !== "active"));
    return () => sub.remove();
  }, []);
  return obscured;
}

/** Korumalı görsel: kaydetme/paylaşma menüsü yok, üzerinde danışan + tarih + diyetisyen filigranı. */
function ProtectedPhoto({
  url,
  label,
  watermark,
  obscured,
}: {
  url?: string;
  label: string;
  watermark: string;
  obscured: boolean;
}) {
  return (
    <View
      accessibilityLabel={label}
      style={{ aspectRatio: 3 / 4, borderRadius: 14, overflow: "hidden", backgroundColor: clinic.track }}
    >
      {url ? (
        <>
          <Image
            source={{ uri: url }}
            style={{ width: "100%", height: "100%" }}
            blurRadius={obscured ? 40 : 0}
            resizeMode="cover"
          />
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: "-50%",
              left: "-50%",
              width: "200%",
              height: "200%",
              justifyContent: "space-around",
              transform: [{ rotate: "-30deg" }],
            }}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <Text
                key={i}
                numberOfLines={1}
                className="font-sans-semibold"
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.38)",
                  textShadowColor: "rgba(43,36,30,0.45)",
                  textShadowRadius: 2,
                  textAlign: "center",
                }}
              >
                {`${watermark}   •   `.repeat(3)}
              </Text>
            ))}
          </View>
        </>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }}>
            Fotoğraf yok
          </Text>
        </View>
      )}
    </View>
  );
}

/** Tek seferlik "KVKK & Danışan Mahremiyeti Taahhütnamesi" (web paneliyle aynı maddeler ve onay defteri). */
export function PledgeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [checked, setChecked] = useState(false);
  const accept = useMutation({
    mutationFn: () => api.photoPrivacyPledge({ policyVersion: CONSENT_POLICY_VERSION, accepted: true }),
    onSuccess: () => {
      successHaptic();
      void qc.invalidateQueries({ queryKey: ["me"] });
      void qc.invalidateQueries({ queryKey: ["clinic-photos"] });
      onClose();
    },
  });
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView
        style={{ flex: 1, backgroundColor: clinic.bg }}
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 48 }}
      >
        <View style={[cs.row, { justifyContent: "space-between" }]}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: clinic.track,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="shield" size={20} color={clinic.goldDark} />
          </View>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Kapat"
            hitSlop={10}
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Feather name="x" size={22} color={clinic.text} />
          </Pressable>
        </View>
        <Text className="font-serif text-text-primary" style={{ fontSize: 24 }}>
          KVKK & Danışan Mahremiyeti Taahhütnamesi
        </Text>
        <Muted>
          Danışan vücut fotoğrafları 6698 sayılı KVKK kapsamında özel nitelikli kişisel veridir. Görüntülemeye
          devam etmeden önce aşağıdaki hususları kabul etmeniz gerekir:
        </Muted>
        <ClinicCard>
          {DIETITIAN_PHOTO_PLEDGE_POINTS.map((p) => (
            <View key={p} style={{ flexDirection: "row", gap: 10 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  marginTop: 7,
                  backgroundColor: clinic.goldDark,
                }}
              />
              <Text className="font-sans text-text-primary" style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
                {p}
              </Text>
            </View>
          ))}
        </ClinicCard>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          onPress={() => {
            tapHaptic();
            setChecked((v) => !v);
          }}
          style={[cs.card, { flexDirection: "row", gap: 12, alignItems: "flex-start" }]}
        >
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 7,
              borderWidth: 1.5,
              borderColor: checked ? clinic.goldDark : clinic.border,
              backgroundColor: checked ? clinic.goldDark : clinic.card,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {checked && <Feather name="check" size={16} color="#FFF" />}
          </View>
          <Text className="font-sans text-text-primary" style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>
            {DIETITIAN_PHOTO_PLEDGE_ACK}
          </Text>
        </Pressable>
        <ErrorNote error={accept.error} />
        <ConsentButton
          title="Onaylıyorum"
          icon="shield"
          disabled={!checked}
          loading={accept.isPending}
          onPress={() => accept.mutate()}
        />
        <ClinicButton title="Vazgeç" variant="secondary" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}

/** Danışan detayı "Fotoğraflar": Ön/Yan/Arka gelişim fotoğrafları, yan yana karşılaştırma; ilk görüntülemede taahhüt. */
export function ClientPhotos({ clientId, clientName }: { clientId: string; clientName: string }) {
  const { api } = useAuth();
  const me = useMe();
  const dietitianName = useDisplayName();
  const obscured = useAppObscured();
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const pledgeRequired = me.data?.photoPledgeRequired === true;

  const photos = useQuery({
    queryKey: ["clinic-photos", clientId],
    enabled: me.isSuccess && !pledgeRequired,
    queryFn: () => api.progressPhotos(clientId),
    // Görüntüleme bağlantıları 10 dk geçerli; süresi dolmadan yenilenir.
    staleTime: 5 * 60_000,
    refetchInterval: 8 * 60_000,
    retry: (n, err) => !(err instanceof ApiError && err.status === 403) && n < 1,
  });
  const serverPledge = photos.error instanceof ApiError && photos.error.code === "PHOTO_PLEDGE_REQUIRED";
  const locked = pledgeRequired || serverPledge;

  const sessions = useMemo<ProgressPhotoSession[]>(() => photos.data?.sessions ?? [], [photos.data]);
  const [selected, setSelected] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const [angle, setAngle] = useState<PhotoAngle>("FRONT");
  const initial = useMemo(() => defaultComparison(sessions), [sessions]);
  const [before, setBefore] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  useEffect(() => {
    setSelected((s) => (s && sessions.some((x) => x.date === s) ? s : (sessions[0]?.date ?? null)));
    setBefore((b) => (b && sessions.some((x) => x.date === b) ? b : initial.before));
    setAfter((a) => (a && sessions.some((x) => x.date === a) ? a : initial.after));
  }, [sessions, initial]);

  const byDate = new Map(sessions.map((s) => [s.date, s]));
  const wm = (date: string) => progressPhotoWatermark({ clientName, date, dietitianName });
  const current = selected ? byDate.get(selected) : undefined;
  const asc = [...sessions].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <View style={{ gap: 16 }}>
      <PledgeSheet visible={pledgeOpen} onClose={() => setPledgeOpen(false)} />
      <View style={[cs.card, { flexDirection: "row", gap: 10, backgroundColor: "rgba(201,154,91,0.08)" }]}>
        <Feather name="lock" size={16} color={clinic.goldDark} style={{ marginTop: 2 }} />
        <Text className="font-sans text-text-primary" style={{ flex: 1, fontSize: 12, lineHeight: 18 }}>
          KVKK gizlilik uyarısı: Bu görseller özel nitelikli sağlık verisidir. Ekran görüntüsü almak,
          kaydetmek veya paylaşmak taahhütname gereği yasaktır; her görselde adınızla filigran bulunur.
        </Text>
      </View>

      {locked ? (
        <EmptyBlock icon="shield" title="Gizlilik taahhüdü gerekli">
          Danışan vücut fotoğraflarını ilk kez görüntülemeden önce tek seferlik KVKK & Danışan Mahremiyeti
          Taahhütnamesi'ni onaylamanız gerekir.
        </EmptyBlock>
      ) : null}
      {locked && (
        <ClinicButton title="Taahhütnameyi Görüntüle" icon="shield" onPress={() => setPledgeOpen(true)} />
      )}

      {!locked && (
        <>
          <ErrorNote error={photos.error} />
          {(photos.isLoading || me.isLoading) && <Loading />}
          {photos.isSuccess && sessions.length === 0 && (
            <EmptyBlock icon="image" title="Henüz gelişim fotoğrafı yok">
              {photos.data.consentActive
                ? "Danışan mobil uygulamadan Önden / Yandan / Arkadan fotoğraf yüklediğinde burada görünür."
                : "Danışan gelişim fotoğrafları için açık rıza vermedi veya rızasını geri çekti."}
            </EmptyBlock>
          )}
          {sessions.length >= 2 && (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip label="Tarih Görünümü" active={!compare} onPress={() => setCompare(false)} />
              <Chip label="Yan Yana Karşılaştır" active={compare} onPress={() => setCompare(true)} />
            </View>
          )}

          {sessions.length > 0 && !compare && current && (
            <ClinicCard>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {sessions.map((s) => (
                  <Chip
                    key={s.date}
                    label={`${longDateLabel(s.date)}${s.label ? ` — ${s.label}` : ""}`}
                    active={s.date === selected}
                    onPress={() => setSelected(s.date)}
                  />
                ))}
              </ScrollView>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {ANGLES.map((a) => (
                  <View key={a} style={{ flex: 1, gap: 6 }}>
                    <ProtectedPhoto
                      url={current.photos[a]?.url}
                      label={`${clientName} — ${ANGLE_LABELS_TR[a]} (${current.date})`}
                      watermark={wm(current.date)}
                      obscured={obscured}
                    />
                    <Text
                      className="font-sans text-text-secondary"
                      style={{ fontSize: 11, textAlign: "center" }}
                    >
                      {ANGLE_LABELS_TR[a]}
                    </Text>
                  </View>
                ))}
              </View>
            </ClinicCard>
          )}

          {sessions.length >= 2 && compare && (
            <ClinicCard>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {ANGLES.map((a) => (
                  <Chip key={a} label={ANGLE_LABELS_TR[a]} active={a === angle} onPress={() => setAngle(a)} />
                ))}
              </View>
              {(
                [
                  ["Önce", before, setBefore],
                  ["Sonra", after, setAfter],
                ] as const
              ).map(([title, value, set]) => (
                <View key={title} style={{ gap: 8 }}>
                  <SectionTitle>{title}</SectionTitle>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {asc.map((s) => (
                      <Chip
                        key={s.date}
                        label={longDateLabel(s.date)}
                        active={s.date === value}
                        onPress={() => set(s.date)}
                      />
                    ))}
                  </ScrollView>
                  <View style={{ width: "70%", alignSelf: "center" }}>
                    <ProtectedPhoto
                      url={value ? byDate.get(value)?.photos[angle]?.url : undefined}
                      label={`${clientName} — ${title}`}
                      watermark={value ? wm(value) : ""}
                      obscured={obscured}
                    />
                  </View>
                </View>
              ))}
            </ClinicCard>
          )}
          {sessions.length > 0 && (
            <Muted>Görseller 10 dk geçerli özel bağlantılarla açılır; herkese açık bağlantı üretilmez.</Muted>
          )}
        </>
      )}
    </View>
  );
}

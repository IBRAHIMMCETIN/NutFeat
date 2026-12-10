import { LAB_STATUS_LABELS_TR, type ReviewStatus } from "@nutfeat/shared";
import type { LabQueueItem, LabResultView } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Linking, Pressable, Text, TextInput, View } from "react-native";
import { useAuth } from "../../lib/auth";
import { composeLabComment, splitLabComment } from "../../lib/clinic-review";
import { errorHaptic, successHaptic } from "../../lib/haptics";
import { Avatar } from "../Avatar";
import { Chip, ClinicButton, ClinicCard, ErrorNote, Muted, StatusPill, clinic, cs } from "./ClinicUI";

const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));

const TONE = { PENDING_REVIEW: "warning", REVIEWED: "success", NEEDS_REVISION: "danger" } as const;

type Lab = LabResultView & Partial<Pick<LabQueueItem, "clientName" | "clientAvatarUrl">>;

/**
 * Tahlil inceleme kartı (Klinik Modu): görsel tahliller kartta açılır, PDF'ler cihazın PDF
 * görüntüleyicisinde 5 dk geçerli bağlantıyla açılır. Referans notu + klinik değerlendirme
 * ve durum (Değerlendirildi / Tekrar Gerekli) kaydedilir.
 */
export function LabReviewCard({ lab, showClient = false }: { lab: Lab; showClient?: boolean }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const initial = splitLabComment(lab.dietitianComment);
  const [reference, setReference] = useState(initial.reference);
  const [evaluation, setEvaluation] = useState(initial.evaluation);
  const [status, setStatus] = useState<Exclude<ReviewStatus, "PENDING_REVIEW">>(
    lab.status === "NEEDS_REVISION" ? "NEEDS_REVISION" : "REVIEWED",
  );
  const [editing, setEditing] = useState(lab.status === "PENDING_REVIEW");
  const [previewOpen, setPreviewOpen] = useState(false);
  const isImage = lab.mimeType.startsWith("image/");

  const save = useMutation({
    mutationFn: () => {
      const comment = composeLabComment(reference, evaluation);
      return api.reviewLabResult(lab.clientId, lab.labId, {
        testDate: lab.testDate,
        status,
        ...(comment ? { comment } : {}),
      });
    },
    onSuccess: () => {
      successHaptic();
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ["clinic-labs", lab.clientId] });
      void qc.invalidateQueries({ queryKey: ["clinic-lab-queue"] });
    },
    onError: () => errorHaptic(),
  });

  const open = async () => {
    if (isImage) return setPreviewOpen((v) => !v);
    // Presigned GET en fazla 5 dk geçerli: süresi dolmuşsa listeyi yenileyip taze bağlantı alınır.
    if (lab.fileUrl) await Linking.openURL(lab.fileUrl).catch(() => undefined);
  };

  return (
    <ClinicCard>
      {showClient && lab.clientName && (
        <Pressable
          onPress={() => router.push(`/clinic/client/${lab.clientId}?section=labs` as never)}
          accessibilityRole="button"
          style={cs.row}
        >
          <Avatar name={lab.clientName} uri={lab.clientAvatarUrl} size="sm" />
          <Text
            className="font-sans-semibold text-text-primary"
            style={{ fontSize: 15, flex: 1 }}
            numberOfLines={1}
          >
            {lab.clientName}
          </Text>
        </Pressable>
      )}
      <View style={[cs.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text className="font-serif text-text-primary" style={{ fontSize: 18 }}>
            {lab.title}
          </Text>
          <Muted>
            {dateLabel(lab.testDate)} · {isImage ? "Görsel" : "PDF"}
          </Muted>
        </View>
        <StatusPill label={LAB_STATUS_LABELS_TR[lab.status]} tone={TONE[lab.status]} />
      </View>

      {previewOpen && isImage && lab.fileUrl && (
        <Image
          source={{ uri: lab.fileUrl }}
          resizeMode="contain"
          style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: clinic.track }}
          accessibilityLabel={`${lab.title} tahlil görseli`}
        />
      )}
      <ClinicButton
        title={isImage ? (previewOpen ? "Görseli Gizle" : "Tahlili Görüntüle") : "PDF'i Aç"}
        icon={isImage ? "image" : "file-text"}
        variant="secondary"
        compact
        disabled={!lab.fileUrl}
        onPress={() => void open()}
      />
      <View style={[cs.row, { gap: 6 }]}>
        <Feather name="lock" size={12} color={clinic.muted} />
        <Muted style={{ flex: 1 }}>
          Tahlil bağlantısı KVKK gereği 5 dakika geçerlidir; süre dolarsa yenileyin.
        </Muted>
      </View>
      {lab.clientNote ? (
        <View style={{ borderRadius: 12, backgroundColor: clinic.track, padding: 10 }}>
          <Muted>Danışan notu: {lab.clientNote}</Muted>
        </View>
      ) : null}

      {editing ? (
        <>
          <View style={{ gap: 6 }}>
            <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
              Referans notu
            </Text>
            <TextInput
              value={reference}
              onChangeText={setReference}
              multiline
              maxLength={600}
              placeholder="ör. Ferritin 12 ng/mL (ref. 15–150), B12 sınırda"
              placeholderTextColor="#6B605680"
              accessibilityLabel="Referans notu"
              style={[cs.input, { minHeight: 56, textAlignVertical: "top", paddingTop: 12 }]}
            />
          </View>
          <View style={{ gap: 6 }}>
            <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
              Klinik değerlendirme
            </Text>
            <TextInput
              value={evaluation}
              onChangeText={setEvaluation}
              multiline
              maxLength={1300}
              placeholder="Beslenme önerisi, takviye ve kontrol zamanı…"
              placeholderTextColor="#6B605680"
              accessibilityLabel="Klinik değerlendirme"
              style={[cs.input, { minHeight: 88, textAlignVertical: "top", paddingTop: 12 }]}
            />
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip
              label="Değerlendirildi"
              active={status === "REVIEWED"}
              onPress={() => setStatus("REVIEWED")}
            />
            <Chip
              label="Tekrar Gerekli"
              active={status === "NEEDS_REVISION"}
              onPress={() => setStatus("NEEDS_REVISION")}
            />
          </View>
          <ErrorNote error={save.error} />
          <ClinicButton
            title="Değerlendirmeyi Kaydet"
            icon="check"
            loading={save.isPending}
            onPress={() => save.mutate()}
          />
        </>
      ) : (
        <>
          {initial.reference ? <Muted>Referans: {initial.reference}</Muted> : null}
          {initial.evaluation ? (
            <View style={{ borderLeftWidth: 3, borderLeftColor: clinic.gold, paddingLeft: 10 }}>
              <Text className="font-sans text-text-primary" style={{ fontSize: 14, lineHeight: 20 }}>
                {initial.evaluation}
              </Text>
            </View>
          ) : null}
          <ClinicButton
            title="Değerlendirmeyi Düzenle"
            icon="edit-3"
            variant="secondary"
            compact
            onPress={() => setEditing(true)}
          />
        </>
      )}
    </ClinicCard>
  );
}

import { Feather } from "@expo/vector-icons";
import { LAB_STATUS_LABELS_TR, isoDateInTimeZone, type ReviewStatus } from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, Text, View } from "react-native";
import { MealRowSkeleton } from "../../components/Skeleton";
import { Body, Card, ErrorText, Eyebrow, Field, Heading, PrimaryButton, Screen } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { successHaptic, tapHaptic } from "../../lib/haptics";
import { useClientId, useLabs } from "../../lib/queries";
import { fileSize, putFileToS3 } from "../../lib/upload";
import { ClientTopBar } from "../../components/ProfileAvatarButton";

type LabMime = "application/pdf" | "image/jpeg" | "image/png" | "image/webp";
interface PickedFile {
  uri: string;
  name: string;
  mimeType: LabMime;
}

const MAX_BYTES = 15 * 1024 * 1024;
const STATUS_STYLE: Record<ReviewStatus, string> = {
  PENDING_REVIEW: "bg-status-warning/15 text-status-warning",
  REVIEWED: "bg-status-success/15 text-status-success",
  NEEDS_REVISION: "bg-status-danger/15 text-status-danger",
};
const longDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${iso}T12:00:00`),
  );

async function pickPdf(): Promise<PickedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return null;
  return { uri: asset.uri, name: asset.name, mimeType: "application/pdf" };
}

/** Tahlil fotoğrafı: okunabilirlik için 2000 px'e kadar, JPEG 0.85 (kırpma yok). */
async function pickImage(source: "camera" | "library"): Promise<PickedFile | null> {
  if (source === "camera") {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted)
      throw new Error("Kamera izni verilmedi. Ayarlardan NutFeat için kamera iznini açabilirsiniz.");
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
  const res =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return null;
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 2000) ctx.resize({ width: 2000 });
  const saved = await (await ctx.renderAsync()).saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  return { uri: saved.uri, name: "Tahlil fotoğrafı", mimeType: "image/jpeg" };
}

export default function LabsScreen() {
  const { api, signOut } = useAuth();
  const clientId = useClientId();
  const qc = useQueryClient();
  const labs = useLabs();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [title, setTitle] = useState("");
  const [testDate, setTestDate] = useState(isoDateInTimeZone(new Date()));
  const [note, setNote] = useState("");
  const [pickError, setPickError] = useState<unknown>(null);

  const choose = async (kind: "pdf" | "camera" | "library") => {
    tapHaptic();
    setPickError(null);
    try {
      const picked = kind === "pdf" ? await pickPdf() : await pickImage(kind);
      if (picked) setFile(picked);
    } catch (err) {
      setPickError(err);
    }
  };

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Önce bir PDF veya fotoğraf seçin.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(testDate))
        throw new Error("Tahlil tarihini YYYY-AA-GG biçiminde girin.");
      const sizeBytes = await fileSize(file.uri);
      if (sizeBytes > MAX_BYTES) throw new Error("Dosya 15 MB'tan büyük olamaz.");
      const ticket = await api.labUploadUrl(clientId, { mimeType: file.mimeType, sizeBytes, testDate });
      await putFileToS3(ticket, file.uri);
      return api.createLabResult(clientId, {
        labId: ticket.labId,
        title: title.trim() || "Kan tahlili",
        testDate,
        fileKey: ticket.key,
        mimeType: file.mimeType,
        ...(note.trim() ? { clientNote: note.trim() } : {}),
      });
    },
    onSuccess: () => {
      successHaptic();
      setFile(null);
      setTitle("");
      setNote("");
      void qc.invalidateQueries({ queryKey: ["labs", clientId] });
      Alert.alert("Tahliliniz yüklendi", "Diyetisyeniniz değerlendirdiğinde bildirim alacaksınız.");
    },
  });

  const items = labs.data?.items ?? [];

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <ClientTopBar />
        <View className="gap-1 pt-2">
          <Eyebrow>Sağlık</Eyebrow>
          <Heading className="text-3xl">Tahlillerim</Heading>
        </View>

        <Card className="gap-4">
          <Text className="font-serif text-lg text-text-primary">Yeni tahlil yükle</Text>
          <View className="flex-row gap-2">
            {(
              [
                ["pdf", "file-text", "PDF"],
                ["camera", "camera", "Fotoğraf"],
                ["library", "image", "Galeri"],
              ] as const
            ).map(([kind, icon, label]) => (
              <Pressable
                key={kind}
                onPress={() => void choose(kind)}
                className="flex-1 items-center gap-1 rounded-2xl border border-hairline bg-ivory py-3 active:bg-champagne"
              >
                <Feather name={icon} size={18} color="#9C7A47" />
                <Text className="font-sans-medium text-xs text-accent-gold-dark">{label}</Text>
              </Pressable>
            ))}
          </View>
          {file && (
            <View className="flex-row items-center gap-2 rounded-2xl bg-champagne px-3 py-2.5">
              <Feather
                name={file.mimeType === "application/pdf" ? "file-text" : "image"}
                size={16}
                color="#9C7A47"
              />
              <Text className="flex-1 font-sans text-sm text-text-primary" numberOfLines={1}>
                {file.name}
              </Text>
              <Pressable onPress={() => setFile(null)} hitSlop={10}>
                <Feather name="x" size={16} color="#6B6056" />
              </Pressable>
            </View>
          )}
          <Field
            label="Başlık"
            value={title}
            onChangeText={setTitle}
            placeholder="Örn. Hemogram, Biyokimya"
            maxLength={120}
          />
          <Field
            label="Tahlil tarihi (YYYY-AA-GG)"
            value={testDate}
            onChangeText={setTestDate}
            maxLength={10}
          />
          <Field
            label="Not (isteğe bağlı)"
            value={note}
            onChangeText={setNote}
            placeholder="Örn. Açlık kan şekeri dahil"
            maxLength={500}
            multiline
          />
          <ErrorText error={pickError ?? upload.error} />
          <PrimaryButton
            title="Tahlili Gönder"
            onPress={() => upload.mutate()}
            loading={upload.isPending}
            disabled={!file}
          />
          <Body className="text-[11px]">
            Dosyalarınız şifreli olarak saklanır ve yalnızca siz ve diyetisyeniniz kısa süreli bağlantıyla
            açabilirsiniz.
          </Body>
        </Card>

        <ErrorText error={labs.error} />
        {labs.isLoading && <MealRowSkeleton rows={2} />}
        {items.map((lab) => (
          <Card key={lab.labId} className="gap-3">
            <View className="flex-row items-start gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-champagne">
                <Feather
                  name={lab.mimeType === "application/pdf" ? "file-text" : "image"}
                  size={18}
                  color="#9C7A47"
                />
              </View>
              <View className="flex-1">
                <Text className="font-serif text-base text-text-primary">{lab.title}</Text>
                <Body className="text-xs">{longDate(lab.testDate)}</Body>
              </View>
              <Text
                className={`rounded-full px-2.5 py-1 font-sans-medium text-[11px] ${STATUS_STYLE[lab.status]}`}
              >
                {LAB_STATUS_LABELS_TR[lab.status]}
              </Text>
            </View>
            {lab.dietitianComment ? (
              <View className="gap-1 rounded-2xl border border-champagne-gold/40 bg-champagne px-4 py-3">
                <Text className="font-sans-semibold text-xs text-accent-gold-dark">
                  Diyetisyen değerlendirmesi
                </Text>
                <Text className="font-sans text-sm leading-5 text-text-primary">{lab.dietitianComment}</Text>
              </View>
            ) : lab.status === "PENDING_REVIEW" ? (
              <Body className="text-xs">Diyetisyeniniz henüz değerlendirmedi.</Body>
            ) : null}
            {lab.fileUrl && (
              <Pressable
                onPress={async () => {
                  // Bağlantı 5 dk geçerli: açmadan önce taze URL alınır.
                  const fresh = await labs.refetch();
                  const url = fresh.data?.items.find((l) => l.labId === lab.labId)?.fileUrl ?? lab.fileUrl;
                  if (url) void Linking.openURL(url);
                }}
                className="flex-row items-center gap-1.5 self-start"
              >
                <Feather name="external-link" size={14} color="#9C7A47" />
                <Text className="font-sans-medium text-xs text-accent-gold-dark">Dosyayı aç</Text>
              </Pressable>
            )}
          </Card>
        ))}

        <Pressable onPress={() => void signOut()} className="items-center py-3">
          <Text className="font-sans text-sm text-text-secondary">Çıkış yap</Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

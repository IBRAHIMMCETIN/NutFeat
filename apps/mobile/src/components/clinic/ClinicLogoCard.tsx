import { Feather } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Alert, Image, Platform, StyleSheet, Text, View } from "react-native";
import { SvgUri } from "react-native-svg";
import { useAuth } from "../../lib/auth";
import { NUTFEAT_MARK_PNG_DATA_URL } from "../../lib/brand-logo";
import { isSvgLogoUrl, logoMimeOf, validateLogo } from "../../lib/clinic-logo";
import { successHaptic, tapHaptic } from "../../lib/haptics";
import { useMe } from "../../lib/queries";
import { fileSize, putFileToS3 } from "../../lib/upload";
import { ClinicButton, ClinicCard, ErrorNote, Muted, SectionTitle, clinic } from "./ClinicUI";

/** Soft-luxury logo paleti (Klinik Modu): kum zemin, kırık beyaz kart, bronz vurgu, 16 px köşe. */
const L = { sand: "#FAF4EC", ivory: "#FDFBF7", bronze: "#8C6D46", line: "#EAE0D2", gold: "#C5A87C" } as const;

type Picked = { uri: string; mimeType: string | null };
type Source = "library" | "files";

/** Galeriden seçilen logo: şeffaflık korunsun diye PNG/WebP → PNG, diğerleri JPEG; en fazla 1200 px. */
async function pickFromLibrary(): Promise<Picked | null> {
  if (Platform.OS === "ios") {
    const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!p.granted) throw new Error("Fotoğraf erişim izni verilmedi.");
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 1,
    exif: false,
  });
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return null;
  const mime = logoMimeOf(asset.mimeType, asset.fileName);
  const transparent = mime === "image/png" || mime === "image/webp";
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 1200) ctx.resize({ width: 1200 });
  const saved = await (
    await ctx.renderAsync()
  ).saveAsync(transparent ? { format: SaveFormat.PNG } : { compress: 0.9, format: SaveFormat.JPEG });
  return { uri: saved.uri, mimeType: transparent ? "image/png" : "image/jpeg" };
}

/** Dosyalardan seçilen logo olduğu gibi yüklenir (SVG ve şeffaf PNG dahil). */
async function pickFromFiles(): Promise<Picked | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    copyToCacheDirectory: true,
  });
  const asset = res.canceled ? undefined : res.assets[0];
  return asset ? { uri: asset.uri, mimeType: logoMimeOf(asset.mimeType, asset.name) } : null;
}

/** Logo görseli: SVG için `SvgUri`, diğerleri için oran korumalı `Image`. */
function LogoImage({ uri, height, maxWidth }: { uri: string; height: number; maxWidth: number }) {
  if (isSvgLogoUrl(uri)) return <SvgUri uri={uri} height={height} width={maxWidth} />;
  return <Image source={{ uri }} style={{ height, width: maxWidth }} resizeMode="contain" />;
}

/**
 * "Klinik / Marka Logosu" (Klinik Modu): yükle, değiştir, kaldır + PDF antet önizlemesi.
 * Logo, diyet ve alışveriş listesi PDF'lerinde diyetisyen adının yanında öne çıkar.
 */
export function ClinicLogoCard({
  name,
  title,
  clinicName,
}: {
  name: string;
  title: string;
  clinicName: string;
}) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const me = useMe();
  const [localUri, setLocalUri] = useState<string | null>(null);
  const remoteUrl = me.data?.clinicLogoUrl ?? null;
  const shown = localUri ?? remoteUrl;

  const upload = useMutation({
    mutationFn: async (source: Source) => {
      const picked = source === "library" ? await pickFromLibrary() : await pickFromFiles();
      if (!picked) return null;
      const sizeBytes = await fileSize(picked.uri);
      const checked = validateLogo(picked.mimeType, sizeBytes);
      if (!checked.ok) throw new Error(checked.error);
      // SVG yerelde önizlenemeyebilir; yükleme bitince sunucu URL'i ile gösterilir.
      if (checked.mimeType !== "image/svg+xml") setLocalUri(picked.uri);
      const ticket = await api.clinicLogoUploadUrl({ mimeType: checked.mimeType, sizeBytes });
      await putFileToS3(ticket, picked.uri);
      return api.setClinicLogo(ticket.key);
    },
    onSuccess: (r) => {
      if (r) successHaptic();
    },
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: ["me"] });
      setLocalUri(null);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.removeClinicLogo(),
    onSuccess: () => {
      successHaptic();
      setLocalUri(null);
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const choose = () => {
    tapHaptic();
    Alert.alert("Klinik / Marka Logosu", "Logoyu nereden eklemek istersiniz?", [
      { text: "Galeriden seç", onPress: () => upload.mutate("library") },
      { text: "Dosyalardan seç (PNG/SVG)", onPress: () => upload.mutate("files") },
      { text: "Vazgeç", style: "cancel" },
    ]);
  };
  const confirmRemove = () =>
    Alert.alert("Logoyu kaldır", "PDF'lerde yalnızca adınız ve unvanınız gösterilecek.", [
      { text: "Vazgeç", style: "cancel" },
      { text: "Kaldır", style: "destructive", onPress: () => remove.mutate() },
    ]);

  const primary = clinicName || name || "Diyetisyen";
  const who = (clinicName ? [name, title] : [title]).filter(Boolean).join(" · ");

  return (
    <ClinicCard>
      <SectionTitle>Klinik / Marka Logosu</SectionTitle>
      <View style={s.drop} accessibilityLabel="Logo önizlemesi">
        {shown ? (
          <LogoImage uri={shown} height={72} maxWidth={220} />
        ) : (
          <View style={{ alignItems: "center", gap: 6 }}>
            <Feather name="image" size={24} color={L.bronze} />
            <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
              Henüz logo yüklenmedi
            </Text>
          </View>
        )}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <ClinicButton
            title={remoteUrl ? "Logoyu Değiştir" : "Logo Yükle"}
            icon="upload"
            variant="secondary"
            loading={upload.isPending}
            onPress={choose}
          />
        </View>
        {remoteUrl ? (
          <View style={{ flex: 1 }}>
            <ClinicButton
              title="Kaldır"
              icon="trash-2"
              variant="danger"
              loading={remove.isPending}
              onPress={confirmRemove}
            />
          </View>
        ) : null}
      </View>
      <Muted>
        PNG, JPG, WebP veya SVG · en fazla 2 MB. Şeffaf arka planlı yatay logo en iyi sonucu verir.
      </Muted>
      <ErrorNote error={upload.error ?? remove.error} />

      {/* PDF antet önizlemesi: diyetisyen ön planda, NutFeat footer'da küçük imza. */}
      <View style={s.sheet}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {shown ? <LogoImage uri={shown} height={40} maxWidth={96} /> : null}
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              className={shown ? "font-sans-semibold text-text-primary" : "font-serif text-text-primary"}
              style={{ fontSize: shown ? 13 : 16 }}
              numberOfLines={1}
            >
              {primary}
            </Text>
            {who ? (
              <Text
                className="font-sans"
                style={{
                  fontSize: 10,
                  color: shown ? clinic.muted : L.bronze,
                  letterSpacing: shown ? 0 : 0.6,
                }}
                numberOfLines={1}
              >
                {who}
              </Text>
            ) : null}
          </View>
          <Text className="font-sans" style={{ fontSize: 8, color: L.bronze, letterSpacing: 1 }}>
            DİYET LİSTESİ
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: L.gold, marginTop: 10 }} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: L.line, marginTop: 2 }} />
        <View style={{ gap: 6, marginTop: 12 }}>
          <View style={[s.bar, { width: "40%", backgroundColor: "#F4EDE2" }]} />
          <View style={[s.bar, { width: "100%" }]} />
          <View style={[s.bar, { width: "85%" }]} />
        </View>
        <View style={s.footer}>
          <Image
            source={{ uri: NUTFEAT_MARK_PNG_DATA_URL }}
            style={{ width: 16, height: 16, opacity: 0.55 }}
          />
          <Text className="font-sans" style={{ fontSize: 9, color: clinic.muted, opacity: 0.8 }}>
            Powered by NutFeat
          </Text>
        </View>
      </View>
      <Muted>Diyet Listesi ve Alışveriş Listesi PDF'lerinde aynı antet kullanılır.</Muted>
    </ClinicCard>
  );
}

const s = StyleSheet.create({
  drop: {
    minHeight: 120,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(140, 109, 70, 0.28)",
    backgroundColor: L.sand,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  sheet: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(140, 109, 70, 0.16)",
    backgroundColor: L.ivory,
    padding: 16,
  },
  bar: { height: 7, borderRadius: 4, backgroundColor: L.sand },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 16,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: L.line,
  },
});

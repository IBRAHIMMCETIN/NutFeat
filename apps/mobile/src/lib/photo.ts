import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

export interface PickedPhoto {
  uri: string;
  width: number;
  height: number;
}

/**
 * Kameradan veya galeriden tabak fotoğrafı seçer ve yüklemeden önce ~1280 px JPEG'e küçültür
 * (S3'e daha hızlı yükleme, mobil veri tasarrufu). Kullanıcı iptal ederse null döner.
 */
export async function pickMealPhoto(source: "camera" | "library"): Promise<PickedPhoto | null> {
  const permission =
    source === "camera"
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      source === "camera"
        ? "Kamera izni verilmedi. Ayarlardan NutFeat için kamera iznini açabilirsiniz."
        : "Fotoğraf erişim izni verilmedi.",
    );
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 1,
    allowsEditing: true,
    aspect: [1, 1],
  };
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 1280) context.resize({ width: 1280 });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ compress: 0.72, format: SaveFormat.JPEG });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** Yerel dosyayı Blob olarak okur (S3 presigned PUT gövdesi). */
export async function readAsBlob(uri: string): Promise<Blob> {
  const res = await fetch(uri);
  return res.blob();
}

import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

export interface PickedPhoto {
  uri: string;
  mimeType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
}

/**
 * Kameradan veya galeriden tabak fotoğrafı seçer ve yüklemeden önce istemcide sıkıştırır:
 * en fazla 1280 px genişlik, ~0.78 kalite; iOS/Android'de WebP, web önizlemesinde uyumluluk için JPEG.
 * Böylece S3 boyutu ve yükleme süresi en aza iner. Kullanıcı iptal ederse null döner.
 */
export async function pickMealPhoto(source: "camera" | "library"): Promise<PickedPhoto | null> {
  // Android 13+ sistem fotoğraf seçicisi (Photo Picker) izin gerektirmez; galeri izni yalnızca iOS'ta istenir.
  const needsPermission = source === "camera" || Platform.OS === "ios";
  if (needsPermission) {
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
  const webp = Platform.OS !== "web";
  const saved = await rendered.saveAsync({
    compress: 0.78,
    format: webp ? SaveFormat.WEBP : SaveFormat.JPEG,
  });
  return {
    uri: saved.uri,
    mimeType: webp ? "image/webp" : "image/jpeg",
    width: saved.width,
    height: saved.height,
  };
}

/** Yerel dosyayı Blob olarak okur (S3 presigned PUT gövdesi). */
export async function readAsBlob(uri: string): Promise<Blob> {
  const res = await fetch(uri);
  return res.blob();
}

import { beforeEach, describe, expect, it, vi } from "vitest";

const picker = vi.hoisted(() => ({
  launchCameraAsync: vi.fn(),
  launchImageLibraryAsync: vi.fn(),
  requestCameraPermissionsAsync: vi.fn(async () => ({ granted: true })),
  requestMediaLibraryPermissionsAsync: vi.fn(async () => ({ granted: true })),
}));
const manip = vi.hoisted(() => {
  const saveAsync = vi.fn(async () => ({ uri: "file:///clean.jpg", width: 1080, height: 1440 }));
  const resize = vi.fn();
  return {
    saveAsync,
    resize,
    manipulate: vi.fn(() => ({ resize, renderAsync: async () => ({ saveAsync }) })),
  };
});

vi.mock("expo-image-picker", () => picker);
vi.mock("expo-image-manipulator", () => ({
  ImageManipulator: { manipulate: manip.manipulate },
  SaveFormat: { JPEG: "jpeg", WEBP: "webp" },
}));
vi.mock("react-native", () => ({ Platform: { OS: "ios" } }));

const { pickProgressPhoto } = await import("./photo");

describe("gelişim fotoğrafı seçimi (EXIF / konum temizliği)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("seçiciden EXIF istenmez ve görsel her zaman yeniden kodlanır (metadata sıyrılır)", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///orig.heic", width: 3024, height: 4032, exif: { GPSLatitude: 41 } }],
    });
    const photo = await pickProgressPhoto("library");
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ exif: false, aspect: [3, 4] }),
    );
    expect(manip.manipulate).toHaveBeenCalledWith("file:///orig.heic");
    expect(manip.resize).toHaveBeenCalledWith({ width: 1080 });
    expect(manip.saveAsync).toHaveBeenCalledWith({ compress: 0.8, format: "jpeg" });
    // Dönen sonuç yalnızca yeniden kodlanmış dosyayı taşır; orijinal URI ve EXIF yoktur.
    expect(photo).toEqual({ uri: "file:///clean.jpg", mimeType: "image/jpeg", width: 1080, height: 1440 });
    expect(JSON.stringify(photo)).not.toContain("GPS");
  });

  it("kamera izni yoksa anlaşılır hata; iptalde null", async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: false });
    await expect(pickProgressPhoto("camera")).rejects.toThrow(/Kamera izni/);
    picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: [] });
    expect(await pickProgressPhoto("camera")).toBeNull();
  });
});

import type { MeResponse } from "@nutfeat/shared/client";
import { describe, expect, it } from "vitest";
import { applyProfileUpdate, resolveDisplayName } from "./me";

const me = (extra: Partial<MeResponse> = {}): MeResponse => ({
  sub: "s",
  role: "DIETITIAN",
  tenantId: "t",
  clientId: null,
  profile: { name: "Eski Ad", title: "Dyt.", clinicName: "Klinik" },
  ...extra,
});

describe("görünen ad", () => {
  it("token adı yerine veritabanındaki displayName'i önceler", () => {
    expect(resolveDisplayName(me({ displayName: "Dyt. Yeni Ad" }), "Token Adı")).toBe("Dyt. Yeni Ad");
  });

  it("displayName yoksa profil adına, o da yoksa oturum adına düşer", () => {
    expect(resolveDisplayName(me(), "Token Adı")).toBe("Eski Ad");
    expect(resolveDisplayName(me({ profile: null }), "Token Adı")).toBe("Token Adı");
    expect(resolveDisplayName(undefined, "Token Adı")).toBe("Token Adı");
  });

  it("kaydedilen profil önbelleğe işlenir ve ad anında değişir", () => {
    const next = applyProfileUpdate(me({ displayName: "Eski Ad", avatarUrl: "https://a" }), {
      name: "Dyt. Yeni Ad",
      title: "Uzm. Dyt.",
      clinicName: "Işık Klinik",
      avatarUrl: null,
      clinicLogoUrl: null,
    });
    expect(next?.displayName).toBe("Dyt. Yeni Ad");
    expect(next?.profile).toMatchObject({
      name: "Dyt. Yeni Ad",
      title: "Uzm. Dyt.",
      clinicName: "Işık Klinik",
    });
    expect(next?.avatarUrl).toBe("https://a");
    expect(resolveDisplayName(next, "Token Adı")).toBe("Dyt. Yeni Ad");
  });

  it("önbellek boşsa dokunmaz", () => {
    expect(
      applyProfileUpdate(undefined, {
        name: "X",
        title: null,
        clinicName: null,
        avatarUrl: null,
        clinicLogoUrl: null,
      }),
    ).toBeUndefined();
  });
});

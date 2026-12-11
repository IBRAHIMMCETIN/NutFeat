import type { MeResponse } from "@nutfeat/shared/client";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { ME_QUERY_KEY } from "./me";
import {
  PENDING_LABS_KEY,
  PENDING_REVIEWS_KEY,
  applySeen,
  countUnseen,
  latestIso,
  seenMutationHandlers,
} from "./notifications";

const me = (notificationsSeenAt: string | null = null): MeResponse => ({
  sub: "s",
  role: "DIETITIAN",
  tenantId: "t",
  clientId: null,
  profile: null,
  notificationsSeenAt,
});
const items = [
  { createdAt: "2026-12-10T08:00:00.000Z" },
  { createdAt: "2026-12-10T09:00:00.000Z" },
  { createdAt: "2026-12-10T10:00:00.000Z" },
];

describe("bildirim rozeti", () => {
  it("zil hiç açılmadıysa tüm bekleyen kayıtlar okunmamıştır", () => {
    expect(countUnseen(items, null)).toBe(3);
  });

  it("yalnızca zil en son açıldıktan sonra gelen kayıtlar sayılır", () => {
    expect(countUnseen(items, "2026-12-10T09:00:00.000Z")).toBe(1);
    expect(countUnseen(items, "2026-12-10T11:00:00.000Z")).toBe(0);
  });

  it("görüldü zamanı asla geriye alınmaz", () => {
    expect(latestIso("2026-12-10T09:00:00.000Z", "2026-12-10T08:00:00.000Z")).toBe(
      "2026-12-10T09:00:00.000Z",
    );
    expect(latestIso(null, "2026-12-10T08:00:00.000Z")).toBe("2026-12-10T08:00:00.000Z");
    expect(applySeen(me("2026-12-10T09:00:00.000Z"), "2026-12-10T08:00:00.000Z")?.notificationsSeenAt).toBe(
      "2026-12-10T09:00:00.000Z",
    );
    expect(applySeen(undefined, "2026-12-10T08:00:00.000Z")).toBeUndefined();
  });
});

describe("zil tıklaması (optimistic akış)", () => {
  const setup = () => {
    const qc = new QueryClient();
    qc.setQueryData(ME_QUERY_KEY, me());
    const h = seenMutationHandlers(qc, () => new Date("2026-12-10T12:00:00.000Z"));
    const badge = () =>
      countUnseen(items, qc.getQueryData<MeResponse>(ME_QUERY_KEY)?.notificationsSeenAt ?? null);
    return { qc, h, badge };
  };

  it("tıklandığı anda sayaç 0 olur, sunucu yanıtı önbelleğe işlenir ve sorgular tazelenir", async () => {
    const { qc, h, badge } = setup();
    expect(badge()).toBe(3);
    await h.onMutate();
    expect(badge()).toBe(0);
    h.onSuccess({ seenAt: "2026-12-10T12:00:01.000Z" });
    expect(qc.getQueryData<MeResponse>(ME_QUERY_KEY)?.notificationsSeenAt).toBe("2026-12-10T12:00:01.000Z");
    const spy = vi.spyOn(qc, "invalidateQueries");
    await h.onSettled();
    const keys = spy.mock.calls.map((c) => c[0]?.queryKey);
    expect(keys).toEqual([ME_QUERY_KEY, PENDING_REVIEWS_KEY, PENDING_LABS_KEY]);
  });

  it("istek başarısız olursa önceki sayaç geri gelir", async () => {
    const { h, badge } = setup();
    const ctx = await h.onMutate();
    expect(badge()).toBe(0);
    h.onError(new Error("ağ"), undefined, ctx);
    expect(badge()).toBe(3);
  });
});

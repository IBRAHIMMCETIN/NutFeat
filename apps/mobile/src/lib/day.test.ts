import { describe, expect, it } from "vitest";
import { greetingFor, nextMeal } from "./day";

const plan = {
  meals: [
    { type: "BREAKFAST", scheduledTime: "08:30", targetKcal: 450, items: [] },
    { type: "LUNCH", scheduledTime: "13:00", targetKcal: 600, items: [] },
    { type: "DINNER", scheduledTime: "19:30", targetKcal: 550, items: [] },
  ],
} as const;

describe("nextMeal", () => {
  it("şu anki saatten sonraki ilk öğünü döner", () => {
    expect(nextMeal(plan as never, new Date(2026, 11, 5, 10, 0))?.type).toBe("LUNCH");
    expect(nextMeal(plan as never, new Date(2026, 11, 5, 13, 0))?.type).toBe("LUNCH");
  });
  it("gün bittiyse null", () => {
    expect(nextMeal(plan as never, new Date(2026, 11, 5, 22, 0))).toBeNull();
  });
});

describe("greetingFor", () => {
  it("saate göre selamlar", () => {
    expect(greetingFor(new Date(2026, 11, 5, 9))).toBe("Günaydın");
    expect(greetingFor(new Date(2026, 11, 5, 21))).toBe("İyi akşamlar");
  });
});

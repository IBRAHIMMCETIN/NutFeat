import { describe, expect, it } from "vitest";
import {
  ALLERGENS,
  ALLERGEN_LABELS_TR,
  ClientProfileSchema,
  CreateClientInputSchema,
  DIETARY_PREFERENCES,
  DIETARY_PREFERENCE_LABELS_TR,
  UpdateClientProfileInputSchema,
  findDietaryConflicts,
  dislikedFoodSuggestions,
  dislikedTagOf,
  hasDietaryInfo,
  type FoodLike,
} from "../src/index.js";

const food = (name: string, extra: Partial<FoodLike> = {}): FoodLike => ({ name, ...extra });

describe("beslenme tercihi sabitleri", () => {
  it("her tercih ve alerjenin Türkçe etiketi var", () => {
    for (const p of DIETARY_PREFERENCES) expect(DIETARY_PREFERENCE_LABELS_TR[p]).toBeTruthy();
    for (const a of ALLERGENS) expect(ALLERGEN_LABELS_TR[a]).toBeTruthy();
    expect(ALLERGEN_LABELS_TR.MILK_LACTOSE).toBe("Süt / Laktoz");
    expect(DIETARY_PREFERENCE_LABELS_TR.PESCATARIAN).toBe("Pesketaryen");
  });
});

describe("beslenme tercihi şemaları", () => {
  it("profil güncellemesi geçerli alanları kabul eder, tekrarları ayıklar", () => {
    const parsed = UpdateClientProfileInputSchema.parse({
      dietaryPreferences: ["VEGAN", "VEGAN", "GLUTEN_FREE"],
      allergens: ["SESAME"],
      dislikedFoods: ["  Brokoli ", "brokoli", "Ciğer"],
      dietaryNotes: "  Akşamları hafif tercih ediyor ",
    });
    expect(parsed.dietaryPreferences).toEqual(["VEGAN", "GLUTEN_FREE"]);
    expect(parsed.dislikedFoods).toEqual(["Brokoli", "Ciğer"]);
    expect(parsed.dietaryNotes).toBe("Akşamları hafif tercih ediyor");
  });

  it("bilinmeyen tercih/alerjen kodunu, boş ve uzun besin adını, fazla etiketi reddeder", () => {
    expect(UpdateClientProfileInputSchema.safeParse({ dietaryPreferences: ["CARNIVORE"] }).success).toBe(
      false,
    );
    expect(UpdateClientProfileInputSchema.safeParse({ allergens: ["Süt"] }).success).toBe(false);
    expect(UpdateClientProfileInputSchema.safeParse({ dislikedFoods: ["  "] }).success).toBe(false);
    expect(UpdateClientProfileInputSchema.safeParse({ dislikedFoods: ["x".repeat(61)] }).success).toBe(false);
    const many = Array.from({ length: 31 }, (_, i) => `Besin ${i}`);
    expect(UpdateClientProfileInputSchema.safeParse({ dislikedFoods: many }).success).toBe(false);
    expect(UpdateClientProfileInputSchema.safeParse({ dietaryNotes: "a".repeat(501) }).success).toBe(false);
  });

  it("boş diziler ve null not seçimleri temizlemek için geçerlidir", () => {
    const parsed = UpdateClientProfileInputSchema.parse({ allergens: [], dietaryNotes: null });
    expect(parsed).toEqual({ allergens: [], dietaryNotes: null });
  });

  it("eski (alansız) profil kayıtları geçerli kalır; yeni alanlar opsiyonel", () => {
    const base = {
      clientId: "c1",
      tenantId: "t1",
      fullName: "Ayşe",
      email: "a@example.com",
      targets: { kcal: 1800, protein: 100, carbs: 200, fat: 60, waterMl: 2000 },
      notificationPrefs: {
        mealReminders: true,
        waterReminders: true,
        supplementReminders: true,
        progressPhotoReminders: true,
        dietitianComments: true,
      },
      status: "ACTIVE",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };
    expect(ClientProfileSchema.safeParse(base).success).toBe(true);
    const withDiet = ClientProfileSchema.parse({ ...base, allergens: ["EGG"], dislikedFoods: ["Tarçın"] });
    expect(withDiet.allergens).toEqual(["EGG"]);
  });

  it("diyetisyenin danışan eklemesi beslenme bilgilerini opsiyonel kabul eder", () => {
    const input = {
      fullName: "Ali",
      email: "ali@example.com",
      targets: { kcal: 2000, protein: 120, carbs: 220, fat: 70, waterMl: 2500 },
    };
    expect(CreateClientInputSchema.safeParse(input).success).toBe(true);
    expect(CreateClientInputSchema.safeParse({ ...input, allergens: ["SOY"] }).success).toBe(true);
    expect(CreateClientInputSchema.safeParse({ ...input, allergens: ["PEANUT"] }).success).toBe(false);
  });
});

describe("findDietaryConflicts", () => {
  it("alerjenleri ad ve kategoriden yakalar", () => {
    const p = { allergens: ["MILK_LACTOSE", "GLUTEN_WHEAT", "NUTS_PEANUT", "SESAME"] as const };
    expect(
      findDietaryConflicts(food("Beyaz peynir", { category: "CHEESE" }), { allergens: [...p.allergens] })[0],
    ).toMatchObject({ kind: "ALLERGEN", code: "MILK_LACTOSE" });
    expect(findDietaryConflicts(food("Tam buğday ekmeği"), { allergens: ["GLUTEN_WHEAT"] })).toHaveLength(1);
    expect(findDietaryConflicts(food("Fındıklı gofret"), { allergens: ["NUTS_PEANUT"] })).toHaveLength(1);
    expect(findDietaryConflicts(food("Tahin"), { allergens: ["SESAME"] })).toHaveLength(1);
    expect(findDietaryConflicts(food("Yumurta (haşlanmış)"), { allergens: ["EGG"] })).toHaveLength(1);
    expect(findDietaryConflicts(food("Somon fileto"), { allergens: ["FISH_SEAFOOD"] })).toHaveLength(1);
  });

  it("muaf ifadeler ve kısa kelimeler yanlış alarm vermez", () => {
    expect(findDietaryConflicts(food("Badem sütü"), { allergens: ["MILK_LACTOSE"] })).toHaveLength(0);
    expect(findDietaryConflicts(food("Glutensiz ekmek"), { allergens: ["GLUTEN_WHEAT"] })).toHaveLength(0);
    expect(findDietaryConflicts(food("Hindistan cevizi yağı"), { allergens: ["NUTS_PEANUT"] })).toHaveLength(
      0,
    );
    // "un" yalnızca tam kelime: "Unlu" değil, "Yulaf" hiç değil.
    expect(findDietaryConflicts(food("Yulaf ezmesi"), { allergens: ["GLUTEN_WHEAT"] })).toHaveLength(0);
    expect(findDietaryConflicts(food("Tonik"), { allergens: ["FISH_SEAFOOD"] })).toHaveLength(0);
    expect(findDietaryConflicts(food("Elma"), { allergens: [...ALLERGENS] })).toHaveLength(0);
  });

  it("beslenme tarzı ihlallerini işaretler", () => {
    const chicken = food("Tavuk göğsü", { category: "POULTRY" });
    const salmon = food("Somon", { category: "FISH_SEAFOOD" });
    const yogurt = food("Yoğurt", { category: "DAIRY" });
    expect(findDietaryConflicts(chicken, { dietaryPreferences: ["VEGETARIAN"] })[0]?.kind).toBe("PREFERENCE");
    expect(findDietaryConflicts(salmon, { dietaryPreferences: ["PESCATARIAN"] })).toHaveLength(0);
    expect(findDietaryConflicts(chicken, { dietaryPreferences: ["PESCATARIAN"] })).toHaveLength(1);
    expect(findDietaryConflicts(yogurt, { dietaryPreferences: ["VEGAN"] })).toHaveLength(1);
    expect(findDietaryConflicts(yogurt, { dietaryPreferences: ["VEGETARIAN"] })).toHaveLength(0);
    expect(findDietaryConflicts(yogurt, { dietaryPreferences: ["LACTOSE_FREE"] })).toHaveLength(1);
    expect(
      findDietaryConflicts(food("Laktozsuz süt"), { dietaryPreferences: ["LACTOSE_FREE"] }),
    ).toHaveLength(0);
    expect(findDietaryConflicts(food("Kuzukulağı"), { dietaryPreferences: ["VEGAN"] })).toHaveLength(0);
  });

  it("ketojenik tarzda yüksek karbonhidratlı besini işaretler", () => {
    const rice = food("Pirinç pilavı", { per100g: { carbs: 28 } });
    const avocado = food("Avokado", { per100g: { carbs: 9 } });
    expect(findDietaryConflicts(rice, { dietaryPreferences: ["KETOGENIC"] })[0]?.message).toContain("28 g");
    expect(findDietaryConflicts(avocado, { dietaryPreferences: ["KETOGENIC"] })).toHaveLength(0);
  });

  it("sevilmeyen besinleri Türkçe eklerle eşleştirir", () => {
    const p = { dislikedFoods: ["Kinoalı ürünler", "Ciğer", "Tarçın", "Brokoli"] };
    expect(findDietaryConflicts(food("Kinoa (pişmiş)"), p)[0]).toMatchObject({
      kind: "DISLIKED",
      code: "Kinoalı ürünler",
    });
    expect(findDietaryConflicts(food("Dana ciğeri"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Tarçınlı süt"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Haşlanmış brokoli"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Karnabahar"), p)).toHaveLength(0);
    // "ürünler" gibi genel kelimeler tek başına eşleşmez.
    expect(
      findDietaryConflicts(food("Süt ürünleri karışımı"), { dislikedFoods: ["Soya ürünleri"] }),
    ).toHaveLength(0);
  });

  it("profil yoksa veya boşsa çakışma yok", () => {
    expect(findDietaryConflicts(food("Tavuk"), null)).toEqual([]);
    expect(findDietaryConflicts(food("Tavuk"), {})).toEqual([]);
  });

  it("hasDietaryInfo yalnızca dolu bilgi varsa true", () => {
    expect(hasDietaryInfo(null)).toBe(false);
    expect(hasDietaryInfo({ allergens: [], dislikedFoods: [] })).toBe(false);
    expect(hasDietaryInfo({ dietaryNotes: "  " })).toBe(false);
    expect(hasDietaryInfo({ dislikedFoods: ["Ciğer"] })).toBe(true);
  });
});

describe("sevilmeyen besin önerileri", () => {
  it("parantez içi ayrıntıyı atar", () => {
    expect(dislikedTagOf("Tarçın (Toz)")).toBe("Tarçın");
    expect(dislikedTagOf("İsot (Urfa Biberi)")).toBe("İsot");
    expect(dislikedTagOf("Brokoli")).toBe("Brokoli");
  });

  it("tekrarları ve listede olanları Türkçe karakter duyarsız ayıklar", () => {
    const foods = [
      { name: "Tarçın (Toz)" },
      { name: "Salep (Tarçınlı, Sütlü)" },
      { name: "Tarcin" },
      { name: "Ciğer" },
    ];
    expect(dislikedFoodSuggestions(foods, ["ciger"])).toEqual(["Tarçın", "Salep"]);
    expect(dislikedFoodSuggestions(foods, [], 1)).toEqual(["Tarçın"]);
  });

  it("katalogdan seçilen baharat etiketleri katalog besinleriyle eşleşir", () => {
    const p = { dislikedFoods: ["Tarçın", "Kişniş", "Muskat", "Köri"] };
    expect(findDietaryConflicts(food("Tarçın (Toz)"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Taze Kişniş"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Muskat (Hindistan Cevizi Tozu)"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Köri Soslu Tavuk"), p)).toHaveLength(1);
    expect(findDietaryConflicts(food("Karabiber"), p)).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import {
  CONSENT_POLICY_VERSION,
  HEALTH_DATA_CATEGORIES,
  HEALTH_DATA_CONSENT_TEXT,
  KVKK_DISCLOSURE_TEXT,
  LEGAL_DOCUMENTS,
  legalDocumentToPlainText,
} from "../src/index.js";

const LAB_ITEM =
  "Danışan veya diyetisyen tarafından paylaşılan laboratuvar/kan tahlili sonuçları ve biyokimyasal sağlık değerleri";

describe("KVKK metin bütünlüğü", () => {
  it("sürüm değişmedi: mevcut onaylar geçerli kalır", () => {
    expect(CONSENT_POLICY_VERSION).toBe("v1.0");
    for (const d of LEGAL_DOCUMENTS) expect(d.version).toBe("v1.0");
  });

  it("tahlil verisi her iki metinde, diğer sağlık verisi kategorileriyle birlikte yer alır", () => {
    expect(HEALTH_DATA_CATEGORIES).toContain(LAB_ITEM);
    for (const doc of [KVKK_DISCLOSURE_TEXT, HEALTH_DATA_CONSENT_TEXT]) {
      const text = legalDocumentToPlainText(doc);
      expect(text).toContain(LAB_ITEM);
      expect(text).toMatch(/Tanita/);
      expect(text).toMatch(/alerjen/);
      expect(text).toMatch(/Apple Health \/ Google Health Connect/);
    }
  });

  it("her bölümün başlığı ve içeriği dolu (eksik metin yok)", () => {
    for (const doc of LEGAL_DOCUMENTS) {
      expect(doc.title.length).toBeGreaterThan(20);
      expect(doc.sections.length).toBeGreaterThan(0);
      for (const s of doc.sections) {
        expect(s.heading.trim()).not.toBe("");
        const body = [...(s.paragraphs ?? []), ...(s.items ?? [])];
        expect(body.length).toBeGreaterThan(0);
        for (const line of body) expect(line.trim().length).toBeGreaterThan(10);
      }
    }
    expect(legalDocumentToPlainText(KVKK_DISCLOSURE_TEXT)).toMatch(/KVKK m\.11|Haklarınız/);
    expect(legalDocumentToPlainText(HEALTH_DATA_CONSENT_TEXT)).toMatch(/geri çek/);
  });
});

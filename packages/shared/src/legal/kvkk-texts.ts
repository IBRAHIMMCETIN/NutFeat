import { CONSENT_POLICY_VERSION } from "../domain/consent.js";

/**
 * KVKK yasal metinlerinin tek kaynağı (mobil onay ekranı, Profilim, web paneli).
 * Metin içeriği güncellenebilir; kapsam değişikliği yeniden onay gerektirdiğinde
 * CONSENT_POLICY_VERSION ayrıca artırılmalıdır. Canlı kullanım öncesi hukuk danışmanı onayı önerilir.
 */
export interface LegalSection {
  heading: string;
  paragraphs?: readonly string[];
  items?: readonly string[];
}

export interface LegalDocument {
  id: "KVKK_DISCLOSURE" | "HEALTH_DATA_EXPLICIT";
  title: string;
  version: string;
  summary: string;
  sections: readonly LegalSection[];
}

/**
 * İşlenen özel nitelikli sağlık verisi kategorileri (KVKK m.6).
 * Aydınlatma Metni ve Açık Rıza Metni bu listeyi birebir paylaşır.
 */
export const HEALTH_DATA_CATEGORIES = [
  "Antropometrik ölçümler ve vücut analizi (Tanita) değerleri: boy, kilo, yağ/kas oranı, bel-kalça çevresi vb.",
  "Danışan veya diyetisyen tarafından paylaşılan laboratuvar/kan tahlili sonuçları ve biyokimyasal sağlık değerleri",
  "Beslenme tercihleri, gıda alerjenleri, tüketilmeyen besinler ve diyetle ilgili sağlık notları",
  "Öğün kayıtları ve tabak fotoğrafları, kalori/makro değerleri, su, uyku ve takviye kullanımı",
  "Apple Health / Google Health Connect üzerinden izninizle alınan günlük adım ve uyku verileri",
  "Açık rızanızla yüklenen vücut gelişim fotoğrafları (ayrı açık rızaya tabidir)",
] as const;

export const KVKK_DISCLOSURE_TEXT: LegalDocument = {
  id: "KVKK_DISCLOSURE",
  title: "Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni",
  version: CONSENT_POLICY_VERSION,
  summary:
    "Beslenme danışmanlığı hizmeti kapsamında hangi kişisel ve sağlık verilerinizin, hangi amaçla işlendiğini ve haklarınızı açıklar.",
  sections: [
    {
      heading: "1. Veri Sorumlusu",
      paragraphs: [
        '6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca kişisel verileriniz, hizmet aldığınız diyetisyen tarafından veri sorumlusu sıfatıyla; NutFeat platformu tarafından ise veri işleyen sıfatıyla, diyetisyeninizin talimatları doğrultusunda işlenir.',
      ],
    },
    {
      heading: "2. İşlenen Kişisel Veriler",
      paragraphs: [
        "Kimlik ve iletişim verileri: ad-soyad, e-posta, telefon, doğum tarihi, cinsiyet, profil fotoğrafı.",
      ],
      items: HEALTH_DATA_CATEGORIES,
    },
    {
      heading: "3. İşleme Amaçları",
      items: [
        "Kişiye özel beslenme planının hazırlanması, uygulanması ve güncellenmesi",
        "Öğün, ölçüm, tahlil ve gelişim takibinin diyetisyeniniz tarafından yapılması",
        "Diyetisyeninizle 1-1 mesajlaşma, randevu ve hatırlatma bildirimlerinin sağlanması",
        "Hizmet güvenliğinin sağlanması ve yasal yükümlülüklerin yerine getirilmesi",
      ],
    },
    {
      heading: "4. Hukuki Sebep",
      paragraphs: [
        "Kimlik ve iletişim verileriniz sözleşmenin kurulması ve ifası (KVKK m.5/2-c) ile veri sorumlusunun meşru menfaati (m.5/2-f) kapsamında; özel nitelikli sağlık verileriniz ise yalnızca açık rızanıza (KVKK m.6/2) dayanılarak işlenir.",
      ],
    },
    {
      heading: "5. Aktarım ve Saklama",
      paragraphs: [
        "Verileriniz Amazon Web Services (AWS) Avrupa Birliği – Stockholm (eu-north-1) bölgesindeki, aktarımda ve depolamada şifrelenen sunucularda barındırılır. Verileriniz yalnızca diyetisyeninizle paylaşılır; reklam veya pazarlama amacıyla kullanılmaz, üçüncü kişilere satılmaz. Fotoğraf ve tahlil dosyaları herkese açık bağlantılarla paylaşılmaz; yalnızca kısa süreli, kişiye özel bağlantılarla görüntülenir.",
        "Verileriniz danışmanlık ilişkisi süresince ve ilgili mevzuatta öngörülen süreler boyunca saklanır; süre sonunda silinir veya anonim hale getirilir.",
      ],
    },
    {
      heading: "6. Haklarınız (KVKK m.11)",
      items: [
        "Kişisel verilerinizin işlenip işlenmediğini öğrenme ve bilgi talep etme",
        "İşleme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme",
        "Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme",
        "Eksik veya yanlış işlenmişse düzeltilmesini, şartları oluştuğunda silinmesini isteme",
        "Otomatik sistemlerle analiz sonucu aleyhinize bir sonuca itiraz etme",
        "Kanuna aykırı işleme nedeniyle zarara uğramanız halinde zararın giderilmesini talep etme",
      ],
      paragraphs: [
        "Açık rızanızı dilediğiniz zaman geri çekebilir, taleplerinizi diyetisyeninize uygulama içi mesajla iletebilirsiniz.",
      ],
    },
  ],
};

export const HEALTH_DATA_CONSENT_TEXT: LegalDocument = {
  id: "HEALTH_DATA_EXPLICIT",
  title:
    "Özel Nitelikli Sağlık Verilerinin İşlenmesi ve Bulut Altyapısında Barındırılmasına İlişkin Açık Rıza Metni",
  version: CONSENT_POLICY_VERSION,
  summary:
    "Sağlık verilerinizin beslenme danışmanlığı amacıyla işlenmesine ve şifreli bulut altyapısında saklanmasına ilişkin ayrı ve isteğe bağlı açık rızanız.",
  sections: [
    {
      heading: "Kapsam",
      paragraphs: [
        "Aydınlatma Metni'ni okuduğumu; aşağıda sayılan özel nitelikli sağlık verilerimin, beslenme danışmanlığı hizmetinin yürütülmesi amacıyla diyetisyenim tarafından işlenmesine açık rıza verdiğimi beyan ederim:",
      ],
      items: HEALTH_DATA_CATEGORIES,
    },
    {
      heading: "Bulut Altyapısında Barındırma",
      paragraphs: [
        "Bu verilerin Amazon Web Services (AWS) Avrupa Birliği – Stockholm (eu-north-1) bölgesindeki şifreli sunucularda barındırılmasına ve bu amaçla yurt dışına aktarılmasına açık rıza veriyorum.",
      ],
    },
    {
      heading: "Gönüllülük ve Geri Çekme",
      paragraphs: [
        "Bu onay, Aydınlatma Metni ve Kullanım Koşulları onayından ayrıdır ve isteğe bağlıdır. Ancak açık rıza verilmeden hiçbir sağlık verisi (öğün, ölçüm, tahlil, fotoğraf) kaydedilemez.",
        "Açık rızamı dilediğim zaman geri çekebileceğimi; geri çekmenin, geri çekme anına kadar yapılan işlemlerin hukuka uygunluğunu etkilemeyeceğini biliyorum.",
      ],
    },
  ],
};

export const LEGAL_DOCUMENTS = [KVKK_DISCLOSURE_TEXT, HEALTH_DATA_CONSENT_TEXT] as const;

/** Metni düz yazıya çevirir (bütünlük testleri ve paylaşım için). */
export function legalDocumentToPlainText(doc: LegalDocument): string {
  const parts = [doc.title, `Sürüm: ${doc.version}`];
  for (const s of doc.sections) {
    parts.push(s.heading, ...(s.paragraphs ?? []), ...(s.items ?? []).map((i) => `• ${i}`));
  }
  return parts.join("\n");
}

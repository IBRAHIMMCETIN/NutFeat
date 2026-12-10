/** Onay düğmesi paleti (KVKK & Danışan Mahremiyeti Taahhütnamesi): pasifken de net görünür. */
export const consentButtonColors = {
  active: { bg: "#8C6D46", fg: "#FDFBF7", border: "#8C6D46" },
  pressed: { bg: "#7A5C38", fg: "#FDFBF7", border: "#7A5C38" },
  inactive: { bg: "#EAE0D2", fg: "#8A7B6A", border: "#D5C7B4" },
} as const;

/** WCAG 2.x göreli parlaklık kontrast oranı (ör. "#8C6D46" ↔ "#FDFBF7"). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = hex.replace("#", "");
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(n.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/**
 * Klinik Modu aksiyon düğmeleri ("Yorumla ve Onayla", "Hızlı Onayla", "Plana Uygun Değil"):
 * her varyantın aktif, basılı ve pasif (gönderiliyor / devre dışı) durumu krem kart zemininde
 * okunur kalır. Birincil varyant KVKK onay paletini paylaşır.
 */
export const clinicButtonColors = {
  primary: consentButtonColors,
  secondary: {
    active: { bg: "#F4EDE2", fg: "#7A5C38", border: "#D5C7B4" },
    pressed: { bg: "#EAE0D2", fg: "#7A5C38", border: "#C5A87C" },
    inactive: consentButtonColors.inactive,
  },
  danger: {
    active: { bg: "#F6E9E6", fg: "#9A4F48", border: "#DDB5AF" },
    pressed: { bg: "#EFDAD6", fg: "#8A443E", border: "#B86B63" },
    inactive: consentButtonColors.inactive,
  },
} as const;

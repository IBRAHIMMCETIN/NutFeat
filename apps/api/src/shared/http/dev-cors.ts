/**
 * Yerel geliştirme CORS izin listesi: localhost / 127.0.0.1 / LAN (10.x, 192.168.x) üzerindeki her port.
 * Expo web 8081 doluysa 8082'ye geçer; panel 5173'tür — hepsi kapsanır. Üretimde CORS'u API Gateway yönetir.
 */
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/;

export function isLocalDevOrigin(origin: string | undefined): origin is string {
  return typeof origin === "string" && LOCAL_ORIGIN.test(origin);
}

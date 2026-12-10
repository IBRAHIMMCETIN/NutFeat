/**
 * Danışan uygulamasının anlık senkronu: diyetisyen plan yayınladığında / ölçüm girdiğinde gelen
 * bildirimin bağlantısına göre ilgili sorgular tazelenir (uygulama açıkken bildirim düştüğü anda).
 */
export function queryKeysForLink(link: unknown, clientId: string): readonly (readonly string[])[] {
  if (typeof link !== "string") return [];
  if (link.startsWith("/meals")) return [["activePlan", clientId], ["day", clientId], ["me"]];
  if (link.startsWith("/measurements")) return [["measurements", clientId], ["me"]];
  if (link.startsWith("/labs")) return [["labs", clientId]];
  if (link.startsWith("/messages")) return [["messages", clientId]];
  return [];
}

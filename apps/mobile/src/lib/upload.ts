import { readAsBlob } from "./photo";

/** Yerel dosyayı 60 sn geçerli presigned PUT ile doğrudan S3'e yükler (Lambda'dan geçmez). */
export async function putFileToS3(
  ticket: { uploadUrl: string; headers: Record<string, string> },
  uri: string,
) {
  const blob = await readAsBlob(uri);
  const res = await fetch(ticket.uploadUrl, { method: "PUT", headers: ticket.headers, body: blob });
  if (!res.ok) throw new Error("Dosya yüklenemedi, lütfen tekrar deneyin.");
}

/** Dosyanın bayt boyutu (presigned imzadaki Content-Length ile birebir aynı olmalı). */
export async function fileSize(uri: string): Promise<number> {
  const blob = await readAsBlob(uri);
  return blob.size;
}

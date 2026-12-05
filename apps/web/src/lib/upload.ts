/**
 * Tarayıcıdan S3'e doğrudan yükleme: dosya API (Lambda) üzerinden geçmez; 60 sn geçerli presigned PUT
 * kullanılır. İmzaya Content-Type ve Content-Length dahildir, bu yüzden boyut tam olarak bildirilmelidir.
 */
export async function putToS3(ticket: { uploadUrl: string; headers: Record<string, string> }, body: Blob) {
  const res = await fetch(ticket.uploadUrl, { method: "PUT", headers: ticket.headers, body });
  if (!res.ok) throw new Error("Dosya yüklenemedi, lütfen tekrar deneyin.");
}

/** Profil fotoğrafını kare kırpar ve en fazla `size` piksel JPEG'e küçültür (yükleme boyutu ~100 KB). */
export async function squareJpeg(file: File, size = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const target = Math.min(size, side);
  const canvas = document.createElement("canvas");
  canvas.width = target;
  canvas.height = target;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Görsel işlenemedi");
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    target,
    target,
  );
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Görsel işlenemedi"))), "image/jpeg", 0.86),
  );
}

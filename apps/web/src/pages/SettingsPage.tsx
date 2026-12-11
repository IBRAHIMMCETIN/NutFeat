import type { MeResponse } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ClinicLogoSettings } from "../components/ClinicLogoSettings";
import { LegalLinks } from "../components/LegalDocuments";
import { Avatar, Button, Card, ErrorNote, Field, PageHeader, SectionTitle } from "../components/ui";
import { useApi, useAuth } from "../lib/auth";
import { ME_QUERY_KEY, applyProfileUpdate, useDisplayName, useMe } from "../lib/me";
import { putToS3, squareJpeg } from "../lib/upload";

/** Diyetisyen profili: fotoğraf (danışan ekranında görünür), görünen ad, unvan, klinik adı ve PDF logosu. */
export function SettingsPage() {
  const api = useApi();
  const qc = useQueryClient();
  const { updateSessionUser } = useAuth();
  const me = useMe();
  const displayName = useDisplayName();
  const fileRef = useRef<HTMLInputElement>(null);
  const profile = (me.data?.profile ?? {}) as Record<string, unknown>;
  const [form, setForm] = useState({ name: "", title: "", clinicName: "" });

  useEffect(() => {
    if (!me.data) return;
    const p = me.data.profile as Record<string, unknown> | null;
    setForm({
      name: String(p?.name ?? ""),
      title: String(p?.title ?? ""),
      clinicName: String(p?.clinicName ?? ""),
    });
  }, [me.data]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const blob = await squareJpeg(file);
      const ticket = await api.avatarUploadUrl({ mimeType: "image/jpeg", sizeBytes: blob.size });
      await putToS3(ticket, blob);
      return api.setAvatar(ticket.key);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ME_QUERY_KEY }),
  });
  const removePhoto = useMutation({
    mutationFn: () => api.setAvatar(null),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ME_QUERY_KEY }),
  });
  const save = useMutation({
    mutationFn: () =>
      api.updateMyProfile({
        name: form.name.trim() || undefined,
        title: form.title.trim(),
        clinicName: form.clinicName.trim(),
      }),
    onSuccess: (updated) => {
      // Üst bar ve karşılama başlığı aynı önbelleği okur: yanıtı hemen işle, ardından sunucudan tazele.
      qc.setQueryData<MeResponse>(ME_QUERY_KEY, (prev) => applyProfileUpdate(prev, updated));
      if (updated.name) updateSessionUser({ name: updated.name });
      void qc.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });

  const name = form.name || displayName;

  return (
    <>
      <PageHeader eyebrow="Ayarlar" title="Profilim" />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="flex flex-col items-center gap-4 p-6 text-center">
          <Avatar name={name || "?"} size="xl" src={me.data?.avatarUrl} />
          <div>
            <p className="font-serif text-xl">{name}</p>
            <p className="text-sm text-text-secondary">{String(profile.title ?? "") || "Unvan eklenmedi"}</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload.mutate(f);
              e.target.value = "";
            }}
          />
          <div className="flex gap-2">
            <Button variant="secondary" loading={upload.isPending} onClick={() => fileRef.current?.click()}>
              <Camera className="h-4 w-4" /> {me.data?.avatarUrl ? "Fotoğrafı Değiştir" : "Fotoğraf Yükle"}
            </Button>
            {me.data?.avatarUrl && (
              <Button variant="ghost" loading={removePhoto.isPending} onClick={() => removePhoto.mutate()}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          <p className="text-xs text-text-secondary">
            Fotoğrafınız ve unvanınız danışanlarınızın mobil ana ekranında görünür.
          </p>
          <ErrorNote error={upload.error ?? removePhoto.error} />
        </Card>

        <Card className="space-y-4 p-6">
          <SectionTitle>Profil Bilgileri</SectionTitle>
          <Field label="Görünen ad">
            <input
              className="input"
              value={form.name}
              maxLength={120}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Unvan" hint="Örn. Uzm. Dyt., Klinik Diyetisyen">
            <input
              className="input"
              value={form.title}
              maxLength={80}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <Field label="Klinik adı">
            <input
              className="input"
              value={form.clinicName}
              maxLength={120}
              onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
            />
          </Field>
          <ErrorNote error={save.error} />
          {save.isSuccess && <p className="text-sm text-status-success">Profil güncellendi.</p>}
          <div className="flex justify-end">
            <Button loading={save.isPending} onClick={() => save.mutate()}>
              Kaydet
            </Button>
          </div>
        </Card>
      </div>

      <ClinicLogoSettings />

      <Card className="mt-6 space-y-3 p-6">
        <SectionTitle>Yasal Metinler (KVKK)</SectionTitle>
        <p className="text-sm text-text-secondary">
          Danışanlarınızın onayladığı Aydınlatma Metni ve Özel Nitelikli Sağlık Verisi Açık Rıza Metni'nin
          güncel tam hali. Danışan fotoğrafları için ayrıca KVKK & Danışan Mahremiyeti Taahhütnamesi istenir.
        </p>
        <LegalLinks className="text-sm text-text-primary" />
      </Card>
    </>
  );
}

import type { DietitianSummary } from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TableRowsSkeleton } from "../../components/Skeleton";
import { Avatar, Button, Card, ErrorNote, Field, PageHeader } from "../../components/ui";
import { useApi } from "../../lib/auth";
import { fmtInt } from "../../lib/format";

const EMPTY = { name: "", email: "", clinicName: "", title: "", clientQuota: "" };

function QuotaEditor({ d }: { d: DietitianSummary }) {
  const api = useApi();
  const qc = useQueryClient();
  const [value, setValue] = useState(d.clientQuota?.toString() ?? "");
  const save = useMutation({
    mutationFn: () =>
      api.adminUpdateDietitian(d.tenantId, { clientQuota: value.trim() === "" ? null : Number(value) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "dietitians"] }),
  });
  const dirty = value !== (d.clientQuota?.toString() ?? "");
  return (
    <div className="flex items-center gap-2">
      <input
        className="input w-24 py-1.5"
        type="number"
        min={1}
        placeholder="Sınırsız"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Danışan kotası"
      />
      {dirty && (
        <Button
          variant="secondary"
          className="px-3 py-1.5"
          loading={save.isPending}
          onClick={() => save.mutate()}
        >
          Kaydet
        </Button>
      )}
      {save.error ? (
        <span className="text-xs text-status-danger">{(save.error as Error).message}</span>
      ) : null}
    </div>
  );
}

/** Diyetisyen / klinik yönetimi: hesap oluşturma (Cognito + profil), aktif/pasif ve danışan kotası. */
export function AdminDietitiansPage() {
  const api = useApi();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const list = useQuery({ queryKey: ["admin", "dietitians"], queryFn: () => api.adminDietitians() });
  const create = useMutation({
    mutationFn: () =>
      api.adminCreateDietitian({
        name: form.name.trim(),
        email: form.email.trim(),
        clinicName: form.clinicName.trim(),
        ...(form.title.trim() ? { title: form.title.trim() } : {}),
        ...(form.clientQuota.trim() ? { clientQuota: Number(form.clientQuota) } : {}),
      }),
    onSuccess: () => {
      setForm(EMPTY);
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const toggle = useMutation({
    mutationFn: (d: DietitianSummary) =>
      api.adminUpdateDietitian(d.tenantId, { status: d.status === "DISABLED" ? "ACTIVE" : "DISABLED" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate();
  };
  const items = list.data?.items ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Diyetisyen / Klinik Yönetimi"
        title="Diyetisyenler"
        action={
          <Button onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Yeni Diyetisyen
          </Button>
        }
      />
      {open && (
        <Card className="mb-6 p-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Ad soyad *">
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="E-posta *" hint="Geçici şifre bu adrese e-postayla gönderilir.">
                <input
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
              <Field label="Klinik adı *">
                <input
                  className="input"
                  required
                  value={form.clinicName}
                  onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                />
              </Field>
              <Field label="Unvan">
                <input
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </Field>
              <Field label="Danışan kotası" hint="Boş bırakılırsa sınırsız.">
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={form.clientQuota}
                  onChange={(e) => setForm({ ...form, clientQuota: e.target.value })}
                />
              </Field>
            </div>
            <ErrorNote error={create.error} />
            <div className="flex justify-end">
              <Button type="submit" loading={create.isPending}>
                Hesabı Oluştur ve Davet Gönder
              </Button>
            </div>
          </form>
        </Card>
      )}
      <ErrorNote error={list.error ?? toggle.error} />
      <Card className="overflow-x-auto p-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-text-secondary">
              <th className="px-4 py-3 font-medium">Diyetisyen</th>
              <th className="py-3 font-medium">Klinik</th>
              <th className="py-3 font-medium">Danışan</th>
              <th className="py-3 font-medium">Kota</th>
              <th className="py-3 font-medium">Durum</th>
              <th />
            </tr>
          </thead>
          {list.isLoading ? (
            <tbody>
              <TableRowsSkeleton rows={3} cols={6} />
            </tbody>
          ) : (
            <tbody>
              {items.map((d) => (
                <tr key={d.tenantId} className="border-t border-hairline">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={d.name || "?"} size="sm" />
                      <div>
                        <p className="font-medium text-text-primary">
                          {d.name}{" "}
                          {d.title ? <span className="text-xs text-text-secondary">· {d.title}</span> : null}
                        </p>
                        <p className="text-xs text-text-secondary">{d.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 text-text-secondary">{d.clinicName ?? "—"}</td>
                  <td className="num py-3.5 text-text-primary">
                    {fmtInt(d.clientsCount)}
                    {d.clientQuota ? (
                      <span className="text-text-secondary"> / {fmtInt(d.clientQuota)}</span>
                    ) : null}
                  </td>
                  <td className="py-3.5">
                    <QuotaEditor key={`${d.tenantId}-${d.clientQuota}`} d={d} />
                  </td>
                  <td className="py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        d.status === "DISABLED"
                          ? "bg-status-danger/15 text-status-danger"
                          : "bg-status-success/15 text-status-success"
                      }`}
                    >
                      {d.status === "DISABLED" ? "Pasif" : "Aktif"}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 text-right">
                    <Button
                      variant="ghost"
                      loading={toggle.isPending && toggle.variables?.tenantId === d.tenantId}
                      onClick={() => {
                        const msg =
                          d.status === "DISABLED"
                            ? `${d.name} yeniden aktif edilsin mi?`
                            : `${d.name} pasife alınsın mı? Diyetisyen panele giriş yapamaz.`;
                        if (confirm(msg)) toggle.mutate(d);
                      }}
                    >
                      {d.status === "DISABLED" ? "Aktif Et" : "Pasife Al"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </Card>
    </>
  );
}

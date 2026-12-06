import { CreateClientInputSchema, type DailyTargets } from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { DEFAULT_TARGETS, TargetsFields } from "../components/TargetsFields";
import { Button, Card, ErrorNote, Field, PageHeader, SectionTitle } from "../components/ui";
import { useApi } from "../lib/auth";

export function NewClientPage() {
  const api = useApi();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    birthDate: "",
    gender: "",
    heightCm: "",
  });
  const [targets, setTargets] = useState<DailyTargets>(DEFAULT_TARGETS);
  const [validationError, setValidationError] = useState<Error | null>(null);

  const mutation = useMutation({
    mutationFn: api.createClient,
    onSuccess: (client) => {
      void qc.invalidateQueries({ queryKey: ["clients"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      navigate(`/clients/${client.clientId}`);
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setValidationError(null);
    const parsed = CreateClientInputSchema.safeParse({
      fullName: form.fullName,
      email: form.email,
      ...(form.phone ? { phone: form.phone } : {}),
      ...(form.birthDate ? { birthDate: form.birthDate } : {}),
      ...(form.gender ? { gender: form.gender } : {}),
      ...(form.heightCm ? { heightCm: Number(form.heightCm) } : {}),
      targets,
    });
    if (!parsed.success) {
      setValidationError(
        new Error(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ")),
      );
      return;
    }
    mutation.mutate(parsed.data);
  }

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <form onSubmit={submit}>
      <PageHeader
        eyebrow="Danışanlar"
        title="Yeni Danışan"
        action={
          <Button type="submit" loading={mutation.isPending}>
            Danışanı Oluştur ve Davet Gönder
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <SectionTitle>Kişisel Bilgiler</SectionTitle>
          <Field label="Ad Soyad">
            <input className="input" required value={form.fullName} onChange={set("fullName")} />
          </Field>
          <Field label="E-posta" hint="Danışana geçici şifreyle mobil uygulama daveti bu adrese gönderilir.">
            <input className="input" type="email" required value={form.email} onChange={set("email")} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Telefon">
              <input className="input" value={form.phone} onChange={set("phone")} />
            </Field>
            <Field label="Doğum Tarihi">
              <input className="input" type="date" value={form.birthDate} onChange={set("birthDate")} />
            </Field>
            <Field label="Cinsiyet">
              <select className="input" value={form.gender} onChange={set("gender")}>
                <option value="">Belirtilmedi</option>
                <option value="FEMALE">Kadın</option>
                <option value="MALE">Erkek</option>
                <option value="OTHER">Diğer</option>
              </select>
            </Field>
            <Field label="Boy (cm)">
              <input
                className="input num"
                type="number"
                min={0}
                value={form.heightCm}
                onChange={set("heightCm")}
              />
            </Field>
          </div>
        </Card>
        <Card className="space-y-4 p-6">
          <SectionTitle>Günlük Hedefler</SectionTitle>
          <TargetsFields value={targets} onChange={setTargets} withSteps />
        </Card>
      </div>
      <div className="mt-6 space-y-3">
        <ErrorNote error={validationError ?? mutation.error} />
      </div>
    </form>
  );
}

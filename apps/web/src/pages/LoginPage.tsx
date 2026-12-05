import { useState, type FormEvent } from "react";
import { Button, ErrorNote, Field } from "../components/ui";
import { useAuth } from "../lib/auth";

export function LoginPage() {
  const { signIn, completeNewPassword } = useAuth();
  const [step, setStep] = useState<"credentials" | "newPassword">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const outcome =
        step === "credentials" ? await signIn(email, password) : await completeNewPassword(newPassword);
      if (outcome.kind === "newPasswordRequired") setStep("newPassword");
      if (outcome.kind === "notDietitian") {
        setError(
          new Error(
            "Bu panel yalnızca diyetisyenler içindir. Danışanlar NutFeat mobil uygulamasını kullanır.",
          ),
        );
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-bg-surface via-bg-elevated to-[#efe3cf] p-14 lg:flex">
        <div className="pointer-events-none absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-accent-gold/15 blur-3xl" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-accent-gold-dark">
          Diyetisyen Yönetim Paneli
        </p>
        <div className="relative">
          <p className="font-serif text-7xl leading-none">
            <span className="text-accent-gold">Nut</span>
            <span className="text-accent-gold-dark">Feat</span>
          </p>
          <p className="mt-4 text-sm uppercase tracking-[0.3em] text-text-secondary">
            Beslenme, Dönüşüm & Başarı
          </p>
          <p className="mt-10 max-w-md font-serif text-2xl leading-snug text-text-primary">
            Danışan takibinde zarif ve bütüncül yeni nesil deneyim.
          </p>
        </div>
        <p className="text-xs text-text-secondary">%100 reklamsız · KVKK uyumlu sağlık verisi saklama</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="card w-full max-w-md space-y-5 px-8 py-10">
          <div>
            <h1 className="font-serif text-3xl text-text-primary">
              {step === "credentials" ? "Hoş geldiniz" : "Yeni şifre belirleyin"}
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              {step === "credentials"
                ? "Panelinize erişmek için giriş yapın."
                : "İlk girişiniz için geçici şifrenizi kalıcı bir şifreyle değiştirin."}
            </p>
          </div>

          {step === "credentials" ? (
            <>
              <Field label="E-posta">
                <input
                  className="input"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Şifre">
                <input
                  className="input"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </>
          ) : (
            <Field label="Yeni şifre" hint="En az 8 karakter; büyük harf, küçük harf ve rakam içermeli.">
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </Field>
          )}

          <ErrorNote error={error} />
          <Button type="submit" loading={loading} className="w-full py-3">
            {step === "credentials" ? "Giriş Yap" : "Şifreyi Kaydet ve Devam Et"}
          </Button>
        </form>
      </section>
    </div>
  );
}

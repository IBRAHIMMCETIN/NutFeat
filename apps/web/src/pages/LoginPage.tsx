import { useState, type FormEvent, type MouseEvent } from "react";
import { Button, ErrorNote, Field } from "../components/ui";
import { LegalLinks } from "../components/LegalDocuments";
import { useAuth } from "../lib/auth";

/** İmleç kartın üzerindeyken kenarlıkta konumunu izleyen ince şampanya-altın parıltı. */
function trackGlow(e: MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  el.style.setProperty("--glow", "1");
}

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
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.1fr_1fr]">
      <section className="mesh-breathe relative hidden flex-col justify-between overflow-hidden p-14 lg:flex">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-champagne-gold">
          Diyetisyen Yönetim Paneli
        </p>
        <div className="relative">
          <h2 className="sr-only">NutFeat — Beslenme, Dönüşüm & Başarı</h2>
          <img
            src="/brand/logo-full.png"
            alt=""
            width={296}
            height={288}
            className="h-72 w-auto select-none"
            draggable={false}
          />
          <div className="mt-8 h-px w-16 bg-champagne-gold/60" />
          <p className="mt-8 max-w-md font-serif text-2xl leading-snug text-text-primary">
            Danışan takibinde zarif ve bütüncül yeni nesil deneyim.
          </p>
        </div>
        <div className="space-y-1.5 text-xs text-text-secondary">
          <p>%100 reklamsız · KVKK uyumlu sağlık verisi saklama</p>
          <LegalLinks />
        </div>
      </section>

      <section className="relative flex items-center justify-center overflow-hidden px-6 py-12">
        <div className="mesh-breathe pointer-events-none absolute inset-0 opacity-40 lg:hidden" />
        <form
          onSubmit={submit}
          onMouseMove={trackGlow}
          onMouseLeave={(e) => e.currentTarget.style.setProperty("--glow", "0")}
          className="glow-card relative w-full max-w-md space-y-5 rounded-3xl border border-hairline bg-offwhite/60 px-8 py-10 [-webkit-backdrop-filter:blur(16px)] [backdrop-filter:blur(16px)]"
        >
          <div>
            <img
              src="/brand/logo-full.png"
              alt="NutFeat — Beslenme, Dönüşüm & Başarı"
              width={164}
              height={160}
              className="mx-auto mb-6 h-40 w-auto select-none lg:hidden"
              draggable={false}
            />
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
          <LegalLinks className="block text-center text-xs text-text-secondary lg:hidden" />
        </form>
      </section>
    </div>
  );
}

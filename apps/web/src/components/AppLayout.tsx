import { Bell, CalendarDays, ClipboardCheck, FlaskConical, Home, LogOut, Users } from "lucide-react";
import { Suspense } from "react";
import { NavLink, Outlet } from "react-router";
import { config } from "../lib/config";
import { useAuth } from "../lib/auth";
import { Avatar } from "./ui";

const NAV = [
  { to: "/", label: "Genel Bakış", icon: Home, end: true },
  { to: "/clients", label: "Danışanlar", icon: Users },
  { to: "/reviews", label: "Öğün İncelemeleri", icon: ClipboardCheck },
  { to: "/diet-plans", label: "Diyet Planları", icon: CalendarDays },
  { to: "/labs", label: "Tahliller", icon: FlaskConical },
];

/** Sol sabit yan menü + üst bar (tasarım referansı: Diyetisyen Yönetim Paneli). */
export function AppLayout() {
  const { state, signOut } = useAuth();
  const user = state.status === "signedIn" ? state.user : null;

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-border-soft bg-gradient-to-b from-bg-surface to-bg-elevated/70">
        <div className="px-7 pb-8 pt-9">
          <p className="font-serif text-[26px] leading-tight text-text-primary">
            Diyetisyen
            <br />
            Yönetim Paneli
          </p>
          <div className="mt-4 h-px w-12 bg-accent-gold" />
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Ana menü">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
                  isActive
                    ? "bg-bg-elevated font-medium text-text-primary shadow-soft ring-1 ring-border-soft"
                    : "text-text-secondary hover:bg-bg-elevated/60 hover:text-text-primary"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] ${isActive ? "text-accent-gold-dark" : "text-accent-gold"}`}
                    strokeWidth={1.6}
                    aria-hidden
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border-soft px-7 py-6">
          <p className="font-serif text-lg text-accent-gold-dark">NutFeat</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Beslenme, Dönüşüm & Başarı
          </p>
        </div>
      </aside>

      <div className="pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-end gap-3 border-b border-border-soft/60 bg-bg-canvas/80 px-10 backdrop-blur">
          {config.useMock && (
            <span className="mr-auto rounded-full bg-bg-elevated px-3 py-1 text-xs text-accent-gold-dark ring-1 ring-border-soft">
              Demo modu — örnek veriler
            </span>
          )}
          <button
            type="button"
            className="rounded-full p-2 text-text-secondary transition hover:bg-bg-elevated hover:text-accent-gold-dark"
            aria-label="Bildirimler"
          >
            <Bell className="h-5 w-5" strokeWidth={1.6} />
          </button>
          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right leading-tight">
                <p className="text-sm font-medium text-text-primary">{user.name}</p>
                <p className="text-xs text-text-secondary">{user.email}</p>
              </div>
              <Avatar name={user.name} size="sm" />
              {!config.useMock && (
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-full p-2 text-text-secondary transition hover:bg-bg-elevated hover:text-status-danger"
                  aria-label="Çıkış yap"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.6} />
                </button>
              )}
            </div>
          )}
        </header>
        <main className="mx-auto max-w-7xl px-10 py-10">
          <Suspense fallback={<p className="text-sm text-text-secondary">Yükleniyor…</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

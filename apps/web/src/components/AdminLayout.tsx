import { Apple, LayoutDashboard, LogOut, Stethoscope } from "lucide-react";
import { Suspense } from "react";
import { NavLink, Outlet } from "react-router";
import { useAuth } from "../lib/auth";
import { PageSkeleton } from "./Skeleton";
import { Avatar } from "./ui";

const NAV = [
  { to: "/admin", label: "Sistem Özeti", icon: LayoutDashboard, end: true },
  { to: "/admin/dietitians", label: "Diyetisyenler", icon: Stethoscope },
  { to: "/admin/foods", label: "Besin Kataloğu", icon: Apple },
];

/** Super Admin paneli düzeni: yalnızca PLATFORM_ADMIN (Cognito SUPER_ADMIN grubu) görür. */
export function AdminLayout() {
  const { state, signOut } = useAuth();
  const user = state.status === "signedIn" ? state.user : null;
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-hairline bg-gradient-to-b from-offwhite to-champagne/70">
        <div className="px-6 pb-7 pt-7">
          <img
            src="/brand/logo-horizontal.png"
            alt="NutFeat"
            width={155}
            height={56}
            className="mb-5 h-14 w-auto select-none"
            draggable={false}
          />
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-gold-dark">
            Super Admin
          </p>
          <p className="font-serif text-[26px] leading-tight text-text-primary">
            Platform
            <br />
            Yönetimi
          </p>
          <div className="mt-4 h-px w-12 bg-accent-gold" />
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Yönetim menüsü">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
                  isActive
                    ? "bg-champagne font-medium text-text-primary ring-1 ring-hairline"
                    : "text-text-secondary hover:bg-bg-elevated/60 hover:text-text-primary"
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] text-accent-gold-dark" strokeWidth={1.6} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-hairline px-7 py-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Beslenme, Dönüşüm & Başarı
          </p>
        </div>
      </aside>
      <div className="pl-64">
        <header className="glass sticky top-0 z-10 flex h-16 items-center justify-end gap-3 border-b px-10">
          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right leading-tight">
                <p className="text-sm font-medium text-text-primary">{user.name}</p>
                <p className="text-xs text-text-secondary">Platform yöneticisi</p>
              </div>
              <Avatar name={user.name} size="sm" />
              <button
                type="button"
                onClick={signOut}
                className="rounded-full p-2 text-text-secondary transition hover:bg-bg-elevated hover:text-status-danger"
                aria-label="Çıkış yap"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
          )}
        </header>
        <main className="mx-auto max-w-7xl px-10 py-10">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

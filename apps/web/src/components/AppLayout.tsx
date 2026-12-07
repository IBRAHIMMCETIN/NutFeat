import {
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  FlaskConical,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { config } from "../lib/config";
import { useAuth } from "../lib/auth";
import { useDisplayName, useMe } from "../lib/me";
import { NotificationsMenu } from "./NotificationsMenu";
import { PageSkeleton } from "./Skeleton";
import { Avatar } from "./ui";

export const NAV = [
  { to: "/", label: "Genel Bakış", short: "Özet", icon: Home, end: true },
  { to: "/clients", label: "Danışanlar", short: "Danışanlar", icon: Users },
  { to: "/reviews", label: "Öğün İncelemeleri", short: "İncelemeler", icon: ClipboardCheck },
  { to: "/diet-plans", label: "Diyet Planları", short: "Planlar", icon: CalendarDays },
  { to: "/appointments", label: "Randevular", short: "Randevular", icon: CalendarClock },
  { to: "/messages", label: "Mesajlar", short: "Mesajlar", icon: MessageCircle },
  { to: "/labs", label: "Tahliller", short: "Tahliller", icon: FlaskConical },
  { to: "/settings", label: "Profilim", short: "Profil", icon: UserRound },
];

/** Mobil alt navigasyon çubuğundaki sabit sekmeler; kalanlar "Menü" çekmecesindedir. */
export const BOTTOM_NAV_PATHS = ["/", "/clients", "/appointments", "/messages"] as const;

function UnreadBadge({ count, className = "" }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`min-w-5 rounded-full bg-status-danger px-1.5 text-center text-[11px] font-semibold leading-5 text-white ${className}`}
      aria-label={`${count} okunmamış mesaj`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function NavList({ unread, onNavigate }: { unread: number; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-1 px-3" aria-label="Ana menü">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group flex min-h-11 items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
              isActive
                ? "bg-champagne font-medium text-text-primary ring-1 ring-hairline"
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
              {to === "/messages" && <UnreadBadge count={unread} className="ml-auto" />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/**
 * Panel düzeni: masaüstünde (lg+) sol sabit yan menü + üst bar; telefonda (375–430 px) üstte sade
 * başlık, altta güvenli alan uyumlu sekme çubuğu ve tüm menüyü taşıyan çekmece (drawer).
 */
export function AppLayout() {
  const { state, signOut, api } = useAuth();
  const user = state.status === "signedIn" ? state.user : null;
  const me = useMe();
  const displayName = useDisplayName();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Okunmamış danışan mesajları: menü rozeti (30 sn'de bir yenilenir).
  const threads = useQuery({
    queryKey: ["message-threads"],
    queryFn: () => api.messageThreads(),
    refetchInterval: 30_000,
  });
  const unreadMessages = threads.data?.totalUnread ?? 0;

  // Sayfa değişince çekmece kapanır; açıkken arka plan kaydırılmaz, Esc kapatır.
  useEffect(() => setDrawerOpen(false), [location.pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const bottom = NAV.filter((n) => (BOTTOM_NAV_PATHS as readonly string[]).includes(n.to));
  const menuActive = !bottom.some((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to),
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-hairline bg-gradient-to-b from-offwhite to-champagne/70 lg:flex">
        <div className="px-6 pb-7 pt-7">
          <Link to="/" aria-label="NutFeat — Genel bakış" className="block w-fit">
            <img
              src="/brand/logo-horizontal.png"
              alt="NutFeat"
              width={155}
              height={56}
              className="h-14 w-auto select-none"
              draggable={false}
            />
          </Link>
          <p className="mt-5 font-serif text-[22px] leading-tight text-text-primary">
            Diyetisyen Yönetim Paneli
          </p>
          <div className="mt-4 h-px w-12 bg-accent-gold" />
        </div>
        <NavList unread={unreadMessages} />
        <div className="border-t border-hairline px-7 py-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Beslenme, Dönüşüm & Başarı
          </p>
        </div>
      </aside>

      {/* Mobil çekmece menü */}
      <div
        className={`fixed inset-0 z-40 lg:hidden ${drawerOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-text-primary/30 transition-opacity ${drawerOpen ? "opacity-100" : "opacity-0"}`}
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
          className={`absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col border-r border-hairline bg-gradient-to-b from-offwhite to-champagne pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-xl transition-transform duration-300 ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-5 py-4">
            <img src="/brand/logo-horizontal.png" alt="NutFeat" className="h-11 w-auto" draggable={false} />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-bg-elevated"
              aria-label="Menüyü kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {user && (
            <div className="mx-5 mb-4 flex items-center gap-3 rounded-2xl border border-hairline bg-offwhite p-3">
              <Avatar name={displayName} size="sm" src={me.data?.avatarUrl} />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium text-text-primary">{displayName}</p>
                <p className="truncate text-xs text-text-secondary">{user.email}</p>
              </div>
            </div>
          )}
          <div className="flex-1 overflow-y-auto">
            <NavList unread={unreadMessages} onNavigate={() => setDrawerOpen(false)} />
          </div>
          {!config.useMock && (
            <button
              type="button"
              onClick={signOut}
              className="mx-3 mb-4 flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm text-status-danger hover:bg-status-danger/10"
            >
              <LogOut className="h-[18px] w-[18px]" strokeWidth={1.6} /> Çıkış yap
            </button>
          )}
        </aside>
      </div>

      <div className="min-w-0 lg:pl-64">
        <header className="glass sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b px-3 pt-[env(safe-area-inset-top)] sm:px-6 lg:h-16 lg:justify-end lg:gap-3 lg:px-10">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-text-primary hover:bg-bg-elevated lg:hidden"
            aria-label="Menüyü aç"
            aria-expanded={drawerOpen}
          >
            <Menu className="h-5 w-5" strokeWidth={1.6} />
          </button>
          <Link to="/" aria-label="NutFeat — Genel bakış" className="mr-auto lg:hidden">
            <img src="/brand/logo-horizontal.png" alt="NutFeat" className="h-9 w-auto" draggable={false} />
          </Link>
          {config.useMock && (
            <span className="mr-auto hidden rounded-full border border-hairline bg-champagne px-3 py-1 text-xs text-champagne-gold sm:inline lg:mr-auto">
              Demo modu — örnek veriler
            </span>
          )}
          <NotificationsMenu />
          {user && (
            <div className="flex min-w-0 items-center gap-3">
              <div className="hidden min-w-0 max-w-[16rem] text-right leading-tight md:block">
                <p className="truncate text-sm font-medium text-text-primary">{displayName}</p>
                <p className="truncate text-xs text-text-secondary">{user.email}</p>
              </div>
              <Link
                to="/settings"
                aria-label="Profilim"
                className="flex h-11 w-11 items-center justify-center rounded-full transition hover:opacity-80"
              >
                <Avatar name={displayName} size="sm" src={me.data?.avatarUrl} />
              </Link>
              {!config.useMock && (
                <button
                  type="button"
                  onClick={signOut}
                  className="hidden h-11 w-11 items-center justify-center rounded-full text-text-secondary transition hover:bg-bg-elevated hover:text-status-danger lg:flex"
                  aria-label="Çıkış yap"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.6} />
                </button>
              )}
            </div>
          )}
        </header>
        <main className="mx-auto max-w-7xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-10 lg:py-10">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Mobil alt sekme çubuğu */}
      <nav
        aria-label="Hızlı menü"
        className="glass fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {bottom.map(({ to, short, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${
                    isActive ? "font-medium text-accent-gold-dark" : "text-text-secondary"
                  }`
                }
              >
                <span className="relative">
                  <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                  {to === "/messages" && (
                    <UnreadBadge count={unreadMessages} className="absolute -right-3 -top-2" />
                  )}
                </span>
                {short}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] ${
                menuActive ? "font-medium text-accent-gold-dark" : "text-text-secondary"
              }`}
              aria-label="Tüm menü"
            >
              <Menu className="h-5 w-5" strokeWidth={1.6} aria-hidden />
              Menü
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

import {
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  FlaskConical,
  Home,
  LogOut,
  MessageCircle,
  UserRound,
  Users,
} from "lucide-react";
import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, NavLink, Outlet } from "react-router";
import { config } from "../lib/config";
import { useAuth } from "../lib/auth";
import { useDisplayName, useMe } from "../lib/me";
import { NotificationsMenu } from "./NotificationsMenu";
import { PageSkeleton } from "./Skeleton";
import { Avatar } from "./ui";

const NAV = [
  { to: "/", label: "Genel Bakış", icon: Home, end: true },
  { to: "/clients", label: "Danışanlar", icon: Users },
  { to: "/reviews", label: "Öğün İncelemeleri", icon: ClipboardCheck },
  { to: "/diet-plans", label: "Diyet Planları", icon: CalendarDays },
  { to: "/appointments", label: "Randevular", icon: CalendarClock },
  { to: "/messages", label: "Mesajlar", icon: MessageCircle },
  { to: "/labs", label: "Tahliller", icon: FlaskConical },
  { to: "/settings", label: "Profilim", icon: UserRound },
];

/** Sol sabit yan menü + üst bar (tasarım referansı: Diyetisyen Yönetim Paneli). */
export function AppLayout() {
  const { state, signOut, api } = useAuth();
  const user = state.status === "signedIn" ? state.user : null;
  const me = useMe();
  const displayName = useDisplayName();
  // Okunmamış danışan mesajları: menü rozeti (30 sn'de bir yenilenir).
  const threads = useQuery({
    queryKey: ["message-threads"],
    queryFn: () => api.messageThreads(),
    refetchInterval: 30_000,
  });
  const unreadMessages = threads.data?.totalUnread ?? 0;

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-hairline bg-gradient-to-b from-offwhite to-champagne/70">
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
        <nav className="flex-1 space-y-1 px-3" aria-label="Ana menü">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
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
                  {to === "/messages" && unreadMessages > 0 && (
                    <span
                      className="ml-auto min-w-5 rounded-full bg-status-danger px-1.5 text-center text-[11px] font-semibold leading-5 text-white"
                      aria-label={`${unreadMessages} okunmamış mesaj`}
                    >
                      {unreadMessages > 99 ? "99+" : unreadMessages}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-hairline px-7 py-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Beslenme, Dönüşüm & Başarı
          </p>
        </div>
      </aside>

      <div className="min-w-0 pl-64">
        <header className="glass sticky top-0 z-10 flex h-16 items-center justify-end gap-3 border-b px-10">
          {config.useMock && (
            <span className="mr-auto rounded-full border border-hairline bg-champagne px-3 py-1 text-xs text-champagne-gold">
              Demo modu — örnek veriler
            </span>
          )}
          <NotificationsMenu />
          {user && (
            <div className="flex min-w-0 items-center gap-3">
              <div className="min-w-0 max-w-[16rem] text-right leading-tight">
                <p className="truncate text-sm font-medium text-text-primary">{displayName}</p>
                <p className="truncate text-xs text-text-secondary">{user.email}</p>
              </div>
              <Link to="/settings" aria-label="Profilim" className="rounded-full transition hover:opacity-80">
                <Avatar name={displayName} size="sm" src={me.data?.avatarUrl} />
              </Link>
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
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  ChartNoAxesCombined,
  CircleUserRound,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  Search,
  Store,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { supabase } from "@/integrations/supabase/client";
import { clearApiAuthSession, getApiAuthSession } from "@/lib/api-auth";

export function PortalFrame({
  title,
  subtitle,
  children,
  role = "Customer",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  role?: "Customer" | "Vendor" | "Admin";
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [identity, setIdentity] = useState<{ name: string; email: string }>({ name: role, email: "" });
  const [notifications, setNotifications] = useState<
    { id: string; title: string; body: string | null; link: string | null; is_read: boolean }[]
  >([]);
  const nav =
    role === "Vendor"
      ? ([
          ["Dashboard", "/vendor", LayoutDashboard],
          ["Products", "/vendor/products", Package],
          ["Orders", "/vendor/orders", ClipboardList],
          ["Returns", "/vendor/returns", RotateCcw],
        ] as const)
      : role === "Admin"
        ? ([
            ["Dashboard", "/admin", LayoutDashboard],
            ["Vendors", "/admin/vendors", Store],
            ["Products", "/admin/products", Package],
            ["Orders", "/admin/orders", ClipboardList],
          ] as const)
        : ([
            ["My account", "/account", CircleUserRound],
            ["Orders", "/account/orders", Store],
          ] as const);
  const searchResults = search.trim()
    ? nav.filter(([label]) => label.toLowerCase().includes(search.trim().toLowerCase()))
    : [];

  useEffect(() => {
    const session = getApiAuthSession();
    if (session) {
      setIdentity({
        name: session.user.full_name || role,
        email: session.user.email,
      });
      return;
    }
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setIdentity({
        name: data.user.user_metadata?.["full_name"] || role,
          email: data.user.email || "",
        });
      }
    });
  }, [role]);

  async function signOut() {
    if (getApiAuthSession()) {
      try {
        await apiRequest("/api/v1/auth/logout", { method: "POST" });
      } catch {
        // Clear the local session even if the backend token has already expired.
      }
      clearApiAuthSession();
    } else {
      await supabase.auth.signOut();
    }
    window.location.assign(role === "Admin" ? "/admin/login" : role === "Vendor" ? "/vendor/login" : "/auth");
  }

  const sidebar = (
    <>
      <div className="border-b border-white/10 px-5 pb-7 pt-6">
        <Link to="/" aria-label="Saraworld storefront" className="flex items-center gap-3">
          <img src="/saraworld-mark.png" alt="" className="size-10 shrink-0 object-contain" />
          <span className="min-w-0">
            <span className="block truncate text-xl font-bold tracking-[.19em] text-white">SARAWORLD</span>
            <span className="mt-1 block text-xs text-white/65">{role} Panel</span>
          </span>
        </Link>
      </div>
      <nav aria-label={`${role} navigation`} className="mt-7 space-y-1.5">
        {nav.map(([label, href, Icon]) => (
          <Link
            key={href}
            to={href}
            activeOptions={{ exact: true }}
            activeProps={{ className: "bg-[#b18a4d] text-white shadow-sm" }}
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <Icon className="size-5 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/10 pt-5">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/70 hover:bg-white/10 hover:text-white">
          <ArrowLeft className="size-4" /> Storefront
        </Link>
      </div>
    </>
  );

  return (
    <div className="portal-theme min-h-screen bg-[#faf9f6] text-[#071b3b] md:pl-[264px]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-[#082b5d] px-4 pb-5 text-white md:flex">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 border-b border-[#e9e6df] bg-white">
        <div className="flex min-h-[82px] items-center gap-4 px-4 sm:px-7 lg:px-10">
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex size-10 items-center justify-center rounded-xl border border-[#dedbd3] text-[#071b3b] md:hidden"
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <div className="relative hidden w-full max-w-[620px] sm:block">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#78818a]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${role.toLowerCase()} sections...`}
              aria-label={`Search ${role.toLowerCase()} sections`}
              className="h-12 w-full rounded-xl border border-[#dedbd3] bg-white pl-12 pr-4 text-sm outline-none transition placeholder:text-[#92979c] focus:border-[#b18a4d] focus:ring-2 focus:ring-[#b18a4d]/15"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-[#e9e6df] bg-white p-2 shadow-xl">
                {searchResults.map(([label, href, Icon]) => (
                  <Link
                    key={href}
                    to={href}
                    onClick={() => setSearch("")}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-[#f4f0e8]"
                  >
                    <Icon className="size-4 text-[#9b7441]" /> {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="hidden min-w-0 items-center gap-3 sm:flex">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#f0e6d6] font-semibold text-[#75502c]">
                {(identity.name.trim().charAt(0) || role.charAt(0)).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block max-w-44 truncate text-sm font-semibold text-[#071b3b]">{identity.name}</span>
                <span className="block max-w-44 truncate text-xs text-[#7a7c7e]">{identity.email || `${role} account`}</span>
              </span>
            </div>
            {role === "Customer" && <div className="relative">
              <button
                aria-label="Notifications"
                className="relative rounded-full p-2 text-slate-600 hover:bg-slate-50"
                onClick={async () => {
                  const opening = !notificationsOpen;
                  setNotificationsOpen(opening);
                  if (opening) {
                    const {
                      data: { user },
                    } = await supabase.auth.getUser();
                    if (!user) return;
                    const { data } = await supabase
                      .from("notifications")
                      .select("id,title,body,link,is_read")
                      .eq("user_id", user.id)
                      .order("created_at", { ascending: false })
                      .limit(8);
                    setNotifications(data || []);
                  }
                }}
              >
                <Bell className="size-4" />
                {notifications.some((item) => !item.is_read) && (
                  <span className="absolute right-1 top-1 size-1.5 rounded-full bg-rose-500" />
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <p className="px-3 py-2 text-xs font-semibold">Notifications</p>
                  {notifications.length ? (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        className={`block w-full rounded-xl px-3 py-2 text-left hover:bg-slate-50 ${item.is_read ? "" : "bg-blue-50/70"}`}
                        onClick={async () => {
                          await supabase
                            .from("notifications")
                            .update({ is_read: true })
                            .eq("id", item.id);
                          if (item.link) window.location.assign(item.link);
                          else
                            setNotifications((current) =>
                              current.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)),
                            );
                        }}
                      >
                        <span className="block text-xs font-semibold">{item.title}</span>
                        {item.body && (
                          <span className="mt-1 block line-clamp-2 text-[10px] text-slate-500">
                            {item.body}
                          </span>
                        )}
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-5 text-center text-xs text-slate-500">
                      You’re all caught up.
                    </p>
                  )}
                </div>
              )}
            </div>}
            <button
              type="button"
              aria-label="Sign out"
              title="Sign out"
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-[#082b5d] transition hover:bg-[#f4f0e8]"
              onClick={() => void signOut()}
            >
              <LogOut className="size-5" />
            </button>
          </div>
        </div>
      </header>
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMobileMenuOpen(false)}>
          <aside className="flex h-full w-[min(84vw,300px)] flex-col bg-[#082b5d] px-4 pb-5 text-white" onClick={(event) => event.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      )}
      <main className="mx-auto max-w-[1680px] px-4 py-8 sm:px-7 lg:px-10 lg:py-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-[#9b654d]">Saraworld {role} workspace</p>
            <h1 className="font-serif text-3xl font-semibold leading-tight text-[#071b3b] sm:text-4xl lg:text-5xl">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-[#62676c] sm:text-base">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 border border-[#dedbd3] px-5 py-3 text-sm font-semibold text-[#071b3b] transition hover:border-[#b18a4d] hover:bg-white"
          >
            <ChartNoAxesCombined className="size-4" /> Refresh
          </button>
        </div>
          {children}
      </main>
    </div>
  );
}

export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#e9e6df] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Notice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "error" | "success";
}) {
  const classes =
    tone === "error"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : tone === "success"
        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
        : "border-blue-200 bg-blue-50 text-blue-900";
  return (
    <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${classes}`}>
      {children}
    </div>
  );
}

export const fieldClass =
  "w-full rounded-xl border border-[#dedbd3] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#b18a4d] focus:ring-2 focus:ring-[#b18a4d]/15";
export const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-[#082b5d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#124a91] disabled:cursor-not-allowed disabled:opacity-50";

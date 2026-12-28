import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Bell, CircleUserRound, LayoutDashboard, LogOut, Store } from "lucide-react";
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
  const [notifications, setNotifications] = useState<
    { id: string; title: string; body: string | null; link: string | null; is_read: boolean }[]
  >([]);
  const nav =
    role === "Vendor"
      ? ([
          ["Overview", "/vendor", LayoutDashboard],
          ["Products", "/vendor/products", Store],
          ["Orders", "/vendor/orders", CircleUserRound],
          ["Returns", "/vendor/returns", CircleUserRound],
        ] as const)
      : role === "Admin"
        ? ([
            ["Overview", "/admin", LayoutDashboard],
            ["Vendors", "/admin/vendors", Store],
            ["Products", "/admin/products", Store],
            ["Orders", "/admin/orders", CircleUserRound],
          ] as const)
        : ([
            ["My account", "/account", CircleUserRound],
            ["Orders", "/account/orders", Store],
          ] as const);
  return (
    <div className="min-h-screen bg-[#f5f8fc] text-[#071b3b]">
      <header className="border-b border-[#e1e8f1] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <p className="hidden text-sm font-semibold sm:block">{role} Dashboard</p>
          <div className="flex items-center gap-3 sm:gap-4">
            <Link to="/" className="hidden items-center gap-1 text-xs text-slate-600 sm:flex">
              <ArrowLeft className="size-3.5" /> Storefront
            </Link>
            <div className="relative">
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
            </div>
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <span className="flex size-8 items-center justify-center rounded-full bg-[#eaf1fb] text-xs font-semibold text-[#082b5d]">
                {role === "Admin" ? "A" : role === "Vendor" ? "V" : "C"}
              </span>
              <span className="text-[10px] font-semibold text-slate-700">{role}</span>
            </div>
            <button
              className="flex items-center gap-1 text-xs text-slate-600"
              onClick={async () => {
                if (getApiAuthSession()) clearApiAuthSession();
                else await supabase.auth.signOut();
                window.location.assign("/auth");
              }}
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 md:grid-cols-[210px_1fr] md:px-6">
        <aside className="rounded-2xl bg-[#09264f] p-3 text-white shadow-lg shadow-[#09264f]/10 md:sticky md:top-24 md:h-fit md:min-h-[calc(100vh-7rem)]">
          <Link to="/" className="mb-5 block border-b border-white/10 px-3 pb-4 pt-2">
            <span className="block text-[11px] font-bold tracking-[.13em]">STYLE COLLECTIVE</span>
            <span className="mt-1 block text-[9px] text-white/60">{role} Portal</span>
          </Link>
          <p className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[.18em] text-white/45">
            Workspace
          </p>
          {nav.map(([label, href, Icon]) => (
            <Link
              key={href}
              to={href}
              activeOptions={{ exact: true }}
              activeProps={{ className: "bg-[#1c528e] text-white shadow-sm" }}
              className="mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </aside>
        <main>
          <div className="mb-5">
            <h1 className="font-serif text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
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
    <section className="rounded-2xl border border-[#e3eaf3] bg-white p-5 shadow-sm sm:p-6">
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
  "w-full rounded-xl border border-[#dbe3ed] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#4778b8] focus:ring-2 focus:ring-[#4778b8]/15";
export const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-[#082b5d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#124a91] disabled:cursor-not-allowed disabled:opacity-50";

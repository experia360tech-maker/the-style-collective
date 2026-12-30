import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ClipboardList,
  Heart,
  LockKeyhole,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Settings,
  Trash2,
  UserRound,
} from "lucide-react";
import { Notice } from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";
import { apiRequest } from "@/lib/api-client";
import { clearApiAuthSession, getApiAuthSession, type ApiAuthUser } from "@/lib/api-auth";
import { BrandLogo } from "@/components/marketplace/brand-logo";

export const Route = createFileRoute("/account/")({ component: AccountHome });

type Profile = {
  full_name: string | null;
  email: string | null;
  phone: string | null;
  gender: string | null;
  date_of_birth: string | null;
  loyalty_points: number;
};
type Address = {
  id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  address_type: string;
  is_default: boolean;
};
type ApiAddress = {
  id: number | string;
  label: string | null;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
};
type ApiAddressList = { data: ApiAddress[] };
type SavedStyle = {
  id: string;
  products: { id: string; name: string; product_images: { url: string }[] } | null;
};
type AccountNotification = {
  id: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
};
type AddressDraft = Omit<Address, "id" | "is_default"> & { is_default: boolean };

const blankAddress: AddressDraft = {
  full_name: "",
  phone: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  address_type: "home",
  is_default: false,
};

const fieldClass =
  "mt-1.5 block h-10 w-full rounded-lg border border-[#d7e0eb] bg-white px-3 text-sm text-[#071b3b] outline-none transition focus:border-[#4778b8] focus:ring-2 focus:ring-[#4778b8]/15";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#082b5d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#124a91] disabled:cursor-not-allowed disabled:opacity-50";

function AccountHome() {
  const auth = usePortalRole("customer");
  const [profile, setProfile] = useState<Profile>({
    full_name: "",
    email: "",
    phone: "",
    gender: "",
    date_of_birth: "",
    loyalty_points: 0,
  });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [savedStyles, setSavedStyles] = useState<SavedStyle[]>([]);
  const [notifications, setNotifications] = useState<AccountNotification[]>([]);
  const [ordersCount, setOrdersCount] = useState(0);
  const [draft, setDraft] = useState<AddressDraft>(blankAddress);
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAccount = useCallback(async () => {
    if (!auth.userId) return;
    setError("");
    if (getApiAuthSession()) {
      try {
        const [user, addressResult] = await Promise.all([
          apiRequest<ApiAuthUser>("/api/v1/auth/me"),
          apiRequest<ApiAddressList>("/api/v1/addresses"),
        ]);
        setProfile({
          full_name: user.full_name || [user.first_name, user.last_name].filter(Boolean).join(" "),
          email: user.email,
          phone: user.phone || "",
          gender: user.gender || "",
          date_of_birth: user.date_of_birth || "",
          loyalty_points: 0,
        });
        setAddresses(
          addressResult.data.map((address) => ({
            id: String(address.id),
            full_name: address.full_name,
            phone: address.phone,
            line1: address.address_line1,
            line2: address.address_line2,
            landmark: address.landmark,
            city: address.city,
            state: address.state,
            pincode: address.postal_code,
            address_type: address.label || "home",
            is_default: address.is_default,
          })),
        );
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load your profile.");
      }
      return;
    }
    const [profileResult, addressResult, wishlistResult, orderResult, notificationResult] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("full_name,email,phone,gender,date_of_birth,loyalty_points")
          .eq("id", auth.userId)
          .single(),
        supabase
          .from("addresses")
          .select(
            "id,full_name,phone,line1,line2,landmark,city,state,pincode,address_type,is_default",
          )
          .eq("user_id", auth.userId)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("wishlists")
          .select("id,products(id,name,product_images(url))")
          .eq("user_id", auth.userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("user_id", auth.userId),
        supabase
          .from("notifications")
          .select("id,title,body,is_read,created_at")
          .eq("user_id", auth.userId)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
    if (profileResult.error) setError(profileResult.error.message);
    else if (profileResult.data) setProfile(profileResult.data);
    if (addressResult.error) setError(addressResult.error.message);
    else setAddresses(addressResult.data || []);
    if (wishlistResult.error) setError(wishlistResult.error.message);
    else setSavedStyles((wishlistResult.data || []) as unknown as SavedStyle[]);
    if (orderResult.error) setError(orderResult.error.message);
    else setOrdersCount(orderResult.count || 0);
    if (notificationResult.error) setError(notificationResult.error.message);
    else setNotifications(notificationResult.data || []);
  }, [auth.userId]);

  useEffect(() => {
    if (auth.allowed) void loadAccount();
  }, [auth.allowed, loadAccount]);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(profile.full_name || "").trim()) {
      setError("Enter your full name before saving.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    if (getApiAuthSession()) {
      const parts = (profile.full_name || "").trim().split(/\s+/).filter(Boolean);
      const firstName = parts.shift() || "";
      const lastName = parts.join(" ") || getApiAuthSession()?.user.last_name || firstName;
      try {
        await apiRequest("/api/v1/profile", {
          method: "PUT",
          body: JSON.stringify({
            first_name: firstName,
            last_name: lastName,
            phone: profile.phone || null,
            gender: profile.gender || null,
            date_of_birth: profile.date_of_birth || null,
          }),
        });
        setMessage("Your profile details are saved.");
        await loadAccount();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not save your profile.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const { error: saveError } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        phone: profile.phone,
        gender: profile.gender,
        date_of_birth: profile.date_of_birth || null,
      })
      .eq("id", auth.userId);
    if (saveError) setError(saveError.message);
    else setMessage("Your profile details are saved.");
    setBusy(false);
  }

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      [draft.full_name, draft.phone, draft.line1, draft.city, draft.state, draft.pincode].some(
        (value) => !value.trim(),
      )
    ) {
      setError("Complete the required address fields before saving.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (getApiAuthSession()) {
        const values = {
          label: draft.address_type,
          full_name: draft.full_name,
          phone: draft.phone,
          address_line1: draft.line1,
          address_line2: draft.line2 || null,
          landmark: draft.landmark || null,
          city: draft.city,
          state: draft.state,
          postal_code: draft.pincode,
          country: "IN",
          is_default: draft.is_default || addresses.length === 0,
        };
        await apiRequest(
          editingAddress ? `/api/v1/addresses/${editingAddress}` : "/api/v1/addresses",
          {
            method: editingAddress ? "PUT" : "POST",
            body: JSON.stringify(values),
          },
        );
        setMessage(editingAddress ? "Address updated." : "Address added.");
        setDraft(blankAddress);
        setEditingAddress(null);
        setShowAddressForm(false);
        await loadAccount();
        return;
      }
      if (draft.is_default || addresses.length === 0) {
        const { error: clearError } = await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", auth.userId);
        if (clearError) throw clearError;
      }
      const values = {
        user_id: auth.userId,
        full_name: draft.full_name,
        phone: draft.phone,
        line1: draft.line1,
        line2: draft.line2 || null,
        landmark: draft.landmark || null,
        city: draft.city,
        state: draft.state,
        pincode: draft.pincode,
        address_type: draft.address_type,
        is_default: draft.is_default || addresses.length === 0,
      };
      const result = editingAddress
        ? await supabase.from("addresses").update(values).eq("id", editingAddress)
        : await supabase.from("addresses").insert(values);
      if (result.error) throw result.error;
      setMessage(editingAddress ? "Address updated." : "Address added.");
      setDraft(blankAddress);
      setEditingAddress(null);
      setShowAddressForm(false);
      await loadAccount();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this address.");
    } finally {
      setBusy(false);
    }
  }

  async function setDefaultAddress(address: Address) {
    setBusy(true);
    setError("");
    if (getApiAuthSession()) {
      try {
        await apiRequest(`/api/v1/addresses/${address.id}/default`, { method: "PATCH" });
        await loadAccount();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not update the default address.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const { error: clearError } = await supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", auth.userId);
    if (clearError) setError(clearError.message);
    else {
      const { error: defaultError } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", address.id);
      if (defaultError) setError(defaultError.message);
      else await loadAccount();
    }
    setBusy(false);
  }

  async function removeAddress(address: Address) {
    if (!window.confirm("Remove this saved address?")) return;
    setBusy(true);
    setError("");
    if (getApiAuthSession()) {
      try {
        await apiRequest(`/api/v1/addresses/${address.id}`, { method: "DELETE" });
        setMessage("Address removed.");
        await loadAccount();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not remove this address.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const { error: removeError } = await supabase.from("addresses").delete().eq("id", address.id);
    if (removeError) setError(removeError.message);
    else {
      setMessage("Address removed.");
      await loadAccount();
    }
    setBusy(false);
  }

  async function markNotificationRead(notification: AccountNotification) {
    if (notification.is_read) return;
    const { error: readError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notification.id);
    if (readError) setError(readError.message);
    else
      setNotifications((items) =>
        items.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)),
      );
  }

  async function removeSavedStyle(saved: SavedStyle) {
    const { error: removeError } = await supabase.from("wishlists").delete().eq("id", saved.id);
    if (removeError) setError(removeError.message);
    else setSavedStyles((items) => items.filter((item) => item.id !== saved.id));
  }

  async function sendPasswordReset() {
    if (!profile.email) return;
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(profile.email, {
      redirectTo: `${window.location.origin}/auth?mode=update`,
    });
    if (resetError) setError(resetError.message);
    else setMessage("Password reset instructions were sent to your email.");
  }

  if (!auth.ready || !auth.allowed) {
    return (
      <main className="min-h-screen bg-[#f5f8fc] p-10 text-sm text-slate-500">
        Loading your profile…
      </main>
    );
  }

  const initials = (profile.full_name || profile.email || "SC")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <main className="min-h-screen bg-[#f5f8fc] text-[#071b3b]">
      <div className="bg-[#09264f] px-4 py-2 text-center text-[10px] font-medium text-white">
        Complimentary Shipping on Orders Over ₹2,500 <span className="px-2 text-white/50">|</span>
        Easy 7-Day Returns <span className="px-2 text-white/50">|</span> New Arrivals Every Week
      </div>
      <header className="border-b border-[#e1e8f1] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo className="shrink-0" />
          <nav className="hidden items-center gap-5 text-xs font-semibold lg:flex">
            <Link to="/shop">Women</Link>
            <Link to="/shop">Men</Link>
            <Link to="/shop">Footwear</Link>
            <Link to="/shop">Bags</Link>
            <Link to="/shop">Jewellery</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-[#eaf1fb] px-3 py-2 text-[10px] font-semibold text-[#082b5d]"
            >
              Shop
            </Link>
            <button
              aria-label="Sign out"
              onClick={async () => {
                if (getApiAuthSession()) clearApiAuthSession();
                else await supabase.auth.signOut();
                window.location.assign("/auth");
              }}
              className="rounded-full border border-[#dbe3ed] p-2 text-[#082b5d]"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <section className="profile-hero relative isolate overflow-hidden border-b border-[#dce7f4] bg-[#dceafa]">
        <div
          className="absolute inset-0 -z-10 bg-cover bg-[center_43%] opacity-40"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=1800&q=85)",
          }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#eaf2fc] via-[#eaf2fc]/90 to-[#eaf2fc]/20" />
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
          <p className="text-[9px] font-semibold uppercase tracking-[.24em] text-[#285587]">
            Your Saraworld
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">My Profile</h1>
          <p className="mt-2 max-w-xl text-sm text-[#29476b]">
            Manage your personal details, delivery addresses and account security.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6 lg:py-7">
        <aside className="h-fit rounded-2xl border border-[#e1e8f1] bg-white p-2.5 shadow-sm lg:sticky lg:top-5">
          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {[
              ["My Profile", "#profile", UserRound],
              ["My Orders", "/account/orders", ClipboardList],
              ["Wishlist", "#wishlist", Heart],
              ["Addresses", "#addresses", MapPin],
              ["Notifications", "#notifications", Bell],
              ["Account & Security", "#security", Settings],
            ].map(([label, href, Icon]) => {
              const SectionIcon = Icon as typeof UserRound;
              return href === "#profile" ||
                href === "#wishlist" ||
                href === "#addresses" ||
                href === "#notifications" ||
                href === "#security" ? (
                <a
                  key={String(label)}
                  href={String(href)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-semibold transition ${href === "#profile" ? "bg-[#eaf1fb] text-[#082b5d]" : "text-slate-600 hover:bg-slate-50 hover:text-[#082b5d]"}`}
                >
                  <SectionIcon className="size-4 shrink-0" />
                  {label as string}
                </a>
              ) : (
                <Link
                  key={String(label)}
                  to={String(href) as "/account/orders"}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-[#082b5d]"
                >
                  <SectionIcon className="size-4 shrink-0" />
                  {label as string}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 space-y-4">
          {(error || message) && (
            <Notice tone={error ? "error" : "success"}>{error || message}</Notice>
          )}

          <section
            id="profile"
            className="scroll-mt-5 rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex size-20 items-center justify-center rounded-full border-4 border-[#eaf1fb] bg-[#dceafa] font-serif text-2xl text-[#082b5d] sm:size-24">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-serif text-2xl">
                  {profile.full_name || "Saraworld member"}
                </h2>
                <p className="mt-1 truncate text-xs text-slate-600">{profile.email}</p>
                {profile.phone && <p className="mt-2 text-xs text-slate-600">{profile.phone}</p>}
              </div>
              <div className="rounded-xl bg-[#f4f7fb] px-4 py-3 text-center">
                <strong className="block text-xl text-[#082b5d]">{profile.loyalty_points}</strong>
                <span className="text-[10px] text-slate-500">Loyalty points</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h2 className="font-serif text-2xl">
                Personal <span className="text-[#245b98]">Information</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">Keep your account details up to date.</p>
            </div>
            <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] font-semibold">
                Full Name <span className="text-rose-600">*</span>
                <input
                  required
                  value={profile.full_name || ""}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, full_name: event.target.value }))
                  }
                  className={fieldClass}
                />
              </label>
              <label className="text-[11px] font-semibold">
                Email Address <span className="text-rose-600">*</span>
                <input
                  type="email"
                  value={profile.email || ""}
                  readOnly
                  className={`${fieldClass} cursor-not-allowed bg-slate-50 text-slate-500`}
                />
              </label>
              <label className="text-[11px] font-semibold">
                Mobile Number
                <input
                  value={profile.phone || ""}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, phone: event.target.value }))
                  }
                  className={fieldClass}
                  inputMode="tel"
                />
              </label>
              <label className="text-[11px] font-semibold">
                Gender
                <select
                  value={profile.gender || ""}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, gender: event.target.value }))
                  }
                  className={fieldClass}
                >
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                </select>
              </label>
              <label className="text-[11px] font-semibold sm:max-w-xs">
                Date of Birth
                <span className="relative block">
                  <input
                    type="date"
                    value={profile.date_of_birth || ""}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, date_of_birth: event.target.value }))
                    }
                    className={fieldClass}
                  />
                  <CalendarDays className="pointer-events-none absolute right-3 top-4 size-4 text-slate-400" />
                </span>
              </label>
              <div className="flex items-end">
                <button disabled={busy} className={buttonClass}>
                  Save Changes
                </button>
              </div>
            </form>
          </section>

          <section
            id="addresses"
            className="scroll-mt-5 rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl">
                  My <span className="text-[#245b98]">Addresses</span>
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Manage delivery addresses saved to your account.
                </p>
              </div>
              <button
                onClick={() => {
                  setDraft(blankAddress);
                  setEditingAddress(null);
                  setShowAddressForm((current) => !current);
                }}
                className={buttonClass}
              >
                <Plus className="size-4" />
                {showAddressForm ? "Close" : "Add New Address"}
              </button>
            </div>
            {addresses.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {addresses.map((address) => (
                  <article
                    key={address.id}
                    className={`rounded-xl border p-3.5 ${address.is_default ? "border-[#4778b8] bg-[#f3f7fc]" : "border-[#dce4ee] bg-white"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex min-w-0 cursor-pointer items-start gap-2">
                        <input
                          type="radio"
                          checked={address.is_default}
                          disabled={busy}
                          onChange={() => void setDefaultAddress(address)}
                          className="mt-1 accent-[#082b5d]"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <strong className="text-xs">{address.full_name}</strong>
                            <span className="rounded-md bg-[#dceafa] px-2 py-0.5 text-[9px] font-semibold capitalize text-[#082b5d]">
                              {address.address_type}
                            </span>
                            {address.is_default && (
                              <span className="rounded-full bg-[#082b5d] px-2 py-0.5 text-[8px] font-semibold text-white">
                                Default
                              </span>
                            )}
                          </span>
                          <span className="mt-2 block text-xs leading-5 text-slate-600">
                            {address.line1}
                            {address.line2 ? `, ${address.line2}` : ""}
                            {address.landmark ? `, ${address.landmark}` : ""}
                            <br />
                            {address.city} – {address.pincode}, {address.state}
                          </span>
                          <span className="mt-2 block text-[10px] text-slate-500">
                            {address.phone}
                          </span>
                        </span>
                      </label>
                      <div className="flex gap-1">
                        <button
                          aria-label="Edit address"
                          onClick={() => {
                            setDraft({
                              full_name: address.full_name,
                              phone: address.phone,
                              line1: address.line1,
                              line2: address.line2 || "",
                              landmark: address.landmark || "",
                              city: address.city,
                              state: address.state,
                              pincode: address.pincode,
                              address_type: address.address_type,
                              is_default: address.is_default,
                            });
                            setEditingAddress(address.id);
                            setShowAddressForm(true);
                          }}
                          className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-[#082b5d]"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          aria-label="Remove address"
                          disabled={busy}
                          onClick={() => void removeAddress(address)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-[#f7f9fc] px-4 py-7 text-center text-xs text-slate-500">
                No saved addresses yet. Add one to speed up checkout.
              </p>
            )}
            {showAddressForm && (
              <form
                onSubmit={saveAddress}
                className="mt-4 rounded-xl border border-[#dce4ee] bg-[#f7f9fc] p-4"
              >
                <h3 className="mb-3 text-sm font-semibold">
                  {editingAddress ? "Edit address" : "New delivery address"}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["full_name", "Full name"],
                      ["phone", "Phone"],
                      ["line1", "Address line"],
                      ["line2", "Apartment / unit"],
                      ["landmark", "Landmark"],
                      ["city", "City"],
                      ["state", "State"],
                      ["pincode", "PIN code"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="text-[11px] font-semibold">
                      {label}
                      {["full_name", "phone", "line1", "city", "state", "pincode"].includes(
                        key,
                      ) && <span className="text-rose-600"> *</span>}
                      <input
                        required={[
                          "full_name",
                          "phone",
                          "line1",
                          "city",
                          "state",
                          "pincode",
                        ].includes(key)}
                        value={draft[key] || ""}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, [key]: event.target.value }))
                        }
                        className={fieldClass}
                      />
                    </label>
                  ))}
                  <label className="text-[11px] font-semibold">
                    Address type
                    <select
                      value={draft.address_type}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, address_type: event.target.value }))
                      }
                      className={fieldClass}
                    >
                      <option value="home">Home</option>
                      <option value="work">Work</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 self-end pb-3 text-xs">
                    <input
                      type="checkbox"
                      checked={draft.is_default}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, is_default: event.target.checked }))
                      }
                      className="accent-[#082b5d]"
                    />
                    Set as default
                  </label>
                </div>
                <div className="mt-3 flex gap-2">
                  <button disabled={busy} className={buttonClass}>
                    {busy ? "Saving…" : editingAddress ? "Save Address" : "Add Address"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddressForm(false);
                      setEditingAddress(null);
                      setDraft(blankAddress);
                    }}
                    className="rounded-xl border border-[#d7e0eb] px-4 py-2.5 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>

          <section
            id="wishlist"
            className="scroll-mt-5 rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl">
                  Saved <span className="text-[#245b98]">Styles</span>
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your wishlist from the live marketplace catalog.
                </p>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#082b5d]"
              >
                Browse shop <ArrowRight className="size-3.5" />
              </Link>
            </div>
            {savedStyles.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {savedStyles.map(
                  (saved) =>
                    saved.products && (
                      <article
                        key={saved.id}
                        className="overflow-hidden rounded-xl border border-[#e1e8f1]"
                      >
                        <div className="aspect-[4/3] bg-[#edf2f8]">
                          {saved.products.product_images[0] && (
                            <img
                              src={saved.products.product_images[0].url}
                              alt={saved.products.name}
                              className="size-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-2 p-3">
                          <p className="min-w-0 flex-1 truncate text-xs font-semibold">
                            {saved.products.name}
                          </p>
                          <button
                            aria-label={`Remove ${saved.products.name} from wishlist`}
                            onClick={() => void removeSavedStyle(saved)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </article>
                    ),
                )}
              </div>
            ) : (
              <p className="rounded-xl bg-[#f7f9fc] px-4 py-7 text-center text-xs text-slate-500">
                You haven’t saved any styles yet.
              </p>
            )}
          </section>

          <section
            id="notifications"
            className="scroll-mt-5 rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="font-serif text-2xl">
                  Your <span className="text-[#245b98]">Notifications</span>
                </h2>
                <p className="mt-1 text-xs text-slate-500">Recent updates sent to your account.</p>
              </div>
              <span className="text-xs text-slate-500">{ordersCount} orders</span>
            </div>
            {notifications.length ? (
              <div className="divide-y divide-slate-100">
                {notifications.map((notification) => (
                  <button
                    key={notification.id}
                    onClick={() => void markNotificationRead(notification)}
                    className={`flex w-full items-start gap-3 py-3 text-left ${notification.is_read ? "" : "rounded-lg bg-[#f5f8fc] px-2"}`}
                  >
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.is_read ? "bg-slate-200" : "bg-[#2d6ab0]"}`}
                    />
                    <span>
                      <strong className="block text-xs">{notification.title}</strong>
                      {notification.body && (
                        <span className="mt-1 block text-[11px] text-slate-500">
                          {notification.body}
                        </span>
                      )}
                      <span className="mt-1 block text-[9px] text-slate-400">
                        {new Date(notification.created_at).toLocaleString()}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="py-5 text-center text-xs text-slate-500">You’re all caught up.</p>
            )}
          </section>

          <section
            id="security"
            className="scroll-mt-5 rounded-2xl border border-[#e1e8f1] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="mb-3">
              <h2 className="font-serif text-2xl">
                Account & <span className="text-[#245b98]">Security</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Manage your sign-in and review checkout payment availability.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              <button
                onClick={() => void sendPasswordReset()}
                className="flex w-full items-center gap-3 py-3 text-left text-xs font-semibold hover:text-[#245b98]"
              >
                <LockKeyhole className="size-4" />
                Change Password
                <ArrowRight className="ml-auto size-3.5" />
              </button>
              <div className="flex items-start gap-3 py-3 text-xs">
                <ClipboardList className="size-4 shrink-0" />
                <span>
                  <strong className="font-semibold">Payment at checkout</strong>
                  <span className="mt-1 block text-[11px] font-normal leading-5 text-slate-500">
                    Payment details are not stored in your profile. Available payment methods appear
                    during checkout.
                  </span>
                </span>
              </div>
              <Link
                to="/account/orders"
                className="flex items-center gap-3 py-3 text-xs font-semibold hover:text-[#245b98]"
              >
                <ClipboardList className="size-4" />
                Order history
                <ArrowRight className="ml-auto size-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
      <footer className="mt-5 bg-[#09264f] px-5 py-6 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-serif text-xl">Let’s make it personal.</p>
            <p className="mt-1 text-[10px] text-white/70">
              Thoughtful edits and new finds from Saraworld.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#082b5d]"
          >
            Explore the collection <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </footer>
    </main>
  );
}

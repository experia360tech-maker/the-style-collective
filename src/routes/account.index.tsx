import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  PortalFrame,
  Panel,
  Notice,
  fieldClass,
  primaryButton,
} from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/account/")({ component: AccountHome });
type Address = {
  id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  address_type: string;
  is_default: boolean;
};
function AccountHome() {
  const auth = usePortalRole("customer");
  const [profile, setProfile] = useState({ full_name: "", phone: "" });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!auth.userId) return;
    void (async () => {
      const [{ data: p }, { data: a }] = await Promise.all([
        supabase.from("profiles").select("full_name,phone").eq("id", auth.userId).single(),
        supabase
          .from("addresses")
          .select("id,full_name,phone,line1,line2,city,state,pincode,address_type,is_default")
          .eq("user_id", auth.userId)
          .order("is_default", { ascending: false }),
      ]);
      if (p) setProfile({ full_name: p.full_name || "", phone: p.phone || "" });
      setAddresses(a || []);
    })();
  }, [auth.userId]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error: e } = await supabase.from("profiles").update(profile).eq("id", auth.userId);
    if (e) setError(e.message);
    else setMessage("Profile saved.");
    setBusy(false);
  }
  async function addAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    const f = new FormData(form);
    const { error: e } = await supabase.from("addresses").insert({
      user_id: auth.userId,
      full_name: String(f.get("full_name")),
      phone: String(f.get("phone")),
      line1: String(f.get("line1")),
      line2: String(f.get("line2")) || null,
      city: String(f.get("city")),
      state: String(f.get("state")),
      pincode: String(f.get("pincode")),
      address_type: String(f.get("address_type")) as "home" | "work" | "other",
      is_default: addresses.length === 0,
    });
    if (e) setError(e.message);
    else {
      setMessage("Address added.");
      const { data } = await supabase
        .from("addresses")
        .select("id,full_name,phone,line1,line2,city,state,pincode,address_type,is_default")
        .eq("user_id", auth.userId)
        .order("is_default", { ascending: false });
      setAddresses(data || []);
      form.reset();
    }
    setBusy(false);
  }
  async function remove(id: string) {
    const { error: e } = await supabase.from("addresses").delete().eq("id", id);
    if (e) setError(e.message);
    else setAddresses((a) => a.filter((x) => x.id !== id));
  }
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading your account…</main>;
  return (
    <PortalFrame title="Your account" subtitle="Profile, delivery details and saved information.">
      {(error || message) && (
        <div className="mb-4">
          <Notice tone={error ? "error" : "success"}>{error || message}</Notice>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Profile">
          <form onSubmit={save} className="space-y-4">
            <label className="block text-xs font-semibold">
              Full name
              <input
                required
                value={profile.full_name}
                onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))}
                className={`${fieldClass} mt-1`}
              />
            </label>
            <label className="block text-xs font-semibold">
              Phone
              <input
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className={`${fieldClass} mt-1`}
              />
            </label>
            <button disabled={busy} className={primaryButton}>
              Save profile
            </button>
          </form>
          <a
            href="/account/orders"
            className="mt-5 block rounded-xl bg-[#f4f7fb] p-3 text-sm font-semibold"
          >
            View your orders →
          </a>
        </Panel>
        <Panel title="Saved addresses">
          <div className="space-y-2">
            {addresses.map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <strong>
                    {a.full_name}{" "}
                    {a.is_default && <span className="ml-1 text-blue-800">· Default</span>}
                  </strong>
                  <button onClick={() => void remove(a.id)} className="text-rose-700 underline">
                    Remove
                  </button>
                </div>
                <p className="mt-1 text-slate-600">
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.pincode}
                </p>
                <p className="mt-1 text-slate-500">{a.phone}</p>
              </div>
            ))}
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold">Add delivery address</summary>
            <form onSubmit={addAddress} className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                ["full_name", "Full name"],
                ["phone", "Phone"],
                ["line1", "Address line"],
                ["line2", "Apartment / landmark"],
                ["city", "City"],
                ["state", "State"],
                ["pincode", "PIN code"],
              ].map(([n, l]) => (
                <label key={n} className="text-xs font-semibold">
                  {l}
                  <input required={n !== "line2"} name={n} className={`${fieldClass} mt-1`} />
                </label>
              ))}
              <label className="text-xs font-semibold">
                Type
                <select name="address_type" className={`${fieldClass} mt-1`}>
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <button disabled={busy} className={`${primaryButton} sm:col-span-2`}>
                Save address
              </button>
            </form>
          </details>
        </Panel>
      </div>
    </PortalFrame>
  );
}

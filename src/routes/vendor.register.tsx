import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fieldClass, Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { BrandLogo } from "@/components/marketplace/brand-logo";

export const Route = createFileRoute("/vendor/register")({ component: VendorRegistration });
type VendorStatus = { status: string; business_name: string; admin_note: string | null };

function VendorRegistration() {
  const [userId, setUserId] = useState("");
  const [existing, setExisting] = useState<VendorStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUserId(data.user.id);
      const { data: vendor } = await supabase
        .from("vendors")
        .select("status,business_name,admin_note")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (vendor) setExisting(vendor);
    });
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const business = String(form.get("business") || "").trim();
      const requiredValues = [
        business,
        String(form.get("owner") || "").trim(),
        String(form.get("email") || "").trim(),
        String(form.get("phone") || "").trim(),
        String(form.get("city") || "").trim(),
        String(form.get("state") || "").trim(),
        String(form.get("address") || "").trim(),
        String(form.get("pincode") || "").trim(),
        String(form.get("gstin") || "").trim(),
        String(form.get("pan") || "").trim(),
        String(form.get("bank_name_on_account") || "").trim(),
        String(form.get("account_number") || "").trim(),
        String(form.get("ifsc") || "").trim(),
        String(form.get("bank_name") || "").trim(),
      ];
      if (requiredValues.some((value) => !value)) {
        setError("Complete each required field before submitting your application.");
        return;
      }
      const slug = `${business
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${userId.slice(0, 6)}`;
      const { data: existingVendor, error: vendorError } = await supabase
        .from("vendors")
        .select("id,status")
        .eq("user_id", userId)
        .maybeSingle();
      if (vendorError) throw vendorError;
      let vendor = existingVendor;
      if (!vendor) {
        const inserted = await supabase
          .from("vendors")
          .insert({
            user_id: userId,
            business_name: business,
            slug,
            business_type: String(form.get("business_type")),
            city: String(form.get("city")),
            state: String(form.get("state")),
            terms_accepted: true,
          })
          .select("id,status")
          .single();
        if (inserted.error) throw inserted.error;
        vendor = inserted.data;
      }
      if (!vendor) throw new Error("Vendor application could not be loaded.");
      const vendorRow = vendor;
      const { error: kycError } = await supabase.from("vendor_kyc").upsert({
        vendor_id: vendorRow.id,
        owner_name: String(form.get("owner")),
        email: String(form.get("email")),
        phone: String(form.get("phone")),
        address_line: String(form.get("address")),
        pincode: String(form.get("pincode")),
        gst_number: String(form.get("gstin")),
        pan_number: String(form.get("pan")),
        bank_account_name: String(form.get("bank_name_on_account")),
        bank_account_number: String(form.get("account_number")),
        bank_ifsc: String(form.get("ifsc")),
        bank_name: String(form.get("bank_name")),
      });
      if (kycError) throw kycError;
      if (vendorRow.status === "docs_requested" || vendorRow.status === "rejected") {
        const { error: resubmitError } = await supabase
          .from("vendors")
          .update({ status: "pending" })
          .eq("id", vendorRow.id);
        if (resubmitError) throw resubmitError;
      }
      const document = form.get("business_document");
      if (document instanceof File && document.size > 0) {
        if (
          document.size > 10 * 1024 * 1024 ||
          !["application/pdf", "image/jpeg", "image/png"].includes(document.type)
        )
          throw new Error("Upload a PDF, JPG or PNG up to 10 MB.");
        const path = `${userId}/${vendorRow.id}/${crypto.randomUUID()}`;
        const { error: uploadError } = await supabase.storage
          .from("vendor-documents")
          .upload(path, document, { contentType: document.type, upsert: false });
        if (uploadError)
          throw new Error(
            `Document upload failed. A private vendor-documents storage bucket with owner/admin policies is required. ${uploadError.message}`,
          );
        const { error: documentError } = await supabase.from("vendor_documents").insert({
          vendor_id: vendorRow.id,
          doc_type: "business_verification",
          file_path: path,
          file_name: document.name,
        });
        if (documentError) throw documentError;
      }
      setExisting({ status: "pending", business_name: business, admin_note: null });
      setNotice(
        "Application saved. You can follow its status here; products stay unpublished until approval.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit your application.");
    } finally {
      setBusy(false);
    }
  }

  if (!userId)
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-[#071b3b]">
        <BrandLogo />
        <section className="mt-8 rounded-2xl border border-[#e1e8f1] bg-white p-7">
          <h1 className="font-serif text-3xl">Become a seller</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in or create a customer account to start your seller application.
          </p>
          <Link to="/auth" className={`${primaryButton} mt-5`}>
            Sign in or register
          </Link>
        </section>
      </main>
    );

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-[#071b3b] sm:px-6">
      <BrandLogo />
      <h1 className="mt-6 font-serif text-3xl">Seller registration</h1>
      <p className="mt-2 text-sm text-slate-500">
        Business details → verification → store review. Your shop can publish products after admin
        approval.
      </p>
      {existing && (
        <div className="mt-5">
          <Notice>
            Application status:{" "}
            <strong className="capitalize">{existing.status.replaceAll("_", " ")}</strong> ·{" "}
            {existing.business_name}
            {existing.admin_note ? ` · ${existing.admin_note}` : ""}
          </Notice>
        </div>
      )}
      {!existing || existing.status === "docs_requested" || existing.status === "rejected" ? (
        <form onSubmit={submit} className="mt-6 space-y-5">
          <section className="rounded-2xl border border-[#e1e8f1] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-xl">Business and store</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                ["business", "Business / store name", "text"],
                ["owner", "Owner full name", "text"],
                ["email", "Contact email", "email"],
                ["phone", "Phone", "tel"],
                ["city", "City", "text"],
                ["state", "State", "text"],
                ["address", "Business address", "text"],
                ["pincode", "PIN code", "text"],
              ].map(([key, label, type]) => (
                <label key={key} className="text-xs font-semibold">
                  {label} <span className="text-rose-600">*</span>
                  <input required name={key} type={type} className={`${fieldClass} mt-1.5`} />
                </label>
              ))}
              <label className="text-xs font-semibold">
                Business type{" "}
                <select name="business_type" className={`${fieldClass} mt-1.5`}>
                  <option value="individual">Individual</option>
                  <option value="partnership">Partnership</option>
                  <option value="company">Company</option>
                </select>
              </label>
              <label className="text-xs font-semibold">
                GSTIN <input name="gstin" required className={`${fieldClass} mt-1.5`} />
              </label>
              <label className="text-xs font-semibold">
                PAN <input name="pan" required className={`${fieldClass} mt-1.5`} />
              </label>
              <label className="text-xs font-semibold sm:col-span-2">
                Business verification document (optional PDF, JPG or PNG, max 10 MB)
                <input
                  type="file"
                  name="business_document"
                  accept="application/pdf,image/jpeg,image/png"
                  className={`${fieldClass} mt-1.5`}
                />
              </label>
            </div>
          </section>
          <section className="rounded-2xl border border-[#e1e8f1] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-xl">Settlement bank account</h2>
            <p className="mt-1 text-xs text-slate-500">
              Details are stored in the private vendor KYC table and restricted by row level
              security.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                ["bank_name_on_account", "Account holder name"],
                ["account_number", "Account number"],
                ["ifsc", "IFSC"],
                ["bank_name", "Bank name"],
              ].map(([key, label]) => (
                <label key={key} className="text-xs font-semibold">
                  {label} <span className="text-rose-600">*</span>
                  <input
                    required
                    name={key}
                    className={`${fieldClass} mt-1.5`}
                    autoComplete="off"
                  />
                </label>
              ))}
            </div>
          </section>
          <label className="flex items-start gap-3 rounded-xl border border-[#e1e8f1] bg-white p-4 text-xs leading-5">
            <input required type="checkbox" className="mt-1 accent-[#082b5d]" />
            <span>
              I have read and accept the seller agreement and confirm these business and payout
              details are accurate. <span className="text-rose-600">*</span>
            </span>
          </label>
          {error && <Notice tone="error">{error}</Notice>}
          {notice && <Notice tone="success">{notice}</Notice>}
          <button disabled={busy} className={primaryButton}>
            {busy ? "Saving application…" : "Submit seller application"}
          </button>
        </form>
      ) : existing.status === "approved" ? (
        <div className="mt-6">
          <Link to="/vendor" className={primaryButton}>
            Open seller dashboard
          </Link>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Seller dashboard access is paused while this application is{" "}
          {existing.status.replaceAll("_", " ")}. Contact marketplace support if you need help.
        </div>
      )}
    </main>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  PortalFrame,
  Panel,
  Notice,
  fieldClass,
  primaryButton,
} from "@/components/marketplace/portal-ui";
import { usePortalRole } from "@/components/marketplace/use-portal-role";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/vendor/products")({ component: VendorProducts });
type ProductRow = { id: string; name: string; price: number; status: string; created_at: string };
type Category = { id: string; name: string };
function VendorProducts() {
  const auth = usePortalRole("vendor");
  const queryClient = useQueryClient();
  const [vendorId, setVendorId] = useState("");
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    if (!auth.userId) return;
    const [{ data: v }, { data: c }] = await Promise.all([
      supabase.from("vendors").select("id").eq("user_id", auth.userId).single(),
      supabase.from("categories").select("id,name").eq("is_active", true).order("name"),
    ]);
    if (v) {
      setVendorId(v.id);
      const { data, error: e } = await supabase
        .from("products")
        .select("id,name,price,status,created_at")
        .eq("vendor_id", v.id)
        .order("created_at", { ascending: false });
      if (e) setError(e.message);
      else setRows(data || []);
    }
    setCategories(c || []);
  }, [auth.userId]);
  useEffect(() => {
    if (auth.allowed) void load();
  }, [auth.allowed, load]);
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vendorId) return;
    setBusy(true);
    setError("");
    setSuccess("");
    const f = new FormData(event.currentTarget);
    const name = String(f.get("name")).trim();
    const color = String(f.get("color")).trim();
    const sizes = String(f.get("sizes"))
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!name || !color || !sizes.length) {
      setError("Enter a product name, color, and at least one size before submitting.");
      setBusy(false);
      return;
    }
    const slug = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${crypto.randomUUID().slice(0, 6)}`;
    try {
      const { data: p, error: e } = await supabase
        .from("products")
        .insert({
          vendor_id: vendorId,
          name,
          slug,
          description: String(f.get("description")),
          category_id: String(f.get("category") || "") || null,
          price: Number(f.get("price")),
          sale_price: String(f.get("sale_price") || "") ? Number(f.get("sale_price")) : null,
          gender: String(f.get("gender")) as "women" | "men" | "kids" | "unisex",
        })
        .select("id")
        .single();
      if (e) throw e;
      const image = String(f.get("image_url")).trim();
      const variants = sizes.map((size) => ({
        product_id: p.id,
        size,
        color,
        sku: `${slug}-${size.toLowerCase().replace(/\W/g, "")}`,
        price_override: null,
      }));
      const { data: vs, error: ve } = await supabase
        .from("product_variants")
        .insert(variants)
        .select("id");
      if (ve) throw ve;
      const { error: ie } = await supabase
        .from("inventory")
        .update({ quantity: Number(f.get("stock")) })
        .in(
          "variant_id",
          (vs || []).map((x) => x.id),
        );
      if (ie) throw ie;
      if (image) {
        const { error: im } = await supabase
          .from("product_images")
          .insert({ product_id: p.id, url: image, sort_order: 0 });
        if (im) throw im;
      }
      setSuccess("Product submitted for admin review. It will be listed after approval.");
      setOpen(false);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save product. If the listing was created, remove it before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function archive(p: ProductRow) {
    const { error: e } = await supabase.from("products").delete().eq("id", p.id);
    if (e) setError(e.message);
    else {
      await queryClient.invalidateQueries({ queryKey: ["public", "products"] });
      await load();
    }
  }
  if (!auth.ready || !auth.allowed)
    return <main className="p-10 text-sm text-slate-500">Loading access…</main>;
  return (
    <PortalFrame
      role="Vendor"
      title="Product management"
      subtitle="Create listings and monitor review status."
    >
      <Panel
        title="Your products"
        action={
          <button className={primaryButton} onClick={() => setOpen((x) => !x)}>
            {open ? "Close form" : "Add product"}
          </button>
        }
      >
        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        {success && (
          <div className="mb-4">
            <Notice tone="success">{success}</Notice>
          </div>
        )}
        {open && (
          <form
            onSubmit={create}
            className="mb-6 grid gap-3 rounded-xl bg-[#faf9f6] p-4 sm:grid-cols-2"
          >
            <label className="text-xs font-semibold">
              Product name <span className="text-rose-600">*</span>
              <input required minLength={2} name="name" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold">
              Category
              <select name="category" className={`${fieldClass} mt-1`}>
                <option value="">Choose category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              Price (₹) <span className="text-rose-600">*</span>
              <input required min="1" type="number" name="price" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold">
              Sale price (₹)
              <input min="1" type="number" name="sale_price" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold">
              Audience
              <select name="gender" className={`${fieldClass} mt-1`}>
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="kids">Kids</option>
                <option value="unisex">Unisex</option>
              </select>
            </label>
            <label className="text-xs font-semibold">
              Color <span className="text-rose-600">*</span>
              <input required name="color" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold">
              Sizes (comma separated) <span className="text-rose-600">*</span>
              <input required name="sizes" placeholder="S, M, L" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold">
              Stock per size <span className="text-rose-600">*</span>
              <input required min="0" type="number" name="stock" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold sm:col-span-2">
              Product image URL
              <input type="url" name="image_url" className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold sm:col-span-2">
              Description
              <textarea name="description" rows={3} className={`${fieldClass} mt-1`} />
            </label>
            <div className="sm:col-span-2">
              <button disabled={busy} className={primaryButton}>
                {busy ? "Saving…" : "Submit for review"}
              </button>
            </div>
          </form>
        )}
        {!rows.length ? (
          <p className="py-7 text-center text-sm text-slate-500">
            No products yet. Add your first listing above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b text-[10px] uppercase text-slate-500">
                  <th className="py-3">Product</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="py-4 font-semibold">{p.name}</td>
                    <td>₹{Number(p.price).toLocaleString("en-IN")}</td>
                    <td className="capitalize">{p.status}</td>
                    <td className="text-right">
                      <button
                        onClick={() => void archive(p)}
                        className="text-xs text-rose-700 underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PortalFrame>
  );
}

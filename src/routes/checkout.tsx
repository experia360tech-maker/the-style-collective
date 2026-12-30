import { createFileRoute, Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/marketplace/brand-logo";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fieldClass, Notice, primaryButton } from "@/components/marketplace/portal-ui";

export const Route = createFileRoute("/checkout")({ component: Checkout });
type Address = {
  id: string;
  full_name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};
type CartItem = {
  id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  products: {
    name: string;
    price: number;
    sale_price: number | null;
    product_images: { url: string }[];
  } | null;
  product_variants: {
    size: string;
    color: string;
    price_override: number | null;
    inventory: { quantity: number } | null;
  } | null;
};
function Checkout() {
  const [userId, setUserId] = useState("");
  const [cartId, setCartId] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [shipping, setShipping] = useState("standard");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.assign("/auth");
      return;
    }
    setUserId(user.id);
    const [{ data: c }, { data: a, error: ae }] = await Promise.all([
      supabase.from("carts").select("id").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("addresses")
        .select("id,full_name,phone,line1,city,state,pincode,is_default")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false }),
    ]);
    if (ae) setError(ae.message);
    setAddresses(a || []);
    if (a?.[0]) setAddressId(a[0].id);
    if (c) {
      setCartId(c.id);
      const { data, error: e } = await supabase
        .from("cart_items")
        .select(
          "id,product_id,variant_id,quantity,products(name,price,sale_price,product_images(url)),product_variants(size,color,price_override,inventory(quantity))",
        )
        .eq("cart_id", c.id);
      if (e) setError(e.message);
      else setItems((data || []) as unknown as CartItem[]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const subtotal = items.reduce(
    (n, i) =>
      n +
      Number(
        i.product_variants?.price_override || i.products?.sale_price || i.products?.price || 0,
      ) *
        i.quantity,
    0,
  );
  const shippingFee = shipping === "express" ? 149 : subtotal >= 999 ? 0 : 79;
  async function quantity(item: CartItem, amount: number) {
    const q = item.quantity + amount;
    if (q < 1) {
      await supabase.from("cart_items").delete().eq("id", item.id);
    } else {
      const max = item.product_variants?.inventory?.quantity ?? 0;
      if (q > max) {
        setError(`Only ${max} unit(s) currently available.`);
        return;
      }
      await supabase
        .from("cart_items")
        .update({ quantity: Math.min(10, q) })
        .eq("id", item.id);
    }
    await load();
  }
  async function applyCoupon() {
    setError("");
    setCouponApplied(false);
    setCouponDiscount(0);
    if (!coupon.trim()) return;
    const { data, error: e } = await supabase.rpc("validate_coupon", {
      p_code: coupon.trim(),
      p_subtotal: subtotal,
    });
    if (e) {
      setError(e.message);
      return;
    }
    const result = data as { valid?: boolean; discount?: number; message?: string };
    if (!result.valid) {
      setError(result.message || "Coupon is not valid for this order.");
      return;
    }
    setCouponDiscount(Number(result.discount || 0));
    setCouponApplied(true);
    setMessage(result.message || "Coupon applied.");
  }
  async function order(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!addressId) {
      setError("Choose a delivery address before placing your order.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const { data, error: e } = await supabase.rpc("place_order", {
      p_address_id: addressId,
      p_shipping_method: shipping,
      p_payment_method: "cod",
      ...(couponApplied ? { p_coupon_code: coupon.trim() } : {}),
    });
    if (e) setError(e.message);
    else {
      const result = data as { order_number?: string };
      setMessage(`Order ${result.order_number || ""} placed with cash on delivery.`);
      setItems([]);
      setCartId("");
    }
    setBusy(false);
  }
  return (
    <main className="min-h-screen bg-[#f5f8fc] px-4 py-8 text-[#071b3b]">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex items-center justify-between">
          <BrandLogo />
          <Link to="/account" className="text-xs underline">
            Account
          </Link>
        </header>
        <h1 className="font-serif text-3xl">Checkout</h1>
        {(error || message) && (
          <div className="mt-4">
            <Notice tone={error ? "error" : "success"}>{error || message}</Notice>
          </div>
        )}
        {!items.length ? (
          <section className="mt-5 rounded-2xl border border-[#e3eaf3] bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              {message ? "Your order is placed." : "Your bag is empty."}
            </p>
            <Link to="/shop" className={`${primaryButton} mt-4`}>
              Continue shopping
            </Link>
          </section>
        ) : (
          <form onSubmit={order} className="mt-5 grid gap-5 lg:grid-cols-[1fr_330px]">
            <div className="space-y-5">
              <section className="rounded-2xl border border-[#e3eaf3] bg-white p-5">
                <h2 className="font-serif text-xl">
                  Delivery address <span className="text-rose-600">*</span>
                </h2>
                {addresses.length ? (
                  <div className="mt-3 space-y-2">
                    {addresses.map((a) => (
                      <label
                        key={a.id}
                        className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${addressId === a.id ? "border-[#4778b8] bg-blue-50/40" : "border-slate-200"}`}
                      >
                        <input
                          type="radio"
                          name="address"
                          required
                          checked={addressId === a.id}
                          onChange={() => setAddressId(a.id)}
                          className="accent-[#082b5d]"
                        />
                        <span>
                          <strong>{a.full_name}</strong>{" "}
                          {a.is_default && <small className="text-blue-800"> · default</small>}
                          <span className="mt-1 block text-xs text-slate-500">
                            {a.line1}, {a.city}, {a.state} {a.pincode} · {a.phone}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">
                    Add a delivery address in{" "}
                    <Link to="/account" className="underline">
                      your account
                    </Link>{" "}
                    before checkout.
                  </p>
                )}
                <Link to="/account" className="mt-3 inline-block text-xs font-semibold underline">
                  Manage addresses
                </Link>
              </section>
              <section className="rounded-2xl border border-[#e3eaf3] bg-white p-5">
                <h2 className="font-serif text-xl">Delivery and payment</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="flex gap-2 rounded-xl border border-slate-200 p-3 text-xs">
                    <input
                      type="radio"
                      checked={shipping === "standard"}
                      onChange={() => setShipping("standard")}
                    />{" "}
                    Standard delivery · ₹79 (free over ₹999)
                  </label>
                  <label className="flex gap-2 rounded-xl border border-slate-200 p-3 text-xs">
                    <input
                      type="radio"
                      checked={shipping === "express"}
                      onChange={() => setShipping("express")}
                    />{" "}
                    Express delivery · ₹149
                  </label>
                </div>
                <div className="mt-4 rounded-xl bg-[#f4f7fb] p-3 text-xs">
                  Cash on delivery is available. Online payment will appear after the payment
                  provider is configured.
                </div>
              </section>
            </div>
            <aside className="h-fit rounded-2xl border border-[#e3eaf3] bg-white p-5">
              <h2 className="font-serif text-xl">Order summary</h2>
              <div className="mt-3 max-h-64 space-y-3 overflow-y-auto">
                {items.map((i) => (
                  <div key={i.id} className="flex gap-3 text-xs">
                    <img
                      src={i.products?.product_images[0]?.url}
                      alt=""
                      className="size-12 rounded-lg bg-slate-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{i.products?.name}</p>
                      <p className="mt-1 text-slate-500">
                        {i.product_variants?.size} · {i.product_variants?.color}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void quantity(i, -1)}
                          className="rounded border px-2"
                        >
                          −
                        </button>
                        <span>{i.quantity}</span>
                        <button
                          type="button"
                          onClick={() => void quantity(i, 1)}
                          className="rounded border px-2"
                        >
                          +
                        </button>
                        <strong className="ml-auto">
                          ₹
                          {Math.round(
                            Number(
                              i.product_variants?.price_override ||
                                i.products?.sale_price ||
                                i.products?.price ||
                                0,
                            ) * i.quantity,
                          ).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <label className="mt-4 block text-xs font-semibold">
                Coupon code
                <div className="mt-1 flex gap-2">
                  <input
                    value={coupon}
                    onChange={(e) => {
                      setCoupon(e.target.value);
                      setCouponApplied(false);
                      setCouponDiscount(0);
                    }}
                    className={fieldClass}
                  />
                  <button
                    type="button"
                    onClick={() => void applyCoupon()}
                    className="rounded-xl border border-slate-200 px-3 text-xs"
                  >
                    Apply
                  </button>
                </div>
              </label>
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                <p className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{Math.round(subtotal).toLocaleString("en-IN")}</span>
                </p>
                {couponApplied && (
                  <p className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>−₹{Math.round(couponDiscount).toLocaleString("en-IN")}</span>
                  </p>
                )}
                <p className="flex justify-between">
                  <span>Shipping</span>
                  <span>₹{shippingFee}</span>
                </p>
                <p className="flex justify-between border-t pt-2 text-sm font-bold">
                  <span>Total</span>
                  <span>
                    ₹{Math.round(subtotal + shippingFee - couponDiscount).toLocaleString("en-IN")}
                  </span>
                </p>
              </div>
              <button
                disabled={busy || !addressId || !userId || !cartId}
                className={`${primaryButton} mt-4 w-full`}
              >
                {busy ? "Placing order…" : "Place COD order"}
              </button>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}

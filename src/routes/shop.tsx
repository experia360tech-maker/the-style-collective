import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Heart, Search, ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fieldClass, Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { BrandLogo } from "@/components/marketplace/brand-logo";

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>) => {
    const pageValue = Number(search["page"]);
    return {
      q: typeof search["q"] === "string" ? search["q"].trim() : undefined,
      category: typeof search["category"] === "string" ? search["category"] : undefined,
      sort:
        search["sort"] === "price-low" || search["sort"] === "newest" ? search["sort"] : undefined,
      page: Number.isFinite(pageValue) && pageValue > 1 ? Math.floor(pageValue) : undefined,
    } as { q?: string; category?: string; sort?: "newest" | "price-low"; page?: number };
  },
  component: DatabaseShop,
});
const PAGE_SIZE = 24;
const PRODUCT_SELECT =
  "id,name,slug,description,price,sale_price,gender,rating_avg,rating_count,vendors(business_name),brands(name),product_images(url,alt),product_variants(id,size,color,inventory(quantity))";

type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  gender: string;
  rating_avg: number;
  rating_count: number;
  vendors: { business_name: string } | null;
  brands: { name: string } | null;
  product_images: { url: string; alt: string | null }[];
  product_variants: {
    id: string;
    size: string;
    color: string;
    inventory: { quantity: number } | null;
  }[];
};
function DatabaseShop() {
  const routeSearch = Route.useSearch();
  const navigate = Route.useNavigate();
  const category = routeSearch.category || "";
  const sort = routeSearch.sort || "newest";
  const page = routeSearch.page || 1;
  const [search, setSearch] = useState(routeSearch.q || "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (search.trim() === (routeSearch.q || "")) return;
    const timer = window.setTimeout(() => {
      void navigate({
        search: (previous) => {
          const next = { ...previous, page: 1 };
          if (search.trim()) next.q = search.trim();
          else delete next.q;
          return next;
        },
        replace: true,
        resetScroll: false,
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [navigate, routeSearch.q, search]);

  useEffect(() => {
    setSearch(routeSearch.q || "");
  }, [routeSearch.q]);

  const categoriesQuery = useQuery({
    queryKey: ["public", "categories", "active"],
    queryFn: async ({ signal }) => {
      const { data, error: queryError } = await supabase
        .from("categories")
        .select("id,name")
        .eq("is_active", true)
        .order("name")
        .abortSignal(signal);
      if (queryError) throw queryError;
      return data || [];
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });

  const productsQuery = useQuery({
    queryKey: [
      "public",
      "products",
      "approved",
      { category, search: routeSearch.q || "", sort, page },
    ],
    queryFn: async ({ signal }) => {
      const first = (page - 1) * PAGE_SIZE;
      const selectedCategory = categoriesQuery.data?.find(
        (item) => item.id === category || item.name.toLowerCase() === category.toLowerCase(),
      );
      if (category && !selectedCategory) return { rows: [], count: 0 };
      let query = supabase
        .from("products")
        .select(PRODUCT_SELECT, { count: "exact" })
        .eq("status", "approved");
      if (selectedCategory) query = query.eq("category_id", selectedCategory.id);
      if (routeSearch.q) query = query.ilike("name", `%${routeSearch.q.replaceAll("%", "\\%")}%`);
      query = query
        .order(sort === "price-low" ? "price" : "created_at", {
          ascending: sort === "price-low",
        })
        .range(first, first + PAGE_SIZE - 1)
        .abortSignal(signal);
      const { data, error: queryError, count } = await query;
      if (queryError) throw queryError;
      return {
        rows: (data || []) as unknown as CatalogProduct[],
        count: count || 0,
      };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: true,
    enabled: !category || categoriesQuery.isSuccess,
  });

  const rows = productsQuery.data?.rows || [];
  const totalProducts = productsQuery.data?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const categories = categoriesQuery.data || [];
  async function add(product: CatalogProduct, variantId: string) {
    setBusy(product.id);
    setError("");
    setMessage("");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.assign("/auth");
      return;
    }
    const { data: existingCart, error: e } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (e) {
      setError(e.message);
      setBusy("");
      return;
    }
    let cart = existingCart;
    if (!cart) {
      const result = await supabase
        .from("carts")
        .insert({ user_id: user.id })
        .select("id")
        .single();
      if (result.error) {
        setError(result.error.message);
        setBusy("");
        return;
      }
      cart = result.data;
    }
    const { data: existing, error: lookupError } = await supabase
      .from("cart_items")
      .select("id,quantity")
      .eq("cart_id", cart.id)
      .eq("variant_id", variantId)
      .maybeSingle();
    if (lookupError) {
      setError(lookupError.message);
      setBusy("");
      return;
    }
    const stock =
      product.product_variants.find((v) => v.id === variantId)?.inventory?.quantity || 0;
    const nextQuantity = (existing?.quantity || 0) + 1;
    if (nextQuantity > Math.min(10, stock)) {
      setError(`Only ${stock} unit(s) are available for this variant.`);
      setBusy("");
      return;
    }
    const { error: ce } = await supabase
      .from("cart_items")
      .upsert(
        { cart_id: cart.id, product_id: product.id, variant_id: variantId, quantity: nextQuantity },
        { onConflict: "cart_id,variant_id" },
      );
    if (ce) setError(ce.message);
    else setMessage(`${product.name} added to your bag.`);
    setBusy("");
  }
  async function wishlist(productId: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.assign("/auth");
      return;
    }
    const { error: e } = await supabase
      .from("wishlists")
      .upsert({ user_id: user.id, product_id: productId }, { onConflict: "user_id,product_id" });
    if (e) setError(e.message);
    else setMessage("Saved to your wishlist.");
  }
  return (
    <main className="min-h-screen bg-white text-[#071b3b]">
      <header className="border-b border-[#e3eaf3] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <BrandLogo />
          <div className="flex gap-3">
            <Link to="/account" className="rounded-full border border-slate-200 px-3 py-2 text-xs">
              Account
            </Link>
            <Link to="/checkout" className={`${primaryButton} !py-2`}>
              <ShoppingBag className="mr-2 size-4" />
              Checkout
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold tracking-[.2em]">THE MARKETPLACE</p>
            <h1 className="mt-2 font-serif text-3xl">
              {categories.find((item) => item.id === category || item.name.toLowerCase() === category.toLowerCase())
                ?.name || "Shop all styles"}
            </h1>
          </div>
          <label className="flex w-full max-w-sm items-center gap-2 rounded-full border border-slate-200 px-4">
            <Search className="size-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search approved products"
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() =>
              void navigate({
                search: (previous) => ({ ...previous, category: "", page: 1 }),
                resetScroll: false,
              })
            }
            className={`rounded-full px-3 py-2 text-xs ${!category ? "bg-[#082b5d] text-white" : "bg-[#f2f5f9]"}`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() =>
                void navigate({
                  search: (previous) => ({ ...previous, category: c.id, page: 1 }),
                  resetScroll: false,
                })
              }
              className={`rounded-full px-3 py-2 text-xs ${category === c.id || category.toLowerCase() === c.name.toLowerCase() ? "bg-[#082b5d] text-white" : "bg-[#f2f5f9]"}`}
            >
              {c.name}
            </button>
          ))}
          <select
            value={sort}
            onChange={(event) =>
              void navigate({
                search: (previous) => ({
                  ...previous,
                  sort: event.target.value === "price-low" ? "price-low" : "newest",
                  page: 1,
                }),
                resetScroll: false,
              })
            }
            className="ml-auto rounded-full border border-slate-200 px-3 text-xs"
          >
            <option value="newest">Newest</option>
            <option value="price-low">Price: low first</option>
          </select>
        </div>
        {(error || message) && (
          <div className="mt-4">
            <Notice tone={error ? "error" : "success"}>{error || message}</Notice>
          </div>
        )}
        {productsQuery.isError && (
          <div className="mt-4">
            <Notice tone="error">
              {productsQuery.error instanceof Error
                ? productsQuery.error.message
                : "Could not load approved products."}
            </Notice>
          </div>
        )}
        {productsQuery.isError ? null : productsQuery.isPending ? (
          <div
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            aria-label="Loading products"
            aria-busy="true"
          >
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-xl border border-slate-100">
                <div className="aspect-[4/5] animate-pulse bg-slate-100" />
                <div className="space-y-2 p-3">
                  <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : !rows.length ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500">
            {routeSearch.q || category
              ? "No matching approved products."
              : "The marketplace catalog is waiting for approved vendor listings."}
          </div>
        ) : (
          <>
            <p className="mt-5 text-xs text-slate-500" aria-live="polite">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalProducts)} of{" "}
              {totalProducts} products
              {productsQuery.isFetching ? " · Updating…" : ""}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {rows.map((p, index) => {
                const image = p.product_images[0];
                const variant = p.product_variants.find((v) => (v.inventory?.quantity || 0) > 0);
                return (
                  <article
                    key={p.id}
                    className="overflow-hidden rounded-xl border border-slate-100 bg-white"
                  >
                    <div className="relative aspect-[4/5] bg-[#eef2f7]">
                      {image ? (
                        <img
                          src={image.url}
                          alt={image.alt || p.name}
                          className="size-full object-cover"
                          loading={index < 4 && page === 1 ? "eager" : "lazy"}
                          fetchPriority={index === 0 && page === 1 ? "high" : "auto"}
                          decoding="async"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs text-slate-400">
                          Image coming soon
                        </div>
                      )}
                      <button
                        onClick={() => void wishlist(p.id)}
                        aria-label="Save to wishlist"
                        className="absolute right-2 top-2 rounded-full bg-white p-2"
                      >
                        <Heart className="size-4" />
                      </button>
                    </div>
                    <div className="p-3">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {p.brands?.name || p.vendors?.business_name}
                      </p>
                      <h2 className="mt-1 truncate text-sm font-medium">{p.name}</h2>
                      <p className="mt-1 text-xs">
                        ₹{Number(p.sale_price || p.price).toLocaleString("en-IN")}
                        {p.sale_price && (
                          <span className="ml-2 text-slate-400 line-through">
                            ₹{Number(p.price).toLocaleString("en-IN")}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        ★ {Number(p.rating_avg).toFixed(1)} ({p.rating_count}) ·{" "}
                        {variant ? `${variant.size} / ${variant.color}` : "Out of stock"}
                      </p>
                      <button
                        disabled={!variant || busy === p.id}
                        onClick={() => variant && void add(p, variant.id)}
                        className={`${primaryButton} mt-3 w-full !py-2 text-xs`}
                      >
                        {busy === p.id ? "Adding…" : variant ? "Add to bag" : "Unavailable"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {totalPages > 1 && (
              <nav
                className="mt-6 flex items-center justify-center gap-3"
                aria-label="Product pages"
              >
                <button
                  type="button"
                  onClick={() => {
                    void navigate({
                      search: (previous) => ({ ...previous, page: Math.max(1, page - 1) }),
                      resetScroll: false,
                    });
                  }}
                  disabled={page === 1 || productsQuery.isFetching}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-xs text-slate-500" aria-live="polite">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigate({
                      search: (previous) => ({
                        ...previous,
                        page: Math.min(totalPages, page + 1),
                      }),
                      resetScroll: false,
                    });
                  }}
                  disabled={page >= totalPages || productsQuery.isFetching}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}

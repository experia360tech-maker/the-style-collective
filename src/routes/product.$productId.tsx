import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { BrandLogo } from "@/components/marketplace/brand-logo";
import { Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { apiRequest } from "@/lib/api-client";
import { getApiAuthSession } from "@/lib/api-auth";
import { fetchCatalogProduct, getCachedCatalogProduct } from "@/lib/catalog-api";

export const Route = createFileRoute("/product/$productId")({
  validateSearch: (search: Record<string, unknown>) => ({
    id: typeof search["id"] === "string" ? search["id"] : undefined,
  }),
  component: ProductDetails,
});

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

function ProductDetails() {
  const { productId } = Route.useParams();
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const autoAddStarted = useRef(false);
  const productQuery = useQuery({
    queryKey: ["public", "catalog", "product", productId, id],
    queryFn: () => fetchCatalogProduct(productId, id),
    initialData: () => getCachedCatalogProduct(productId, id),
    staleTime: 5 * 60 * 1000,
  });
  const product = productQuery.data;

  const addToBag = useCallback(async () => {
    if (!product) return;
    if (!getApiAuthSession()) {
      const returnTo = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`/auth?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }
    const variant = product.variants.find((item) => item.stock === null || item.stock > 0);
    setBusy(true);
    setNotice(null);
    try {
      await apiRequest("/api/v1/cart/items", {
        method: "POST",
        body: JSON.stringify({
          product_id: product.id,
          variant_id: variant?.id ?? null,
          quantity: 1,
        }),
      });
      setNotice({ kind: "success", text: "Product added to your bag." });
    } catch (cause) {
      if (cause instanceof Error && "status" in cause && cause.status === 401) {
        const returnTo = `/product/${encodeURIComponent(product.slug)}?id=${encodeURIComponent(product.id)}&add_to_bag=1`;
        window.location.assign(`/auth?redirect=${encodeURIComponent(returnTo)}`);
        return;
      }
      setNotice({
        kind: "error",
        text: cause instanceof Error ? cause.message : "Could not add this product.",
      });
    } finally {
      setBusy(false);
    }
  }, [product]);

  useEffect(() => {
    if (
      autoAddStarted.current ||
      !product ||
      new URLSearchParams(window.location.search).get("add_to_bag") !== "1" ||
      !getApiAuthSession()
    )
      return;
    autoAddStarted.current = true;
    void navigate({
      to: "/product/$productId",
      params: { productId },
      search: { id: undefined },
      replace: true,
    });
    void addToBag();
  }, [addToBag, navigate, product, productId]);

  return (
    <main className="min-h-screen bg-white text-[#071b3b]">
      <header className="border-b border-[#e3eaf3]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandLogo />
          <Link to="/account" className="rounded-full border border-slate-200 px-3 py-2 text-xs">
            Account
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#082b5d]"
        >
          <ArrowLeft className="size-4" /> Back to shopping
        </Link>
        {productQuery.isPending ? (
          <div className="mt-6 grid animate-pulse gap-8 md:grid-cols-2">
            <div className="aspect-[4/5] rounded-2xl bg-slate-100" />
            <div className="space-y-4 py-8">
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="h-8 w-2/3 rounded bg-slate-100" />
              <div className="h-4 w-1/4 rounded bg-slate-100" />
            </div>
          </div>
        ) : productQuery.isError || !product ? (
          <div className="mx-auto mt-12 max-w-lg">
            <Notice tone="error">
              {productQuery.error instanceof Error
                ? productQuery.error.message
                : "This product could not be found."}
            </Notice>
          </div>
        ) : (
          <section className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
            <div className="overflow-hidden rounded-2xl bg-[#eef2f7]">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="aspect-[4/5] w-full object-cover"
                />
              ) : (
                <div className="aspect-[4/5]" aria-label="No product image available" />
              )}
            </div>
            <div className="py-2 md:py-8">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-slate-500">
                {product.brand || product.categoryName}
              </p>
              <h1 className="mt-3 font-serif text-3xl sm:text-4xl">{product.name}</h1>
              <p className="mt-4 text-xl font-semibold">
                {money(product.price)}
                {product.compareAtPrice !== null && product.compareAtPrice > product.price && (
                  <span className="ml-3 text-base font-normal text-slate-400 line-through">
                    {money(product.compareAtPrice)}
                  </span>
                )}
              </p>
              <p className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-600">
                {product.description || "Details for this style are not available yet."}
              </p>
              {product.sizes.length > 0 && (
                <div className="mt-6">
                  <h2 className="text-xs font-semibold uppercase tracking-wider">
                    Available sizes
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.sizes.map((size) => (
                      <span
                        key={size}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        {size}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {product.colors.length > 0 && (
                <p className="mt-4 text-sm text-slate-600">Colors: {product.colors.join(", ")}</p>
              )}
              <p className="mt-5 text-xs text-slate-500">
                {product.stock === null
                  ? "Availability confirmed at checkout"
                  : product.stock > 0
                    ? `${product.stock} in stock`
                    : "Currently out of stock"}
              </p>
              {notice && (
                <div className="mt-4">
                  <Notice tone={notice.kind}>{notice.text}</Notice>
                </div>
              )}
              <button
                type="button"
                disabled={busy || product.stock === 0}
                onClick={() => void addToBag()}
                className={`${primaryButton} mt-6 w-full sm:max-w-sm disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <ShoppingBag className="mr-2 size-4" />
                {busy ? "Adding…" : product.stock === 0 ? "Unavailable" : "Add to bag"}
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

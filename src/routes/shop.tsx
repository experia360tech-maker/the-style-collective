import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ShoppingBag } from "lucide-react";
import { BrandLogo } from "@/components/marketplace/brand-logo";
import { Notice, primaryButton } from "@/components/marketplace/portal-ui";
import { apiRequest } from "@/lib/api-client";
import { getApiAuthSession } from "@/lib/api-auth";
import { normalizeShopCategoryParam } from "@/lib/shop-search";
import {
  cacheCatalogProduct,
  fetchCatalogCategories,
  fetchCatalogProducts,
} from "@/lib/catalog-api";
import type { CatalogCategory } from "@/lib/catalog-api";

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>) => {
    const page = Number(search["page"]);
    return {
      q: typeof search["q"] === "string" ? search["q"].trim() : undefined,
      category: normalizeShopCategoryParam(search["category"]),
      page: Number.isFinite(page) && page > 1 ? Math.floor(page) : undefined,
      sort: search["sort"] === "price-asc" ? "price-asc" : "latest",
    } as { q?: string; category?: string; page?: number; sort?: "latest" | "price-asc" };
  },
  component: ApiShop,
});

const PAGE_SIZE = 24;
const EMPTY_CATEGORIES: CatalogCategory[] = [];
const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

function flattenCategories(categories: Awaited<ReturnType<typeof fetchCatalogCategories>>) {
  return categories.flatMap((category) => [category, ...category.children]);
}

function ApiShop() {
  const routeSearch = Route.useSearch();
  const navigate = Route.useNavigate();
  const [search, setSearch] = useState(routeSearch.q ?? "");
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const page = routeSearch.page ?? 1;

  useEffect(() => {
    setSearch(routeSearch.q ?? "");
  }, [routeSearch.q]);

  useEffect(() => {
    if (search.trim() === (routeSearch.q ?? "")) return;
    const timeout = window.setTimeout(() => {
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
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [navigate, routeSearch.q, search]);

  const categoriesQuery = useQuery({
    queryKey: ["public", "catalog", "categories"],
    queryFn: fetchCatalogCategories,
    staleTime: 5 * 60 * 1000,
  });
  const categories = categoriesQuery.data ?? EMPTY_CATEGORIES;
  const flatCategories = useMemo(() => flattenCategories(categories), [categories]);
  const selectedCategory = flatCategories.find((category) =>
    [category.id, category.slug, category.name].some(
      (value) => value.toLowerCase() === (routeSearch.category ?? "").toLowerCase(),
    ),
  );
  const activeRootCategory = selectedCategory?.parentId
    ? flatCategories.find((category) => category.id === selectedCategory.parentId)
    : selectedCategory;
  const productQuery = useQuery({
    queryKey: [
      "public",
      "catalog",
      "products",
      {
        page,
        category: selectedCategory?.slug ?? routeSearch.category,
        q: routeSearch.q ?? "",
        sort: routeSearch.sort,
      },
    ],
    queryFn: () =>
      fetchCatalogProducts({
        page,
        perPage: PAGE_SIZE,
        ...(selectedCategory?.slug || routeSearch.category
          ? { categorySlug: selectedCategory?.slug ?? routeSearch.category }
          : {}),
        ...(routeSearch.q ? { search: routeSearch.q } : {}),
        sort: routeSearch.sort === "price-asc" ? "price_asc" : "latest",
      }),
    enabled: !routeSearch.category || categoriesQuery.isSuccess,
  });
  const products = productQuery.data?.data ?? [];
  const total = productQuery.data?.total ?? 0;
  const lastPage = Math.max(1, productQuery.data?.lastPage ?? 1);

  async function addToCart(productId: string, variantId?: string, productSlug?: string) {
    if (!getApiAuthSession()) {
      const returnTo = `/product/${encodeURIComponent(productSlug ?? productId)}?id=${encodeURIComponent(productId)}&add_to_bag=1`;
      window.location.assign(`/auth?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }
    setBusyProduct(productId);
    setNotice(null);
    try {
      await apiRequest("/api/v1/cart/items", {
        method: "POST",
        body: JSON.stringify({ product_id: productId, variant_id: variantId ?? null, quantity: 1 }),
      });
      setNotice({ kind: "success", text: "Product added to your bag." });
    } catch (cause) {
      if (cause instanceof Error && "status" in cause && cause.status === 401) {
        const returnTo = `/product/${encodeURIComponent(productSlug ?? productId)}?id=${encodeURIComponent(productId)}&add_to_bag=1`;
        window.location.assign(`/auth?redirect=${encodeURIComponent(returnTo)}`);
        return;
      }
      setNotice({
        kind: "error",
        text: cause instanceof Error ? cause.message : "Could not add this product.",
      });
    } finally {
      setBusyProduct(null);
    }
  }

  return (
    <main className="min-h-screen bg-white text-[#071b3b]">
      <header className="border-b border-[#e3eaf3] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <BrandLogo />
          <Link to="/account" className="rounded-full border border-slate-200 px-3 py-2 text-xs">
            Account
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold tracking-[.2em]">THE MARKETPLACE</p>
            <h1 className="mt-2 font-serif text-3xl">
              {selectedCategory?.name ?? "Shop all styles"}
            </h1>
          </div>
          <label className="flex w-full max-w-sm items-center gap-2 rounded-full border border-slate-200 px-4">
            <Search className="size-4 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              aria-label="Search products"
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>

        {categoriesQuery.isError && (
          <div className="mt-4">
            <Notice tone="error">{categoriesQuery.error.message}</Notice>
          </div>
        )}
        {!categoriesQuery.isError && categories.length > 0 && (
          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  void navigate({
                    search: (previous) => {
                      const next = { ...previous, page: 1 };
                      delete next.category;
                      return next;
                    },
                    resetScroll: false,
                  })
                }
                className={`rounded-full px-3 py-2 text-xs ${!selectedCategory ? "bg-[#082b5d] text-white" : "bg-[#f2f5f9]"}`}
              >
                All categories
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() =>
                    void navigate({
                      search: (previous) => ({ ...previous, category: category.id, page: 1 }),
                      resetScroll: false,
                    })
                  }
                  className={`rounded-full px-3 py-2 text-xs ${activeRootCategory?.id === category.id ? "bg-[#082b5d] text-white" : "bg-[#f2f5f9]"}`}
                >
                  {category.name}
                </button>
              ))}
            </div>
            {activeRootCategory?.children.length ? (
              <div className="flex flex-wrap gap-2 border-l-2 border-[#dbe5f2] pl-3">
                {activeRootCategory.children.map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() =>
                      void navigate({
                        search: (previous) => ({ ...previous, category: child.id, page: 1 }),
                        resetScroll: false,
                      })
                    }
                    className={`rounded-full px-3 py-1.5 text-[11px] ${selectedCategory?.id === child.id ? "bg-[#dce8f7] text-[#082b5d]" : "bg-slate-50 text-slate-600"}`}
                  >
                    {child.name}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <label className="text-xs text-slate-500">
            Sort products{" "}
            <select
              value={routeSearch.sort}
              onChange={(event) =>
                void navigate({
                  search: (previous) => ({
                    ...previous,
                    sort: event.target.value === "price-asc" ? "price-asc" : "latest",
                    page: 1,
                  }),
                  resetScroll: false,
                })
              }
              className="ml-2 rounded-full border border-slate-200 px-3 py-2 text-xs text-[#071b3b]"
            >
              <option value="latest">Latest</option>
              <option value="price-asc">Price: low to high</option>
            </select>
          </label>
        </div>

        {notice && (
          <div className="mt-4">
            <Notice tone={notice.kind}>{notice.text}</Notice>
          </div>
        )}
        {productQuery.isError ? (
          <div className="mt-5">
            <Notice tone="error">{productQuery.error.message}</Notice>
          </div>
        ) : productQuery.isPending ? (
          <div
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            aria-busy="true"
            aria-label="Loading products"
          >
            {Array.from({ length: 8 }, (_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-xl border border-slate-100"
              >
                <div className="aspect-[4/5] bg-slate-100" />
                <div className="space-y-2 p-3">
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                  <div className="h-4 rounded bg-slate-100" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : !products.length ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500">
            No matching products found.
          </div>
        ) : (
          <>
            <p className="mt-5 text-xs text-slate-500" aria-live="polite">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}{" "}
              products{productQuery.isFetching ? " · Updating…" : ""}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => {
                const availableVariant = product.variants.find(
                  (variant) => variant.stock === null || variant.stock > 0,
                );
                const inStock =
                  product.stock === null ? Boolean(availableVariant) : product.stock > 0;
                return (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-xl border border-slate-100 bg-white"
                  >
                    <Link
                      to="/product/$productId"
                      params={{ productId: product.slug }}
                      search={{ id: product.id }}
                      onClick={() => cacheCatalogProduct(product)}
                      aria-label={`View ${product.name}`}
                      className="relative block aspect-[4/5] bg-[#eef2f7]"
                    >
                      {product.imageUrl && (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="size-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[10px]">
                        {inStock ? "In stock" : "Out of stock"}
                      </span>
                    </Link>
                    <div className="p-3">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {product.brand || product.categoryName}
                      </p>
                      <h2 className="mt-1 truncate text-sm font-medium" title={product.name}>
                        <Link
                          to="/product/$productId"
                          params={{ productId: product.slug }}
                          search={{ id: product.id }}
                          onClick={() => cacheCatalogProduct(product)}
                          className="hover:underline"
                        >
                          {product.name}
                        </Link>
                      </h2>
                      <p className="mt-1 text-xs">
                        {money(product.price)}
                        {product.compareAtPrice !== null &&
                          product.compareAtPrice > product.price && (
                            <span className="ml-2 text-slate-400 line-through">
                              {money(product.compareAtPrice)}
                            </span>
                          )}
                      </p>
                      <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-slate-500">
                        {product.description}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {product.stock === null
                          ? "Availability confirmed at checkout"
                          : `${product.stock} in stock`}
                        {product.sizes.length ? ` · ${product.sizes.join(", ")}` : ""}
                      </p>
                      <button
                        type="button"
                        disabled={!inStock || busyProduct === product.id}
                        onClick={() =>
                          void addToCart(product.id, availableVariant?.id, product.slug)
                        }
                        className={`${primaryButton} mt-3 w-full !py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <ShoppingBag className="mr-1 size-3.5" />
                        {busyProduct === product.id
                          ? "Adding…"
                          : inStock
                            ? "Add to bag"
                            : "Unavailable"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {lastPage > 1 && (
              <nav
                className="mt-6 flex items-center justify-center gap-3"
                aria-label="Product pages"
              >
                <button
                  type="button"
                  disabled={page <= 1 || productQuery.isFetching}
                  onClick={() =>
                    void navigate({
                      search: (previous) => ({ ...previous, page: page - 1 }),
                      resetScroll: false,
                    })
                  }
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-xs text-slate-500" aria-live="polite">
                  Page {page} of {lastPage}
                </span>
                <button
                  type="button"
                  disabled={page >= lastPage || productQuery.isFetching}
                  onClick={() =>
                    void navigate({
                      search: (previous) => ({ ...previous, page: page + 1 }),
                      resetScroll: false,
                    })
                  }
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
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

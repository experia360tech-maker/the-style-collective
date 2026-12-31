import { apiRequest, ApiError } from "@/lib/api-client";

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  imageUrl: string | null;
  children: CatalogCategory[];
};

export type CatalogProduct = {
  id: string;
  name: string;
  description: string;
  slug: string;
  brand: string;
  categoryId: string | null;
  categoryName: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  stock: number | null;
  rating: number | null;
  ratingCount: number;
  sizes: string[];
  colors: string[];
  variants: CatalogVariant[];
};

export type CatalogVariant = {
  id: string;
  size: string;
  color: string;
  stock: number | null;
};

export type ProductPage = {
  data: CatalogProduct[];
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
};

type JsonRecord = Record<string, unknown> & {
  meta?: unknown;
  data?: unknown;
  products?: unknown;
  categories?: unknown;
  items?: unknown;
  results?: unknown;
  result?: unknown;
  pagination?: unknown;
  current_page?: unknown;
  page?: unknown;
  per_page?: unknown;
  page_size?: unknown;
  total?: unknown;
  total_count?: unknown;
  last_page?: unknown;
  total_pages?: unknown;
  id?: unknown;
  name?: unknown;
  title?: unknown;
  image_url?: unknown;
  image_path?: unknown;
  thumbnail?: unknown;
  icon?: unknown;
  icon_url?: unknown;
  image?: unknown;
  thumbnail_url?: unknown;
  parent_id?: unknown;
  children?: unknown;
  subcategories?: unknown;
  slug?: unknown;
  primary_image?: unknown;
  main_image?: unknown;
  url?: unknown;
  path?: unknown;
  original_url?: unknown;
  media?: unknown;
  images?: unknown;
  product_images?: unknown;
  inventory?: unknown;
  stock_item?: unknown;
  stock_quantity?: unknown;
  quantity?: unknown;
  stock?: unknown;
  size?: unknown;
  attribute_size?: unknown;
  color?: unknown;
  attribute_color?: unknown;
  category?: unknown;
  subcategory?: unknown;
  brand?: unknown;
  vendor?: unknown;
  seller?: unknown;
  variants?: unknown;
  product_variants?: unknown;
  quantity_in_stock?: unknown;
  price?: unknown;
  sale_price?: unknown;
  current_price?: unknown;
  compare_at_price?: unknown;
  original_price?: unknown;
  regular_price?: unknown;
  description?: unknown;
  brand_name?: unknown;
  vendor_name?: unknown;
  category_id?: unknown;
  category_name?: unknown;
  subcategory_name?: unknown;
  rating_avg?: unknown;
  average_rating?: unknown;
  rating?: unknown;
  rating_count?: unknown;
  reviews_count?: unknown;
};

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstRecord(...values: unknown[]): JsonRecord | null {
  return values.find(isRecord) ?? null;
}

function firstArray(...values: unknown[]): unknown[] {
  return (values.find(Array.isArray) as unknown[] | undefined) ?? [];
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

function imageValue(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (!isRecord(value)) continue;
    const nested =
      value.url ??
      value.image_url ??
      value.image_path ??
      value.path ??
      value.original_url ??
      value.thumbnail_url;
    if (typeof nested === "string" && nested.trim()) return nested.trim();
  }
  return null;
}

function numberValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function collection(payload: unknown): { rows: unknown[]; root: JsonRecord; meta: JsonRecord } {
  let current: unknown = payload;
  let root = isRecord(payload) ? payload : {};
  let meta: JsonRecord = {};

  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(current)) return { rows: current, root, meta };
    if (!isRecord(current)) break;
    root = current;
    if (isRecord(current.meta)) meta = current.meta;
    const rows = firstArray(
      current.data,
      current.products,
      current.categories,
      current.items,
      current.results,
    );
    if (rows.length || Array.isArray(current.data)) return { rows, root, meta };
    const nested = firstRecord(current.data, current.products, current.result);
    if (!nested) break;
    current = nested;
  }

  return { rows: [], root, meta };
}

function mapCategory(
  raw: unknown,
  inheritedParentId: string | null = null,
): CatalogCategory | null {
  if (!isRecord(raw)) return null;
  const id = stringValue(raw.id);
  const name = stringValue(raw.name ?? raw.title);
  if (!id || !name) return null;
  const image = imageValue(
    raw.image_url,
    raw.image_path,
    raw.image,
    raw.thumbnail_url,
    raw.thumbnail,
    raw.icon_url,
    raw.icon,
  );
  const parentId =
    raw.parent_id === null || raw.parent_id === undefined
      ? inheritedParentId
      : stringValue(raw.parent_id);
  const children = firstArray(raw.children, raw.subcategories)
    .map((child) => mapCategory(child, id))
    .filter((child): child is CatalogCategory => child !== null);
  return {
    id,
    name,
    slug: stringValue(raw.slug, id),
    parentId,
    imageUrl: image,
    children,
  };
}

export async function fetchCatalogCategories(): Promise<CatalogCategory[]> {
  const perPage = 100;
  const loadPage = (page: number) => {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      status: "active",
    });
    return apiRequest<unknown>(`/api/v1/categories?${params}`);
  };
  const firstPayload = await loadPage(1);
  const firstCollection = collection(firstPayload);
  const firstPageMeta =
    firstRecord(
      firstCollection.root.pagination,
      firstCollection.root.meta,
      firstCollection.meta,
      firstCollection.root,
    ) ?? {};
  const lastPage = numberValue(firstPageMeta.last_page ?? firstPageMeta.total_pages) ?? 1;
  const rows = [...firstCollection.rows];
  for (let page = 2; page <= Math.min(lastPage, 20); page += 1) {
    const nextPayload = await loadPage(page);
    rows.push(...collection(nextPayload).rows);
  }
  const mapped = rows
    .map((row) => mapCategory(row))
    .filter((category): category is CatalogCategory => category !== null);

  // Laravel APIs sometimes return roots with nested children and sometimes return a flat list.
  const flat = mapped.flatMap((category) => [category, ...category.children]);
  const byId = new Map(
    flat.map((category) => [category.id, { ...category, children: [] as CatalogCategory[] }]),
  );
  for (const category of flat) {
    if (category.parentId) {
      const parent = byId.get(category.parentId);
      const child = byId.get(category.id);
      if (parent && child && !parent.children.some((item) => item.id === child.id))
        parent.children.push(child);
    }
  }
  return [...byId.values()].filter(
    (category) => !category.parentId || !byId.has(category.parentId),
  );
}

function imageUrl(raw: JsonRecord): string | null {
  const direct =
    raw.image_url ?? raw.thumbnail_url ?? raw.primary_image ?? raw.main_image ?? raw.image;
  if (typeof direct === "string" && direct) return direct;
  if (isRecord(direct)) {
    const url = direct.url ?? direct.image_url ?? direct.path;
    if (typeof url === "string" && url) return url;
  }
  const images = firstArray(raw.images, raw.product_images, raw.media);
  for (const image of images) {
    if (typeof image === "string" && image) return image;
    if (isRecord(image)) {
      const url = image.url ?? image.image_url ?? image.path ?? image.original_url;
      if (typeof url === "string" && url) return url;
    }
  }
  return null;
}

function mapVariant(raw: unknown): CatalogVariant | null {
  if (!isRecord(raw)) return null;
  const id = stringValue(raw.id);
  if (!id) return null;
  const inventory = firstRecord(raw.inventory, raw.stock_item);
  const stock = numberValue(raw.stock_quantity ?? raw.quantity ?? raw.stock ?? inventory?.quantity);
  return {
    id,
    size: stringValue(raw.size ?? raw.attribute_size),
    color: stringValue(raw.color ?? raw.attribute_color),
    stock,
  };
}

function mapProduct(raw: unknown): CatalogProduct | null {
  if (!isRecord(raw)) return null;
  const id = stringValue(raw.id);
  const name = stringValue(raw.name ?? raw.title);
  if (!id || !name) return null;
  const category = firstRecord(raw.category, raw.subcategory);
  const brand = firstRecord(raw.brand, raw.vendor, raw.seller);
  const variants = firstArray(raw.variants, raw.product_variants)
    .map(mapVariant)
    .filter((variant): variant is CatalogVariant => variant !== null);
  const variantStocks = variants
    .map((variant) => variant.stock)
    .filter((stock): stock is number => stock !== null);
  const topStock = numberValue(raw.stock_quantity ?? raw.quantity_in_stock ?? raw.stock);
  const basePrice = numberValue(raw.price);
  const salePrice = numberValue(raw.sale_price ?? raw.current_price);
  const price = salePrice ?? basePrice ?? 0;
  const compareAtPrice =
    numberValue(raw.compare_at_price ?? raw.original_price ?? raw.regular_price) ??
    (salePrice !== null && basePrice !== null && basePrice > salePrice ? basePrice : null);
  return {
    id,
    name,
    description: stringValue(raw.description),
    slug: stringValue(raw.slug, id),
    brand: stringValue(brand?.name ?? raw.brand_name ?? raw.vendor_name),
    categoryId:
      category?.id === undefined && raw.category_id === undefined
        ? null
        : stringValue(category?.id ?? raw.category_id),
    categoryName: stringValue(category?.name ?? raw.category_name ?? raw.subcategory_name),
    price,
    compareAtPrice,
    imageUrl: imageUrl(raw),
    stock:
      topStock ??
      (variantStocks.length ? variantStocks.reduce((sum, stock) => sum + stock, 0) : null),
    rating: numberValue(raw.rating_avg ?? raw.average_rating ?? raw.rating),
    ratingCount: numberValue(raw.rating_count ?? raw.reviews_count) ?? 0,
    sizes: variants.map((variant) => variant.size).filter(Boolean),
    colors: variants.map((variant) => variant.color).filter(Boolean),
    variants,
  };
}

export async function fetchCatalogProducts(
  options: {
    page?: number;
    perPage?: number;
    search?: string;
    categorySlug?: string;
    sort?: "latest" | "price_asc";
  } = {},
): Promise<ProductPage> {
  const page = Math.max(1, options.page ?? 1);
  const perPage = Math.max(1, Math.min(100, options.perPage ?? 24));
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    status: "active",
  });
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.categorySlug) params.set("category", options.categorySlug);
  if (options.sort) params.set("sort", options.sort);

  const payload = await apiRequest<unknown>(`/api/v1/products?${params}`);
  const result = collection(payload);
  const rows = result.rows
    .map(mapProduct)
    .filter((product): product is CatalogProduct => product !== null);
  const pageInfo =
    firstRecord(result.root.pagination, result.root.meta, result.meta, result.root) ?? {};
  const currentPage = numberValue(pageInfo.current_page ?? pageInfo.page) ?? page;
  const resolvedPerPage = numberValue(pageInfo.per_page ?? pageInfo.page_size) ?? perPage;
  const total =
    numberValue(pageInfo.total ?? pageInfo.total_count ?? result.root.total) ?? rows.length;
  const lastPage =
    numberValue(pageInfo.last_page ?? pageInfo.total_pages) ??
    Math.max(1, Math.ceil(total / resolvedPerPage));

  return { data: rows, page: currentPage, perPage: resolvedPerPage, total, lastPage };
}

export async function fetchCatalogProduct(
  productKey: string,
  fallbackId?: string,
): Promise<CatalogProduct> {
  const keys = [...new Set([productKey, fallbackId].filter((key): key is string => Boolean(key)))];
  let lastError: unknown;
  for (const key of keys) {
    try {
      const payload = await apiRequest<unknown>(`/api/v1/products/${encodeURIComponent(key)}`);
      const { rows, root } = collection(payload);
      const rawProduct = rows[0] ?? root.data ?? root["product"] ?? payload;
      const product = mapProduct(rawProduct);
      if (product) return product;
      throw new Error("This product could not be found.");
    } catch (cause) {
      lastError = cause;
      if (!(cause instanceof ApiError) || cause.status !== 404) throw cause;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("This product could not be found.");
}

export function cacheCatalogProduct(product: CatalogProduct) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(product);
    window.sessionStorage.setItem(`catalog-product:${product.id}`, serialized);
    if (product.slug) window.sessionStorage.setItem(`catalog-product:${product.slug}`, serialized);
  } catch {
    // The product page can still request the product from the API if storage is unavailable.
  }
}

export function getCachedCatalogProduct(...keys: Array<string | undefined>) {
  if (typeof window === "undefined") return undefined;
  for (const key of keys) {
    if (!key) continue;
    try {
      const raw = window.sessionStorage.getItem(`catalog-product:${key}`);
      if (!raw) continue;
      const product: unknown = JSON.parse(raw);
      if (
        isRecord(product) &&
        typeof product.id === "string" &&
        typeof product.name === "string" &&
        typeof product.slug === "string"
      )
        return product as unknown as CatalogProduct;
    } catch {
      // Ignore invalid session data and continue to the next key or API lookup.
    }
  }
  return undefined;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  Gift,
  RefreshCw,
  UserRound,
  Menu,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BrandLogo } from "@/components/marketplace/brand-logo";
import { policyLinks } from "@/components/marketplace/policy-page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    title: "Saraworld | Curated fashion, made personal",
    meta: [
      {
        name: "description",
        content: "Discover considered fashion from independent labels and modern icons.",
      },
    ],
  }),
  component: Index,
});

type Product = {
  id: number;
  brand: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  badge?: string;
  image: string;
  colors: string[];
  sizes: string[];
};

type CartLine = { productId: number; size: string; quantity: number };

type Category = { id?: string; name: string; image: string | undefined };

const categories: Category[] = [
  {
    name: "Women",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Men",
    image:
      "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Footwear",
    image:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Bags",
    image:
      "https://images.unsplash.com/photo-1492707892479-7bc8d5a4ee93?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Jewellery",
    image:
      "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Accessories",
    image:
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=85",
  },
];

const categoryNames = categories.map(({ name }) => name);
const filters = ["All", ...categoryNames];

const products: Product[] = [
  {
    id: 1,
    brand: "NAMI STUDIO",
    name: "Relaxed linen-blend blazer",
    category: "Women",
    price: 4890,
    originalPrice: 6990,
    rating: 4.8,
    reviews: 124,
    badge: "Bestseller",
    image: `${import.meta.env.BASE_URL}products/blazer.webp`,
    colors: ["#d0c0a9", "#252522", "#8d9c8b"],
    sizes: ["XS", "S", "M", "L", "XL"],
  },
  {
    id: 2,
    brand: "ÉLAN",
    name: "The silk column dress",
    category: "Women",
    price: 5490,
    originalPrice: 7490,
    rating: 4.7,
    reviews: 86,
    badge: "Just arrived",
    image:
      "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=85",
    colors: ["#22201d", "#8c4340", "#d4c7b2"],
    sizes: ["XS", "S", "M", "L"],
  },
  {
    id: 3,
    brand: "ATELIER NOIR",
    name: "Italian leather penny loafers",
    category: "Footwear",
    price: 3790,
    rating: 4.9,
    reviews: 213,
    badge: "Top rated",
    image: `${import.meta.env.BASE_URL}products/loafers.webp`,
    colors: ["#38271f", "#171717"],
    sizes: ["36", "37", "38", "39", "40", "41"],
  },
  {
    id: 4,
    brand: "MUSE OBJECTS",
    name: "Sculpted mini shoulder bag",
    category: "Bags",
    price: 2990,
    originalPrice: 4490,
    rating: 4.6,
    reviews: 58,
    badge: "Limited offer",
    image: `${import.meta.env.BASE_URL}products/bag.webp`,
    colors: ["#a15e48", "#201d1a", "#e7dfd1"],
    sizes: ["One size"],
  },
  {
    id: 5,
    brand: "COMMON FORM",
    name: "Everyday heavyweight cotton tee",
    category: "Men",
    price: 1490,
    originalPrice: 1990,
    rating: 4.5,
    reviews: 92,
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85",
    colors: ["#f1eee8", "#222222", "#7d8f81"],
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: 6,
    brand: "STUDIO SERA",
    name: "Satin tie-front blouse",
    category: "Women",
    price: 2790,
    rating: 4.7,
    reviews: 46,
    image: `${import.meta.env.BASE_URL}products/blouse.webp`,
    colors: ["#d8c8b2", "#2c2625"],
    sizes: ["XS", "S", "M", "L"],
  },
  {
    id: 7,
    brand: "FORM & FIELD",
    name: "Pleated wide-leg trousers",
    category: "Women",
    price: 3290,
    originalPrice: 4290,
    rating: 4.6,
    reviews: 71,
    image: `${import.meta.env.BASE_URL}products/trousers.webp`,
    colors: ["#c9b9a2", "#242321", "#7c8174"],
    sizes: ["XS", "S", "M", "L", "XL"],
  },
  {
    id: 8,
    brand: "MUSE OBJECTS",
    name: "Everyday gold vermeil hoops",
    category: "Jewellery",
    price: 1890,
    rating: 4.8,
    reviews: 167,
    badge: "Customer favourite",
    image: `${import.meta.env.BASE_URL}products/hoops.webp`,
    colors: ["#c5a15c"],
    sizes: ["One size"],
  },
  {
    id: 9,
    brand: "SOLSTICE STUDIO",
    name: "Sculpted acetate sunglasses",
    category: "Accessories",
    price: 2490,
    originalPrice: 3290,
    rating: 4.7,
    reviews: 64,
    badge: "Just arrived",
    image:
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=85",
    colors: ["#111827", "#77634a"],
    sizes: ["One size"],
  },
];

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

function Index() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [maxPrice, setMaxPrice] = useState(10000);
  const [filterOpen, setFilterOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawer, setDrawer] = useState<"cart" | "wishlist" | null>(null);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [savedDataLoaded, setSavedDataLoaded] = useState(false);
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [allCategories, setAllCategories] = useState(categories);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("style-collective-cart");
      const savedWishlist = localStorage.getItem("style-collective-wishlist");
      if (savedCart) {
        const parsed: unknown = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setCart(
            parsed.filter(
              (line): line is CartLine =>
                typeof line === "object" &&
                line !== null &&
                "productId" in line &&
                typeof line.productId === "number" &&
                products.some((product) => product.id === line.productId) &&
                "size" in line &&
                typeof line.size === "string" &&
                "quantity" in line &&
                typeof line.quantity === "number" &&
                Number.isInteger(line.quantity) &&
                line.quantity > 0,
            ),
          );
        }
      }
      if (savedWishlist) {
        const parsed: unknown = JSON.parse(savedWishlist);
        if (Array.isArray(parsed)) {
          setWishlist(
            parsed.filter(
              (id): id is number =>
                typeof id === "number" && products.some((product) => product.id === id),
            ),
          );
        }
      }
    } catch (error) {
      console.error("Could not restore saved shopping data.", error);
    } finally {
      setSavedDataLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!savedDataLoaded) return;
    try {
      localStorage.setItem("style-collective-cart", JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save your bag.", error);
    }
  }, [cart, savedDataLoaded]);

  useEffect(() => {
    if (!savedDataLoaded) return;
    try {
      localStorage.setItem("style-collective-wishlist", JSON.stringify(wishlist));
    } catch (error) {
      console.error("Could not save your wishlist.", error);
    }
  }, [savedDataLoaded, wishlist]);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesQuery =
        !query ||
        `${product.name} ${product.brand} ${product.category}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      return matchesQuery && matchesCategory && product.price <= maxPrice;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "newest") return b.id - a.id;
      return a.id - b.id;
    });
  }, [activeCategory, maxPrice, query, sortBy]);

  const cartCount = cart.reduce((total, line) => total + line.quantity, 0);
  const cartSubtotal = cart.reduce((total, line) => {
    const product = products.find((item) => item.id === line.productId);
    return total + (product?.price ?? 0) * line.quantity;
  }, 0);

  const openQuickView = (product: Product) => {
    setQuickView(product);
    setSelectedSize(product.sizes[0] ?? "");
  };

  async function exploreAllCategories() {
    if (showAllCategories) {
      setShowAllCategories(false);
      setAllCategories(categories);
      return;
    }

    setShowAllCategories(true);
    setCategoriesLoading(true);
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("id,name")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;

      if (data?.length) {
        setAllCategories(
          data.map((item) => ({
            id: item.id,
            name: item.name,
            image:
              categories.find((category) => category.name.toLowerCase() === item.name.toLowerCase())
                ?.image,
          })),
        );
      }
    } catch (error) {
      console.error("Could not load all categories.", error);
    } finally {
      setCategoriesLoading(false);
    }
  }

  const addToCart = (product: Product, size: string) => {
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id && line.size === size);
      return existing
        ? current.map((line) =>
            line.productId === product.id && line.size === size
              ? { ...line, quantity: line.quantity + 1 }
              : line,
          )
        : [...current, { productId: product.id, size, quantity: 1 }];
    });
    setQuickView(null);
    setDrawer("cart");
  };

  const changeQuantity = (productId: number, size: string, amount: number) => {
    setCart((current) =>
      current
        .map((line) =>
          line.productId === productId && line.size === size
            ? { ...line, quantity: line.quantity + amount }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  };

  const toggleWishlist = (id: number) => {
    setWishlist((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const searchResults = products
    .filter((product) =>
      `${product.name} ${product.brand} ${product.category}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .slice(0, 4);

  return (
    <main className="storefront min-h-screen bg-white text-[#071b3b]">
      <div className="promo-bar">
        <span>
          <Truck /> Complimentary Shipping on Orders Over ₹2,500
        </span>
        <i />
        <span>
          <Gift /> First Order: Get 10% Off – Use Code: FIRST10
        </span>
        <i />
        <span>
          <RefreshCw /> Easy 7-Day Returns
        </span>
      </div>

      <header className="store-header sticky top-0 z-40 border-b border-[#e9edf3] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1500px] items-center gap-5 px-4 py-3 sm:px-8">
          <button
            className="lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <BrandLogo className="shrink-0" />

          <nav className="hidden items-center gap-6 pl-4 text-[12px] font-semibold xl:flex">
            {[...categoryNames, "Sale"].map((item) => (
              <button
                key={item}
                onClick={() => {
                  setActiveCategory(item === "Sale" ? "All" : item);
                  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                }}
                className={
                  item === "Sale"
                    ? "rounded-full bg-[#e5efff] px-3 py-1.5 text-[#064a9e]"
                    : "transition-colors hover:text-[#1760b5]"
                }
              >
                {item}
              </button>
            ))}
          </nav>
          <a
            href="/shop"
            className="hidden rounded-full border border-[#d9e0ea] px-3 py-1.5 text-[11px] font-semibold text-[#082b5d] xl:block"
          >
            Marketplace
          </a>

          <div className="relative ml-auto hidden max-w-xl flex-1 md:block">
            <div className="flex items-center rounded-full border border-[#d9e0ea] bg-white focus-within:border-[#245a9e]">
              <Search className="ml-4 size-4 shrink-0 text-[#77736a]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setSearchFocused(false);
                    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                placeholder="Search styles, labels and more"
                className="h-11 w-full bg-transparent px-3 text-xs outline-none placeholder:text-[#8c8981]"
              />
              {query && (
                <button onClick={() => setQuery("")} className="mr-3" aria-label="Clear search">
                  <X className="size-4 text-[#77736a]" />
                </button>
              )}
            </div>
            {searchFocused && query && (
              <div className="absolute left-0 right-0 top-full z-50 border border-t-0 border-[#dedbd3] bg-white p-2 shadow-xl">
                {searchResults.length ? (
                  searchResults.map((product) => (
                    <button
                      key={product.id}
                      onMouseDown={() => {
                        setQuery(product.name);
                        document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="flex w-full items-center gap-3 p-2 text-left hover:bg-[#f7f5f0]"
                    >
                      <img src={product.image} alt="" className="size-10 object-contain" />
                      <span>
                        <span className="block text-xs font-medium">{product.name}</span>
                        <span className="mt-1 block text-[10px] text-[#77736a]">
                          {product.brand}
                        </span>
                      </span>
                      <span className="ml-auto text-xs">{money(product.price)}</span>
                    </button>
                  ))
                ) : (
                  <p className="p-3 text-xs text-[#77736a]">No matching styles yet.</p>
                )}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-4 sm:gap-5 md:ml-0">
            <button
              className="block"
              aria-label="Account"
              onClick={() => window.location.assign("/auth")}
            >
              <UserRound className="size-[19px]" />
            </button>
            <button
              onClick={() => setDrawer("wishlist")}
              className="relative"
              aria-label={`Wishlist, ${wishlist.length} items`}
            >
              <Heart className="size-[19px]" />
              {wishlist.length > 0 && (
                <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-[#1d2924] text-[9px] text-white">
                  {wishlist.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setDrawer("cart")}
              className="relative"
              aria-label={`Shopping bag, ${cartCount} items`}
            >
              <ShoppingBag className="size-[19px]" />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-[#1d2924] text-[9px] text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
        <div className="flex gap-5 overflow-x-auto border-t border-[#eef1f5] px-4 py-2.5 text-[10px] font-medium md:hidden">
          {filters.map((item) => (
            <button
              key={item}
              onClick={() => {
                setActiveCategory(item);
                document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`shrink-0 ${activeCategory === item ? "text-[#7e644a]" : "text-[#68665f]"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-[#faf9f6] p-6 lg:hidden">
          <div className="flex items-center justify-between">
            <BrandLogo />
            <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <nav className="mt-10 flex flex-col gap-6 font-serif text-3xl">
            {filters.map((item) => (
              <button
                key={item}
                className="text-left"
                onClick={() => {
                  setActiveCategory(item);
                  setMobileMenuOpen(false);
                  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {item}
              </button>
            ))}
          </nav>
          <div className="mt-12 border-t border-[#e9e6df] pt-5 text-xs text-[#77736a]">
            Complimentary shipping over ₹2,500 · Easy 7-day returns
          </div>
        </div>
      )}

      <section className="hero relative mx-auto max-w-[1500px] overflow-hidden">
        <div className="relative h-[390px] sm:h-[440px] lg:h-[470px]">
          <img
            src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2000&q=90"
            alt="The new season, considered"
            className="absolute inset-0 size-full object-cover object-[center_38%]"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#c4dcf6]/90 via-[#c4dcf6]/50 to-transparent" />
          <div className="relative flex h-full items-center px-6 text-[#071b3b] sm:px-12 lg:px-20">
            <div className="max-w-xl">
              <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold tracking-[0.26em] sm:text-xs">
                THE NEW SEASON EDIT
              </div>
              <h1 className="font-serif text-5xl leading-[0.96] sm:text-6xl lg:text-[68px]">
                Get dressed
                <br />
                <span className="italic">your way.</span>
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-5 sm:text-base">
                Discover independent labels and timeless pieces, thoughtfully brought together.
              </p>
              <a
                href="/shop"
                className="mt-5 inline-flex items-center gap-3 rounded-xl bg-[#082b5d] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#124a91]"
              >
                Shop New Arrivals <ArrowRight className="size-4" />
              </a>
            </div>
          </div>
          <div className="absolute bottom-5 right-5 flex items-center gap-2 text-[10px] text-white sm:bottom-8 sm:right-8">
            <span className="h-px w-8 bg-white" /> 01 <span className="text-white/60">/ 03</span>
          </div>
        </div>
      </section>

      <section className="benefit-wrap relative z-10 mx-auto -mt-3 max-w-[1400px] px-4">
        <div className="mx-auto grid grid-cols-2 divide-x divide-[#cdd6e3] rounded-2xl border border-[#e3e9f2] bg-white/95 px-3 shadow-sm sm:grid-cols-4 sm:px-5">
          <div className="flex items-center justify-center gap-3 py-4">
            <Truck className="size-5 text-[#596b5f]" />
            <div>
              <p className="text-[11px] font-semibold">Complimentary delivery</p>
              <p className="mt-1 text-[10px] text-[#77736a]">On orders over ₹2,500</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 py-4">
            <ShieldCheck className="size-5 text-[#596b5f]" />
            <div>
              <p className="text-[11px] font-semibold">Authentic & Curated</p>
              <p className="mt-1 text-[10px] text-[#77736a]">Handpicked brands</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 py-4">
            <RefreshCw className="size-5 text-[#082b5d]" />
            <div>
              <p className="text-[11px] font-semibold">Easy 7-day returns</p>
              <p className="mt-1 text-[10px] text-[#77736a]">Hassle-free & quick</p>
            </div>
          </div>
          <div className="hidden items-center justify-center gap-3 py-4 sm:flex">
            <Gift className="size-5 text-[#082b5d]" />
            <div>
              <p className="text-[11px] font-semibold">Exclusive Offers</p>
              <p className="mt-1 text-[10px] text-[#77736a]">Member-only deals</p>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-[1500px] px-4 py-8 sm:px-7 sm:py-10">
        <div className="mb-7 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl">Shop by Category</h2>
          </div>
          <button
            onClick={() => void exploreAllCategories()}
            className="flex items-center gap-2 pb-1 text-[10px] font-semibold"
          >
            {showAllCategories ? "Show Fewer Categories" : "Explore All Categories"}
            <ArrowRight
              className={`size-3.5 transition-transform ${showAllCategories ? "rotate-90" : ""}`}
            />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 lg:gap-2.5">
          {allCategories.map((category) => {
            const tile = (
              <div className="relative aspect-[1/1.08] overflow-hidden rounded-xl bg-[#ebe8e1]">
                {category.image && (
                  <img
                    src={category.image}
                    alt={category.name}
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white sm:bottom-4 sm:left-4">
                  <span className="font-serif text-xl sm:text-2xl">{category.name}</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            );
            return category.id ? (
              <Link
                key={category.id}
                to="/shop"
                search={{ category: category.id }}
                className="group text-left"
              >
                {tile}
              </Link>
            ) : (
              <button
                key={category.name}
                className="group text-left"
                onClick={() => {
                  setQuery("");
                  setMaxPrice(10000);
                  setActiveCategory(category.name);
                  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {tile}
              </button>
            );
          })}
        </div>
        {categoriesLoading && (
          <p className="mt-3 text-xs text-[#77736a]" role="status">
            Loading all categories…
          </p>
        )}
      </section>

      <section className="new-arrivals mx-auto grid max-w-[1500px] gap-4 px-4 pb-8 sm:grid-cols-[220px_1fr] sm:px-7">
        <div className="flex flex-col justify-center px-2 py-2">
          <p className="text-[9px] font-semibold tracking-[0.24em]">FRESH DROPS</p>
          <h2 className="mt-2 font-serif text-3xl leading-[0.98] sm:text-4xl">
            New
            <br />
            <em>Arrivals</em>
          </h2>
          <p className="mt-2 text-xs leading-5">
            The latest styles, right here.
            <br />
            Discover what’s new this season.
          </p>
          <a
            href="/shop"
            className="mt-3 inline-flex w-fit items-center gap-2 rounded-full bg-[#082b5d] px-4 py-2 text-[11px] font-semibold text-white"
          >
            Shop the Collection <ArrowRight className="size-3.5" />
          </a>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[products[1], products[5], products[4]]
            .filter((product): product is Product => Boolean(product))
            .map((product) => (
              <button
                key={product.id}
                onClick={() => openQuickView(product)}
                className="overflow-hidden rounded-xl bg-[#eaf0f7]"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  className="aspect-[1.25/1] size-full object-contain transition-transform duration-500 hover:scale-105"
                />
              </button>
            ))}
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16" id="shop">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-7">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl">
                {query ? `Results for “${query}”` : "Pieces worth keeping"}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilterOpen((open) => !open)}
                className={`flex h-10 items-center gap-2 border px-3 text-[10px] font-semibold sm:hidden ${filterOpen ? "border-[#26382f] bg-[#26382f] text-white" : "border-[#dedbd3]"}`}
              >
                <SlidersHorizontal className="size-3.5" /> FILTER
              </button>
              <label className="sort-pill flex h-9 items-center gap-2 border border-[#dedbd3] px-3">
                <ArrowDownUp className="size-3.5 text-[#77736a]" />
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="bg-transparent text-[10px] font-medium outline-none"
                  aria-label="Sort products"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="rating">Top rated</option>
                </select>
              </label>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-1 lg:gap-8">
            <aside className={`${filterOpen ? "block" : "hidden"} lg:hidden`}>
              <div className="border-y border-[#e9e6df] py-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[10px] font-semibold tracking-[0.1em]">CATEGORY</h3>
                  <ChevronDown className="size-3.5" />
                </div>
                <div className="space-y-2.5">
                  {filters.map((item) => (
                    <label
                      key={item}
                      className="flex cursor-pointer items-center gap-2.5 text-[11px]"
                    >
                      <input
                        type="radio"
                        name="category"
                        checked={activeCategory === item}
                        onChange={() => setActiveCategory(item)}
                        className="accent-[#26382f]"
                      />
                      {item}
                      <span className="ml-auto text-[10px] text-[#99958d]">
                        {item === "All"
                          ? products.length
                          : products.filter((product) => product.category === item).length}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="border-b border-[#e9e6df] py-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[10px] font-semibold tracking-[0.1em]">PRICE</h3>
                  <span className="text-[10px] text-[#77736a]">Up to {money(maxPrice)}</span>
                </div>
                <input
                  type="range"
                  min="1500"
                  max="10000"
                  step="500"
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(Number(event.target.value))}
                  className="w-full accent-[#26382f]"
                  aria-label="Maximum price"
                />
                <div className="mt-1 flex justify-between text-[9px] text-[#99958d]">
                  <span>₹1,500</span>
                  <span>₹10,000+</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveCategory("All");
                  setMaxPrice(10000);
                  setQuery("");
                }}
                className="mt-4 text-[10px] font-semibold underline underline-offset-4"
              >
                CLEAR ALL FILTERS
              </button>
            </aside>

            <div>
              {visibleProducts.length ? (
                <div className="product-grid grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-3 xl:grid-cols-5">
                  {visibleProducts.map((product) => {
                    const isWishlisted = wishlist.includes(product.id);
                    return (
                      <article key={product.id} className="group min-w-0">
                        <div className="relative aspect-[1/1] overflow-hidden rounded-xl bg-[#f1eee8]">
                          <button
                            className="size-full"
                            onClick={() => openQuickView(product)}
                            aria-label={`Quick view ${product.name}`}
                          >
                            <img
                              src={product.image}
                              alt={product.name}
                              loading="lazy"
                              className="size-full object-contain transition-transform duration-700 group-hover:scale-[1.035]"
                            />
                          </button>
                          {product.badge && (
                            <span className="absolute left-2 top-2 bg-[#faf9f6] px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.08em] sm:left-3 sm:top-3">
                              {product.badge}
                            </span>
                          )}
                          <button
                            onClick={() => toggleWishlist(product.id)}
                            className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/95 sm:right-3 sm:top-3"
                            aria-label={`${isWishlisted ? "Remove from" : "Add to"} wishlist: ${product.name}`}
                          >
                            <Heart
                              className={`size-4 ${isWishlisted ? "fill-[#9a564d] text-[#9a564d]" : ""}`}
                            />
                          </button>
                          <button
                            onClick={() => openQuickView(product)}
                            className="absolute bottom-0 left-0 right-0 hidden translate-y-full bg-white/95 py-3 text-[9px] font-semibold tracking-[0.12em] transition-transform group-hover:translate-y-0 sm:block"
                          >
                            QUICK ADD
                          </button>
                        </div>
                        <button
                          onClick={() => openQuickView(product)}
                          className="block w-full pt-3 text-left"
                        >
                          <span className="block text-[9px] font-semibold tracking-[0.13em] text-[#69665e]">
                            {product.brand}
                          </span>
                          <span className="mt-1 block truncate text-[12px] sm:text-[13px]">
                            {product.name}
                          </span>
                        </button>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[12px] font-semibold">{money(product.price)}</span>
                          {product.originalPrice && (
                            <>
                              <span className="text-[10px] text-[#99958d] line-through">
                                {money(product.originalPrice)}
                              </span>
                              <span className="text-[9px] font-semibold text-[#9b654d]">
                                {Math.round((1 - product.price / product.originalPrice) * 100)}% off
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-[9px] text-[#6d6a63]">
                          <Star className="size-3 fill-[#b18a4d] text-[#b18a4d]" />
                          <span className="font-medium text-[#302f2b]">{product.rating}</span>
                          <span>({product.reviews})</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center border border-dashed border-[#d8d4cb] text-center">
                  <Search className="size-6 text-[#88847b]" />
                  <p className="mt-3 font-serif text-xl">No styles found</p>
                  <p className="mt-1 text-xs text-[#77736a]">
                    Try changing your search or filters.
                  </p>
                  <button
                    onClick={() => {
                      setActiveCategory("All");
                      setMaxPrice(10000);
                      setQuery("");
                    }}
                    className="mt-4 text-[10px] font-semibold underline underline-offset-4"
                  >
                    CLEAR FILTERS
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="editorial mx-auto grid max-w-[1500px] gap-3 px-4 py-5 sm:grid-cols-2 sm:px-7">
        <a
          href="#shop"
          className="group relative min-h-[150px] overflow-hidden rounded-xl sm:min-h-[180px]"
        >
          <img
            src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=85"
            alt="The city summer edit"
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#c8dcf2]/95 via-[#c8dcf2]/60 to-transparent" />
          <div className="absolute bottom-5 left-6 text-[#071b3b] sm:bottom-6 sm:left-8">
            <p className="text-[9px] font-semibold tracking-[0.2em]">THE WOMEN'S EDIT</p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl">City in Bloom</h2>
            <span className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold">
              EXPLORE THE EDIT <ArrowRight className="size-3.5" />
            </span>
          </div>
        </a>
        <a
          href="#shop"
          className="group relative min-h-[150px] overflow-hidden rounded-xl sm:min-h-[180px]"
        >
          <img
            src="https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1200&q=85"
            alt="Modern occasionwear"
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#dbe5f1]/95 via-[#dbe5f1]/55 to-transparent" />
          <div className="absolute bottom-5 left-6 text-[#071b3b] sm:bottom-6 sm:left-8">
            <p className="text-[9px] font-semibold tracking-[0.2em]">THE MEN’S EDIT</p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">After hours</h2>
            <span className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold">
              FIND YOUR LOOK <ArrowRight className="size-3.5" />
            </span>
          </div>
        </a>
      </section>

      <section className="border-y border-[#e4e0d7] bg-[#f0ede6]">
        <div className="mx-auto flex max-w-[1300px] flex-col items-center justify-between gap-5 px-5 py-10 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-[9px] font-semibold tracking-[0.22em]">THE STYLE LETTER</p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl">Good things, occasionally.</h2>
            <p className="mt-1 text-[11px] text-[#77736a]">
              New finds, thoughtful edits and first dibs.
            </p>
          </div>
          <form
            className="w-full max-w-md border-b border-[#5b584f] text-left"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              if (form.reportValidity()) {
                form.reset();
                window.alert("Thanks for your interest in the Saraworld Style Letter.");
              }
            }}
          >
            <label htmlFor="style-letter-email" className="block pt-2 text-[10px] font-semibold">
              Email address <span className="text-rose-600">*</span>
            </label>
            <div className="flex">
              <input
                id="style-letter-email"
                type="email"
                required
                placeholder="Your email address"
                className="w-full bg-transparent py-3 text-xs outline-none placeholder:text-[#77736a]"
              />
              <button className="px-2" type="submit" aria-label="Sign up">
                <ArrowRight className="size-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      <footer className="bg-[#1d2924] px-5 py-10 text-white sm:px-8">
        <div className="mx-auto grid max-w-[1300px] gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo light />
            <p className="mt-3 max-w-xs text-[11px] leading-5 text-white/65">
              A considered collection of independent labels, emerging designers and pieces to make
              your own.
            </p>
          </div>
          <div>
            <h3 className="text-[10px] font-semibold tracking-[0.14em]">DISCOVER</h3>
            <div className="mt-3 flex flex-col gap-2 text-[11px] text-white/65">
              <a href="#shop">New arrivals</a>
              <a href="#shop">Best sellers</a>
              <a href="#categories">Shop all categories</a>
            </div>
          </div>
          <div>
            <h3 className="text-[10px] font-semibold tracking-[0.14em]">NEED A HAND?</h3>
            <div className="mt-3 flex flex-col gap-2 text-[11px] text-white/65">
              <Link to="/shipping-policy">Shipping policy</Link>
              <a href="#footer">Contact us</a>
              <a href="#footer">FAQs</a>
            </div>
          </div>
          <div id="footer">
            <h3 className="text-[10px] font-semibold tracking-[0.14em]">REGISTERED BUSINESS</h3>
            <p className="mt-3 text-[11px] leading-5 text-white/65">
              SARA WORLD IMPEX PRIVATE LIMITED
              <br />
              GSTIN: 27ABMCS4547G1ZY
              <br />
              3rd Floor, Office No. B-305, Plot No. 9, Sector 17 Vashi, Raikar Bhavan, Navi Mumbai,
              Thane, Maharashtra 400703, India.
            </p>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-[1300px] border-t border-white/15 pt-5 text-[9px] text-white/45">
          <nav
            aria-label="Store policies"
            className="mb-4 flex flex-wrap gap-x-5 gap-y-3 text-[10px] text-white/65"
          >
            {policyLinks.map((item) => (
              <Link key={item.to} to={item.to} className="hover:text-white hover:underline">
                {item.title}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col justify-between gap-2 sm:flex-row">
            <span>© 2026 Saraworld</span>
            <span>Designed for more considered wardrobes.</span>
          </div>
        </div>
      </footer>

      {drawer && (
        <div className="fixed inset-0 z-[70]">
          <button
            className="absolute inset-0 bg-black/35"
            onClick={() => setDrawer(null)}
            aria-label="Close panel"
          />
          <aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-md flex-col bg-[#faf9f6] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e9e6df] px-5 py-4">
              <div>
                <h2 className="font-serif text-2xl">
                  {drawer === "cart" ? "Your bag" : "Your wishlist"}
                </h2>
                <p className="mt-1 text-[10px] text-[#77736a]">
                  {drawer === "cart"
                    ? `${cartCount} ${cartCount === 1 ? "item" : "items"}`
                    : `${wishlist.length} saved ${wishlist.length === 1 ? "style" : "styles"}`}
                </p>
              </div>
              <button onClick={() => setDrawer(null)} aria-label="Close panel">
                <X className="size-5" />
              </button>
            </div>
            {drawer === "cart" ? (
              <>
                <div className="flex-1 overflow-y-auto px-5">
                  {cart.length ? (
                    <div className="divide-y divide-[#e9e6df]">
                      {cart.map((line) => {
                        const product = products.find((item) => item.id === line.productId);
                        if (!product) return null;
                        return (
                          <div key={`${line.productId}-${line.size}`} className="flex gap-4 py-5">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-32 w-24 object-contain"
                            />
                            <div className="flex min-w-0 flex-1 flex-col">
                              <p className="text-[9px] font-semibold tracking-[0.12em] text-[#77736a]">
                                {product.brand}
                              </p>
                              <p className="mt-1 text-xs">{product.name}</p>
                              <p className="mt-2 text-[10px] text-[#77736a]">Size: {line.size}</p>
                              <div className="mt-auto flex items-center justify-between">
                                <div className="flex items-center border border-[#dedbd3]">
                                  <button
                                    className="p-2"
                                    onClick={() => changeQuantity(product.id, line.size, -1)}
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus className="size-3" />
                                  </button>
                                  <span className="min-w-6 text-center text-[10px]">
                                    {line.quantity}
                                  </span>
                                  <button
                                    className="p-2"
                                    onClick={() => changeQuantity(product.id, line.size, 1)}
                                    aria-label="Increase quantity"
                                  >
                                    <Plus className="size-3" />
                                  </button>
                                </div>
                                <span className="text-xs font-semibold">
                                  {money(product.price * line.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <ShoppingBag className="size-8 text-[#88847b]" />
                      <h3 className="mt-4 font-serif text-2xl">Your bag is taking a breather</h3>
                      <p className="mt-2 text-xs text-[#77736a]">
                        Find something you love and it’ll be here.
                      </p>
                      <button
                        onClick={() => setDrawer(null)}
                        className="mt-5 bg-[#26382f] px-5 py-3 text-[10px] font-semibold text-white"
                      >
                        CONTINUE EXPLORING
                      </button>
                    </div>
                  )}
                </div>
                {cart.length > 0 && (
                  <div className="border-t border-[#e9e6df] bg-white px-5 py-5">
                    <div className="flex justify-between text-xs">
                      <span>Subtotal</span>
                      <span className="font-semibold">{money(cartSubtotal)}</span>
                    </div>
                    <p className="mt-2 text-[10px] text-[#77736a]">
                      Shipping and taxes calculated at checkout.
                    </p>
                    <button
                      disabled
                      className="mt-4 w-full cursor-not-allowed bg-[#26382f] py-3.5 text-[10px] font-semibold tracking-[0.1em] text-white opacity-70"
                    >
                      CHECKOUT COMING SOON
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 overflow-y-auto px-5">
                {wishlist.length ? (
                  <div className="divide-y divide-[#e9e6df]">
                    {wishlist.map((id) => {
                      const product = products.find((item) => item.id === id);
                      if (!product) return null;
                      return (
                        <div key={id} className="flex gap-4 py-5">
                          <button
                            onClick={() => {
                              setDrawer(null);
                              openQuickView(product);
                            }}
                          >
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-32 w-24 object-contain"
                            />
                          </button>
                          <div className="flex flex-1 flex-col">
                            <p className="text-[9px] font-semibold tracking-[0.12em] text-[#77736a]">
                              {product.brand}
                            </p>
                            <p className="mt-1 text-xs">{product.name}</p>
                            <p className="mt-2 text-xs font-semibold">{money(product.price)}</p>
                            <div className="mt-auto flex gap-4 text-[9px] font-semibold">
                              <button
                                onClick={() => {
                                  setDrawer(null);
                                  openQuickView(product);
                                }}
                              >
                                QUICK ADD
                              </button>
                              <button
                                onClick={() => toggleWishlist(product.id)}
                                className="text-[#77736a]"
                              >
                                REMOVE
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <Heart className="size-8 text-[#88847b]" />
                    <h3 className="mt-4 font-serif text-2xl">Keep the good ones close</h3>
                    <p className="mt-2 text-xs text-[#77736a]">
                      Tap the heart on a style to save it here.
                    </p>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {quickView && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4">
          <section className="relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-[#faf9f6] sm:grid-cols-2">
            <button
              onClick={() => setQuickView(null)}
              className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-white"
              aria-label="Close quick view"
            >
              <X className="size-4" />
            </button>
            <img
              src={quickView.image}
              alt={quickView.name}
              className="h-72 w-full object-contain sm:h-full sm:min-h-[480px]"
            />
            <div className="flex flex-col p-5 sm:p-8">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#77736a]">
                {quickView.brand}
              </p>
              <h2 className="mt-2 font-serif text-3xl">{quickView.name}</h2>
              <div className="mt-3 flex items-center gap-1 text-[10px]">
                <Star className="size-3.5 fill-[#b18a4d] text-[#b18a4d]" />
                <span className="font-semibold">{quickView.rating}</span>
                <span className="text-[#77736a]">({quickView.reviews} reviews)</span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="text-lg font-semibold">{money(quickView.price)}</span>
                {quickView.originalPrice && (
                  <>
                    <span className="text-sm text-[#99958d] line-through">
                      {money(quickView.originalPrice)}
                    </span>
                    <span className="text-[10px] font-semibold text-[#9b654d]">
                      {Math.round((1 - quickView.price / quickView.originalPrice) * 100)}% off
                    </span>
                  </>
                )}
              </div>
              <div className="mt-7">
                <div className="mb-3 flex justify-between text-[10px]">
                  <span className="font-semibold">SELECT SIZE</span>
                  <button className="underline underline-offset-4">Size guide</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {quickView.sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-11 border px-3 py-2.5 text-[10px] ${selectedSize === size ? "border-[#26382f] bg-[#26382f] text-white" : "border-[#dedbd3]"}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-6">
                <p className="mb-3 text-[10px] font-semibold">AVAILABLE COLOURS</p>
                <div className="flex gap-2">
                  {quickView.colors.map((color) => (
                    <span
                      key={color}
                      className="size-6 rounded-full border border-black/15"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              <button
                onClick={() => addToCart(quickView, selectedSize)}
                disabled={!selectedSize}
                className="mt-8 flex items-center justify-center gap-2 bg-[#26382f] py-4 text-[10px] font-semibold tracking-[0.12em] text-white disabled:opacity-50"
              >
                <ShoppingBag className="size-4" /> ADD TO BAG
              </button>
              <button
                onClick={() => toggleWishlist(quickView.id)}
                className="mt-3 flex items-center justify-center gap-2 border border-[#dedbd3] py-3 text-[10px] font-semibold"
              >
                <Heart
                  className={`size-4 ${wishlist.includes(quickView.id) ? "fill-[#9a564d] text-[#9a564d]" : ""}`}
                />
                {wishlist.includes(quickView.id) ? "SAVED TO WISHLIST" : "SAVE TO WISHLIST"}
              </button>
              <div className="mt-6 space-y-2 border-t border-[#e9e6df] pt-4 text-[10px] text-[#68665f]">
                <p className="flex items-center gap-2">
                  <Truck className="size-3.5" /> Complimentary shipping over ₹2,500
                </p>
                <p className="flex items-center gap-2">
                  <Check className="size-3.5" /> Easy 7-day returns
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

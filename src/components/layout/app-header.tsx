"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { Link } from "next-view-transitions";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Search, ShoppingCart, ArrowRight } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";
import { FreshlyLogo } from "@/components/shared/freshly-logo";
import { ProfileDropdown } from "./profile-dropdown";
import { GlobalSearchDialog } from "@/components/features/catalog/global-search-dialog";

const subscribeCart = (onChange: () => void) =>
  useCartStore.subscribe(onChange);
const getCartCountSnapshot = () => useCartStore.getState().totalItems();
const getServerZero = () => 0;

const SHOP_DROPDOWN_ITEMS = [
  { label: "Ikan & Seafood", href: "/products?category=seafood" },
  { label: "Daging & Unggas", href: "/products?category=meats" },
  { label: "Sayuran Segar", href: "/products?category=vegetables" },
  { label: "Makanan Beku Siap Saji", href: "/products?category=frozen-meals" },
  { label: "Kebutuhan Sehat", href: "/products?category=healthy-essentials" },
  { label: "Dessert & Buah Beku", href: "/products?category=desserts" },
] as const;

export function AppHeader() {
  const user = useAuthStore((s) => s.user);
  const { toggleCart } = useUiStore();
  const pathname = usePathname();
  const router = useRouter();

  const [searchOpen, setSearchOpen] = useState(false);
  const [inlineQuery, setInlineQuery] = useState("");
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const shopMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        shopMenuRef.current &&
        !shopMenuRef.current.contains(e.target as Node)
      ) {
        setShopDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const cartCount = useSyncExternalStore(
    subscribeCart,
    getCartCountSnapshot,
    getServerZero
  );

  const handleInlineSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inlineQuery.trim();
    if (!trimmed) {
      setSearchOpen(true);
      return;
    }
    router.push(`/products?q=${encodeURIComponent(trimmed)}`);
  };

  const isHome = pathname === "/";
  const isShop = pathname?.startsWith("/products");
  const isAbout = pathname?.startsWith("/about");
  const isTrack = pathname?.startsWith("/track-order");
  const isHelp = pathname?.startsWith("/contact");
  const isAdmin = pathname?.startsWith("/admin");

  const isTransparentHeroNav = isHome && !scrolled;

  return (
    <nav
      className={`fixed w-full z-50 top-0 left-0 transition-all duration-300 ${
        isTransparentHeroNav
          ? "bg-transparent border-b border-transparent"
          : "bg-[#F8FAF5]/92 dark:bg-zinc-900/92 backdrop-blur-md border-b border-[#E6EDE2]/80 dark:border-gray-800 shadow-[0_2px_12px_rgba(24,52,29,0.04)]"
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-[82px] gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex-shrink-0 flex items-center"
            onClick={(e) => {
              if (pathname === "/") {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            <FreshlyLogo size="md" />
          </Link>

          {/* Center Desktop Navigation */}
          <div className="hidden md:flex items-center gap-3 lg:gap-6">
            <Link
              href="/"
              onClick={(e) => {
                if (pathname === "/") {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={`px-5 py-2 rounded-xl text-[14.5px] transition-colors ${
                isHome
                  ? "bg-[#E0EED7] text-[#1D4E25] font-semibold"
                  : "text-[#3E4C42] hover:text-[#162019] hover:bg-white/60 font-medium"
              }`}
            >
              Home
            </Link>

            {/* Shop Dropdown */}
            <div className="relative" ref={shopMenuRef}>
              <button
                type="button"
                onClick={() => setShopDropdownOpen((prev) => !prev)}
                aria-expanded={shopDropdownOpen}
                aria-haspopup="true"
                className={`px-3.5 py-2 rounded-xl text-[14.5px] inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  isShop
                    ? "bg-[#E0EED7] text-[#1D4E25] font-semibold"
                    : "text-[#3E4C42] hover:text-[#162019] hover:bg-white/60 font-medium"
                }`}
              >
                Shop
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#5D6B60] transition-transform duration-200 ${
                    shopDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {shopDropdownOpen && (
                <div className="absolute left-0 mt-2.5 w-60 rounded-2xl bg-white shadow-[0_14px_36px_rgba(20,45,25,0.12)] border border-[#E6EDE2] py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7A8A7E]">
                    Kategori Produk
                  </div>
                  {SHOP_DROPDOWN_ITEMS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setShopDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-sm text-[#2A382E] hover:bg-[#F2F7EE] hover:text-[#225429] transition-colors"
                    >
                      <span>{item.label}</span>
                    </Link>
                  ))}
                  <div className="my-1.5 border-t border-[#EDF2EA]" />
                  <Link
                    href="/products"
                    onClick={() => setShopDropdownOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-sm font-semibold text-[#225429] hover:bg-[#F2F7EE] transition-colors"
                  >
                    <span>Semua Produk</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/about"
              className={`px-3.5 py-2 rounded-xl text-[14.5px] transition-colors ${
                isAbout
                  ? "bg-[#E0EED7] text-[#1D4E25] font-semibold"
                  : "text-[#3E4C42] hover:text-[#162019] hover:bg-white/60 font-medium"
              }`}
            >
              About
            </Link>

            <Link
              href="/track-order"
              className={`px-3.5 py-2 rounded-xl text-[14.5px] transition-colors whitespace-nowrap ${
                isTrack
                  ? "bg-[#E0EED7] text-[#1D4E25] font-semibold"
                  : "text-[#3E4C42] hover:text-[#162019] hover:bg-white/60 font-medium"
              }`}
            >
              Track Order
            </Link>

            <Link
              href="/contact"
              className={`px-3.5 py-2 rounded-xl text-[14.5px] transition-colors ${
                isHelp
                  ? "bg-[#E0EED7] text-[#1D4E25] font-semibold"
                  : "text-[#3E4C42] hover:text-[#162019] hover:bg-white/60 font-medium"
              }`}
            >
              Help
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className={`px-3.5 py-2 rounded-xl text-[14.5px] transition-colors ${
                  isAdmin
                    ? "bg-[#E0EED7] text-[#1D4E25] font-semibold"
                    : "text-[#3E4C42] hover:text-[#162019] hover:bg-white/60 font-medium"
                }`}
              >
                Admin
              </Link>
            )}
          </div>

          {/* Right Actions: Inline Pill Search + Cart + User Profile */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Desktop Inline Pill Search */}
            <form
              onSubmit={handleInlineSearchSubmit}
              className="hidden lg:flex items-center w-[235px] xl:w-[265px] h-[42px] rounded-full bg-white/95 border border-white/80 shadow-[0_3px_14px_rgba(24,52,29,0.06)] px-4 focus-within:border-[#225429]/50 focus-within:ring-2 focus-within:ring-[#DCECD5] transition-all"
            >
              <input
                type="text"
                value={inlineQuery}
                onChange={(e) => setInlineQuery(e.target.value)}
                placeholder="Search fresh products..."
                aria-label="Search fresh products"
                className="flex-1 min-w-0 bg-transparent text-[13.5px] text-[#17211B] placeholder:text-[#98A49B] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Cari produk"
                className="ml-2 text-[#536157] hover:text-[#225429] transition-colors cursor-pointer shrink-0"
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={1.8} />
              </button>
            </form>

            {/* Mobile/Tablet Search Icon Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari produk"
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white/90 border border-[#E4ECE0] text-[#4D5A51] hover:text-[#225429] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" strokeWidth={2} />
            </button>

            {/* Cart Button with Red Badge */}
            <button
              type="button"
              onClick={toggleCart}
              aria-label="Open cart"
              className="relative flex items-center justify-center w-9 h-9 rounded-full text-[#1D2A21] hover:bg-white/60 hover:text-[#225429] transition-colors cursor-pointer"
            >
              <ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#DC3226] text-white text-[10.5px] font-bold flex items-center justify-center leading-none shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>

            {/* User Profile */}
            <ProfileDropdown />
          </div>
        </div>
      </div>

      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </nav>
  );
}

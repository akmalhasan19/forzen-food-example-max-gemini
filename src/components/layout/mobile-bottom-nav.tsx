"use client";

import { useSyncExternalStore } from "react";
import { Link } from "next-view-transitions";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/store/cart-store";
import { useUiStore } from "@/store/ui-store";

const navItems = [
    { label: "Home", href: "/", icon: "home" },
    { label: "Shop", href: "/products", icon: "store" },
    { label: "Wishlist", href: "/wishlist", icon: "favorite" },
    { label: "Cart", href: "/cart", icon: "shopping_cart", isCart: true },
    { label: "Profile", href: "/profile", icon: "person" },
];

const subscribeCart = (onChange: () => void) =>
    useCartStore.subscribe(onChange);
const getCartCountSnapshot = () => useCartStore.getState().totalItems();
const getServerZero = () => 0;

export function MobileBottomNav() {
    const pathname = usePathname();
    const { toggleCart } = useUiStore();

    const cartCount = useSyncExternalStore(
        subscribeCart,
        getCartCountSnapshot,
        getServerZero
    );

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-zinc-800 pb-safe md:hidden shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]">
            <div className="flex items-center justify-around h-16">
                {navItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));

                    // Use toggleCart for the Cart item to mimic header behavior if desired,
                    // but since href is /cart let's allow actual navigation if that's what the mobile sheet did.
                    // Let's stick to true navigation for simplicity unless they want a drawer on mobile too.
                    const isCart = item.isCart;

                    return (
                        <div key={item.label} className="relative flex-1">
                            {isCart ? (
                                <button
                                    onClick={toggleCart}
                                    className="w-full flex flex-col items-center justify-center gap-1 h-full text-gray-500 hover:text-primary dark:text-gray-400 py-1"
                                >
                                    <div className="relative">
                                        <span className="material-icons-round text-2xl">
                                            {item.icon}
                                        </span>
                                        {cartCount > 0 && (
                                            <span className="absolute -top-1 -right-2 bg-[#DA3427] text-white text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full border border-white dark:border-zinc-900">
                                                {cartCount}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-[10px] font-medium tracking-wide">
                                        {item.label}
                                    </span>
                                </button>
                            ) : (
                                <Link
                                    href={item.href}
                                    className={`w-full flex flex-col items-center justify-center gap-1 h-full py-1 ${isActive
                                        ? "text-[#225429] dark:text-[#7EC46B]"
                                        : "text-gray-500 hover:text-primary dark:text-gray-400"
                                        }`}
                                >
                                    <span className="material-icons-round text-2xl">
                                        {item.icon}
                                    </span>
                                    <span className={`relative text-[10px] tracking-wide ${isActive ? "font-bold" : "font-medium"}`}>
                                        <span className="relative z-10">{item.label}</span>
                                        {isActive && (
                                            <svg
                                                className="absolute w-[120%] h-2 -bottom-0.5 -left-[10%] -z-10 text-[#DCECD5]"
                                                preserveAspectRatio="none"
                                                viewBox="0 0 100 20"
                                            >
                                                <path
                                                    d="M0 15 Q 50 25 100 15"
                                                    fill="none"
                                                    opacity="0.6"
                                                    stroke="currentColor"
                                                    strokeWidth="12"
                                                />
                                            </svg>
                                        )}
                                    </span>
                                </Link>
                            )}
                        </div>
                    );
                })}
            </div>
        </nav>
    );
}

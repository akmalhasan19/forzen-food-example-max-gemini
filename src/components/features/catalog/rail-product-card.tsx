"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { StockBadge } from "@/components/shared/stock-badge";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { formatPrice } from "@/lib/utils/currency";
import { formatWeight } from "@/lib/utils/weight";
import type { Product } from "@/types/domain";

interface RailProductCardProps {
    product: Product;
    /** Optional badge text, e.g. "-20%", "Baru", "Promo" */
    badge?: string;
    /** Badge color variant */
    badgeVariant?: "discount" | "new" | "promo";
    /** Optional original price in cents for showing strikethrough */
    originalPriceCents?: number;
    /** Disable viewTransitionName when rendered in secondary/duplicate rails */
    enableViewTransition?: boolean;
}

export function RailProductCard({
    product,
    badge,
    badgeVariant = "discount",
    originalPriceCents,
    enableViewTransition = true,
}: RailProductCardProps) {
    const addItem = useCartStore((s) => s.addItem);
    const updateQty = useCartStore((s) => s.updateQty);
    const cartItems = useCartStore((s) => s.items);

    const cartItem = cartItems.find((i) => i.productId === product.id);
    const qty = cartItem?.qty ?? 0;
    const isInCart = qty > 0;

    const badgeColorMap = {
        discount: "bg-amber-500",
        new: "bg-emerald-500",
        promo: "bg-amber-500",
    };

    return (
        <article
            data-testid="rail-product-card"
            className="reveal-slide-up-child flex-none w-[240px] min-h-[380px] bg-white dark:bg-[var(--card)] rounded-3xl shadow-[0_4px_20px_-2px_rgba(0,77,64,0.08)] hover:shadow-[0_10px_25px_-5px_rgba(0,77,64,0.15)] hover:-translate-y-1 transition-all duration-300 snap-start group relative overflow-hidden border border-slate-100 dark:border-[var(--border)] flex flex-col"
        >
            <WishlistButton
                productId={product.id}
                productName={product.name}
                className="absolute top-3 right-3 z-20"
            />
            {/* Image Section */}
            <Link href={`/products/${product.slug}`}>
                <div className="h-[190px] w-full relative bg-gray-100 dark:bg-muted/30">
                    {badge && (
                        <span
                            className={`absolute top-3 left-3 ${badgeColorMap[badgeVariant]} text-white text-xs font-bold px-2.5 py-1 rounded-md z-10 font-display`}
                        >
                            {badge}
                        </span>
                    )}
                    <Image
                        src={product.imageUrl}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="240px"
                        style={
                            enableViewTransition
                                ? { viewTransitionName: `product-image-${product.id}` }
                                : undefined
                        }
                    />
                </div>
            </Link>

            {/* Info Section */}
            <div className="p-4 flex flex-col justify-between flex-1">
                <div className="space-y-1.5">
                    <Link href={`/products/${product.slug}`}>
                        <h3 className="font-display font-bold text-base text-foreground leading-tight line-clamp-2">
                            {product.name}
                        </h3>
                    </Link>
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-muted-foreground text-xs font-body">
                            {formatWeight(product.weightGrams)}
                        </p>
                        <StockBadge quantity={product.inventoryAvailable} />
                    </div>
                </div>

                <div className="flex items-end justify-between mt-3">
                    <div className="flex flex-col">
                        {originalPriceCents && (
                            <span className="text-xs text-muted-foreground line-through font-display">
                                {formatPrice(originalPriceCents)}
                            </span>
                        )}
                        <span className="font-display font-bold text-lg text-black dark:text-white">
                            {formatPrice(product.priceCents)}
                        </span>
                    </div>

                    {isInCart ? (
                        <div className="flex items-center gap-1.5">
                            <button
                                aria-label="Kurangi"
                                className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors active:scale-95"
                                onClick={() => updateQty(product.id, qty - 1)}
                            >
                                <Minus className="h-4 w-4" />
                            </button>
                            <span className="font-display font-bold text-sm w-5 text-center text-foreground">
                                {qty}
                            </span>
                            <button
                                aria-label="Tambah"
                                className="w-8 h-8 rounded-full bg-[#93C572] text-white hover:bg-green-700 flex items-center justify-center shadow-md transition-all active:scale-95 disabled:opacity-40"
                                onClick={() => addItem(product)}
                                disabled={product.inventoryAvailable <= qty}
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                    ) : (
                        <button
                            aria-label="Tambah"
                            className="group/btn w-10 h-10 rounded-full bg-[#93C572] text-white hover:bg-green-700 flex items-center justify-center shadow-md transition-all active:scale-95 disabled:opacity-40"
                            onClick={() => addItem(product)}
                            disabled={product.inventoryAvailable <= 0}
                        >
                            <Plus className="h-5 w-5 transition-transform group-hover/btn:rotate-90" />
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}

"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  productId: string;
  productName?: string;
  variant?: "icon" | "button";
  className?: string;
}

export function WishlistButton({
  productId,
  productName,
  variant = "icon",
  className,
}: WishlistButtonProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const active = isWishlisted(productId);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const nextState = await toggleWishlist(productId);
      const label = productName ? `"${productName}"` : "Produk";
      toast.success(
        nextState
          ? `${label} ditambahkan ke wishlist.`
          : `${label} dihapus dari wishlist.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memperbarui wishlist."
      );
    }
  };

  if (variant === "button") {
    return (
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={handleClick}
        aria-pressed={active}
        aria-label={active ? "Hapus dari wishlist" : "Tambah ke wishlist"}
        className={cn(
          "gap-2",
          active && "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100",
          className
        )}
      >
        <Heart
          className={cn(
            "h-5 w-5 transition-colors",
            active ? "fill-rose-500 text-rose-500" : "text-slate-600"
          )}
        />
        {active ? "Tersimpan di Wishlist" : "Simpan ke Wishlist"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? "Hapus dari wishlist" : "Tambah ke wishlist"}
      className={cn(
        "h-8 w-8 rounded-full bg-white/90 hover:bg-white shadow-sm border border-slate-200/80 flex items-center justify-center transition-transform active:scale-95 cursor-pointer",
        className
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4 transition-colors",
          active ? "fill-rose-500 text-rose-500" : "text-slate-600"
        )}
      />
    </button>
  );
}

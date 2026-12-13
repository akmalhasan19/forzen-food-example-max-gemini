import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { CartDrawer } from "@/components/features/cart/cart-drawer";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF5] dark:bg-zinc-900 text-[#162019] dark:text-gray-100 font-body transition-colors duration-300 selection:bg-[#DCECD5] selection:text-[#162019] pb-16 md:pb-0">
      <AppHeader />
      <MobileNav />
      <CartDrawer />

      <div className="flex-1">
        {children}
      </div>

      <AppFooter />
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Handshake, Heart, Leaf } from "lucide-react";
import { FreshlyLogo } from "@/components/shared/freshly-logo";

export function AppFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#F8FAF5] dark:bg-zinc-950 border-t border-[#E6EDE2] dark:border-zinc-800 pt-14 pb-10">
      {/* Subtle bottom-right fresh leaves accent matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden sm:block absolute bottom-0 right-0 w-56 md:w-72 h-44 md:h-52 opacity-90"
      >
        <Image
          src="/images/home/footer-leaves.jpg"
          alt=""
          fill
          sizes="288px"
          className="object-cover object-bottom-right mix-blend-multiply dark:opacity-20"
        />
      </div>

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-[#E5ECE1] dark:lg:divide-zinc-800">
          {/* Col 1: Brand & Social */}
          <div className="lg:pr-8 space-y-3">
            <Link href="/" className="inline-flex">
              <FreshlyLogo size="md" />
            </Link>
            <p className="text-[13px] text-[#5B695F] dark:text-zinc-400 leading-relaxed">
              Segar. Sehat. Dekat dengan Anda.
            </p>
            <div className="flex items-center gap-3.5 pt-2 text-[#2E3C32] dark:text-zinc-400">
              {/* Instagram */}
              <Link
                href="/contact"
                aria-label="Instagram Freshly"
                className="hover:text-[#225429] transition-colors"
              >
                <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </Link>
              {/* TikTok */}
              <Link
                href="/contact"
                aria-label="TikTok Freshly"
                className="hover:text-[#225429] transition-colors"
              >
                <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
              </Link>
              {/* YouTube */}
              <Link
                href="/about"
                aria-label="YouTube Freshly"
                className="hover:text-[#225429] transition-colors"
              >
                <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3z" fill="currentColor" />
                </svg>
              </Link>
              {/* Freshly Store / Community */}
              <Link
                href="/products"
                aria-label="Katalog Freshly"
                className="hover:text-[#225429] transition-colors"
              >
                <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8.5 12.5c1.5-2.5 4.5-3.5 7-3.5-1 3.5-3.5 5.5-7 5.5" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Col 2: Komitmen pada Kesegaran */}
          <div className="lg:px-8 space-y-2">
            <Leaf className="w-6 h-6 text-[#4A8A3C]" strokeWidth={1.6} />
            <h4 className="font-display font-bold text-[14px] text-[#17211B] dark:text-white leading-snug pt-0.5">
              Komitmen
              <br />
              pada Kesegaran
            </h4>
            <p className="text-[12.5px] text-[#66746A] dark:text-zinc-400 leading-relaxed">
              Kami selalu memilih produk terbaik untuk Anda.
            </p>
          </div>

          {/* Col 3: Untuk Hidup Lebih Sehat */}
          <div className="lg:px-8 space-y-2">
            <Heart className="w-6 h-6 text-[#4A8A3C]" strokeWidth={1.6} />
            <h4 className="font-display font-bold text-[14px] text-[#17211B] dark:text-white leading-snug pt-0.5">
              Untuk Hidup
              <br />
              Lebih Sehat
            </h4>
            <p className="text-[12.5px] text-[#66746A] dark:text-zinc-400 leading-relaxed">
              Karena kesehatan dimulai dari makanan yang baik.
            </p>
          </div>

          {/* Col 4: Bersama Petani Lokal */}
          <div className="lg:pl-8 space-y-2">
            <Handshake className="w-6 h-6 text-[#4A8A3C]" strokeWidth={1.6} />
            <h4 className="font-display font-bold text-[14px] text-[#17211B] dark:text-white leading-snug pt-0.5">
              Bersama Petani Lokal
            </h4>
            <p className="text-[12.5px] text-[#66746A] dark:text-zinc-400 leading-relaxed">
              Mendukung petani lokal untuk masa depan yang lebih baik.
            </p>
          </div>
        </div>

        {/* Subtle Utility Footer Bar */}
        <div className="mt-10 pt-6 border-t border-[#EAEFE6] dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 sm:pr-44 lg:pr-52 text-xs text-[#7B897F]">
          <p>&copy; {new Date().getFullYear()} Freshly. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/products" className="hover:text-[#225429] transition-colors">
              Shop
            </Link>
            <Link href="/about" className="hover:text-[#225429] transition-colors">
              About
            </Link>
            <Link href="/track-order" className="hover:text-[#225429] transition-colors">
              Track Order
            </Link>
            <Link href="/contact" className="hover:text-[#225429] transition-colors">
              Help &amp; FAQ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

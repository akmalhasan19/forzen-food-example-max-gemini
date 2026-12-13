import Link from "next/link";

export function AppFooter() {
  return (
    <footer className="bg-gray-50 dark:bg-black border-t border-gray-200 dark:border-gray-800 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-12 mb-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-6">
              <span className="material-icons-round text-3xl text-[#93C572]">
                eco
              </span>
              <span className="font-display font-bold text-2xl tracking-tight text-gray-900 dark:text-white">
                Cold<span className="text-[#93C572]">Fresh</span>
              </span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-6">
              Menyajikan makanan beku berkualitas premium dengan pengiriman
              rantai dingin. Segar sampai di rumah.
            </p>
            <div className="flex space-x-4">
              <Link
                aria-label="Hubungi kami via halaman kontak"
                className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                href="/contact"
              >
                <span className="material-icons-round">alternate_email</span>
              </Link>
              <Link
                aria-label="Jelajahi katalog"
                className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                href="/products"
              >
                <span className="material-icons-round">storefront</span>
              </Link>
            </div>
          </div>

          {/* Shop */}
          <div className="col-span-1">
            <h4 className="font-display font-bold text-lg text-gray-900 dark:text-white mb-6">
              Shop
            </h4>
            <ul className="space-y-4 text-gray-500 dark:text-gray-400 text-sm">
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/products"
                >
                  Semua Produk
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/products?category=meats"
                >
                  Daging &amp; Unggas
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/products?category=seafood"
                >
                  Seafood
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/products?category=vegetables"
                >
                  Sayuran &amp; Buah
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div className="col-span-1">
            <h4 className="font-display font-bold text-lg text-gray-900 dark:text-white mb-6">
              Company
            </h4>
            <ul className="space-y-4 text-gray-500 dark:text-gray-400 text-sm">
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/products?temp=frozen"
                >
                  Rantai Dingin
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/contact"
                >
                  Hubungi Kami
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/products?diet=halal"
                >
                  Produk Halal
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-[#93C572] transition-colors"
                  href="/contact#faq"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Cold-Chain Promise */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-display font-bold text-lg text-gray-900 dark:text-white mb-6">
              Standar Kesegaran
            </h4>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-4 leading-relaxed">
              Setiap pesanan dikemas dengan insulasi termal dan dikirim sesuai
              estimasi margin aman suhu beku -18°C.
            </p>
            <Link
              href="/products"
              className="inline-flex w-full items-center justify-center bg-black dark:bg-white text-white dark:text-black py-3 px-4 rounded-xl font-bold text-sm hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
            >
              Jelajahi Katalog
            </Link>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-xs">
            &copy; {new Date().getFullYear()} ColdFresh Inc. All rights
            reserved.
          </p>
          <div className="flex space-x-6 text-gray-400 text-xs">
            <Link
              className="hover:text-gray-900 dark:hover:text-white"
              href="/contact#faq"
            >
              Kebijakan Pengiriman
            </Link>
            <Link
              className="hover:text-gray-900 dark:hover:text-white"
              href="/contact"
            >
              Bantuan Pelanggan
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

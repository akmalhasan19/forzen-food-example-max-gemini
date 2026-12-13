import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Handshake,
  Heart,
  Leaf,
  ShieldCheck,
  Snowflake,
  Truck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Tentang Kami | Freshly",
  description:
    "Komitmen Freshly menghadirkan ikan, daging, sayuran, dan bahan makanan segar langsung dari petani dan nelayan lokal ke meja makan Anda.",
};

const PILLARS = [
  {
    icon: Leaf,
    title: "Komitmen pada Kesegaran",
    description:
      "Kami menyeleksi setiap tangkapan nelayan dan hasil panen petani pada hari yang sama agar nutrisi dan cita rasa alami tetap terjaga utuh.",
  },
  {
    icon: Heart,
    title: "Untuk Hidup Lebih Sehat",
    description:
      "Tanpa pengawet kimia, tanpa pewarna tambahan. Karena kesehatan keluarga dimulai dari bahan makanan segar yang jujur dan transparan.",
  },
  {
    icon: Handshake,
    title: "Bersama Petani Lokal",
    description:
      "Kemitraan langsung dengan lebih dari 120 petani, peternak, dan nelayan lokal membantu rantai pasok lebih adil dan berkelanjutan.",
  },
];

const COLD_CHAIN_STEPS = [
  {
    icon: Leaf,
    step: "01",
    title: "Dipetik & Dipilih Harian",
    desc: "Bahan segar dipanen dan dipilih langsung dari sumber terverifikasi setiap subuh.",
  },
  {
    icon: Snowflake,
    step: "02",
    title: "Kontrol Suhu Presisi",
    desc: "Disimpan dengan standar chiller 0–4°C dan deep-freeze -18°C menggunakan sistem FEFO.",
  },
  {
    icon: ShieldCheck,
    step: "03",
    title: "Kemasan Higienis & Vakum",
    desc: "Setiap potongan ikan dan daging dikemas vakum kedap udara untuk menjaga kesegaran maksimal.",
  },
  {
    icon: Truck,
    step: "04",
    title: "Pengiriman Cepat ke Rumah",
    desc: "Kurir rantai dingin terinsulasi mengantar pesanan tepat pada jadwal yang Anda pilih.",
  },
];

export default function AboutPage() {
  return (
    <main className="bg-[#F8FAF5] pt-28 pb-24">
      {/* Editorial Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F0DB] px-3.5 py-1 text-xs font-semibold text-[#225429]">
              <Leaf className="h-3.5 w-3.5" />
              Tentang Freshly
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#162019] leading-[1.12]">
              Segar dari Sumbernya,{" "}
              <span className="text-[#225429]">Dekat dengan Keluarga Anda.</span>
            </h1>
            <p className="text-base text-[#526056] leading-relaxed">
              Freshly hadir untuk memangkas rantai distribusi panjang bahan
              pangan segar. Dari salmon berkualitas, daging halal pilihan,
              hingga sayuran organik — semua kami hadirkan dengan teknologi
              rantai dingin transparan agar tiba di dapur Anda dalam kondisi
              terbaik.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-[#225429] hover:bg-[#193F1E] text-white px-7 py-3.5 text-sm font-semibold shadow-sm transition-colors"
              >
                Jelajahi Produk Segar
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/track-order"
                className="inline-flex items-center gap-2 rounded-full border border-[#C7D6C1] bg-white hover:bg-[#EFF5EC] text-[#1A2D1E] px-6 py-3.5 text-sm font-semibold transition-colors"
              >
                Lacak Pengiriman
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-[28px] overflow-hidden shadow-[0_16px_44px_rgba(24,52,29,0.1)] border border-[#E5EDE1] aspect-[16/11] bg-[#E8F1E4]">
              <Image
                src="/images/home/hero-fresh-spread.jpg"
                alt="Ikan, daging, dan bahan segar Freshly di atas es kristal"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-[#EEF3EA] rounded-[24px] p-6 sm:p-8 border border-[#E2EBDD]">
          {[
            { value: "99k+", label: "Pelanggan Percaya" },
            { value: "120+", label: "Petani & Nelayan Lokal" },
            { value: "100%", label: "Tanpa Bahan Pengawet" },
            { value: "24/7", label: "Layanan Pelanggan" },
          ].map((stat) => (
            <div key={stat.label} className="text-center space-y-1">
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#225429]">
                {stat.value}
              </p>
              <p className="text-xs sm:text-sm text-[#546358] font-medium">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3 Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-white rounded-[24px] p-7 border border-[#E9EFE6] shadow-[0_6px_24px_rgba(24,52,29,0.04)] space-y-3"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#E8F3E2] text-[#225429] flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#162019]">
                  {pillar.title}
                </h2>
                <p className="text-sm text-[#5A695E] leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cold Chain Process */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#162019]">
            Standar Kesegaran &amp; Rantai Dingin
          </h2>
          <p className="text-sm text-[#5A695E] max-w-xl mx-auto">
            Setiap tahap dirancang untuk menjaga kualitas dari sumber langsung
            hingga ke rumah Anda.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {COLD_CHAIN_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-[22px] p-6 border border-[#E9EFE6] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6EC] text-[#225429] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-xs font-extrabold text-[#8AA585]">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-[#162019]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#5E6D62] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

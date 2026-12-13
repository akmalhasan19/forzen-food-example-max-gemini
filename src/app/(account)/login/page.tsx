"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  Leaf,
  Shield,
  ShieldCheck,
  Snowflake,
  Truck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { RegisterModal } from "@/components/auth/register-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { syncGuestWishlistOnLogin } from "@/hooks/use-wishlist";
import { getAuthService } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth-store";

const IS_SUPABASE_MODE = process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase";

const LoginFormSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

const features = [
  {
    icon: Snowflake,
    title: "Rantai Dingin Terjaga",
    desc: "Suhu -18°C dari gudang sampai rumah Anda",
  },
  {
    icon: Truck,
    title: "Pengiriman Cepat",
    desc: "Sampai dalam 2 jam untuk area terdekat",
  },
  {
    icon: ShieldCheck,
    title: "Jaminan Kualitas",
    desc: "100% uang kembali jika tidak puas",
  },
  {
    icon: Leaf,
    title: "Produk Segar",
    desc: "Dipilih langsung dari sumber terpercaya",
  },
];

function sanitizeRedirect(raw: string | null): string {
  if (!raw) return "/profile";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/profile";
  }
  return trimmed;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { isAuthenticated, isHydrated = true } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? "Verifikasi tautan email gagal atau sudah kedaluwarsa. Silakan masuk ulang."
      : null
  );
  const [registerOpen, setRegisterOpen] = useState(false);

  const redirectTarget = sanitizeRedirect(searchParams.get("redirect"));
  const isRedirectingRef = useRef(false);

  useEffect(() => {
    if (isHydrated && isAuthenticated && !isRedirectingRef.current) {
      isRedirectingRef.current = true;
      router.replace(redirectTarget);
    }
  }, [isHydrated, isAuthenticated, redirectTarget, router]);

  if (isHydrated && isAuthenticated) {
    return null;
  }

  const completeLogin = (userId: string) => {
    isRedirectingRef.current = true;
    void syncGuestWishlistOnLogin(userId).catch(() => {});
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["account"] });
    queryClient.invalidateQueries({ queryKey: ["wishlist", userId] });
    router.push(redirectTarget);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = LoginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Periksa input Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await getAuthService().signIn(
        parsed.data.email,
        parsed.data.password
      );
      useAuthStore.getState().setUser?.(user);
      toast.success(`Selamat datang, ${user.fullName}!`);
      completeLogin(user.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal masuk ke akun.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    if (IS_SUPABASE_MODE) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const user = await getAuthService().signIn(demoEmail, "demo");
      useAuthStore.getState().setUser?.(user);
      completeLogin(user.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal masuk demo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-5rem)] flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] relative overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] rounded-full bg-white/5" />
        <div className="absolute top-1/2 left-1/3 w-64 h-64 rounded-full bg-teal-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full">
          <div className="flex items-center gap-2.5">
            <span className="material-icons-round text-3xl text-white/90">
              eco
            </span>
            <span className="font-display font-bold text-2xl text-white tracking-tight">
              Cold<span className="text-emerald-300">Fresh</span>
            </span>
          </div>

          <div className="space-y-6">
            <h1 className="text-4xl xl:text-5xl font-display font-bold text-white leading-tight">
              Makanan Beku
              <br />
              <span className="text-emerald-300">Premium</span> untuk
              <br />
              Keluarga Anda
            </h1>
            <p className="text-teal-100/80 text-lg max-w-sm leading-relaxed">
              Nikmati kemudahan belanja makanan beku berkualitas tinggi dengan
              pengiriman rantai dingin langsung ke pintu rumah.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {features.map((f) => (
              <div
                key={f.title}
                className="flex items-start gap-3 p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 transition-colors hover:bg-white/15"
              >
                <div className="flex-shrink-0 p-2 rounded-lg bg-white/10">
                  <f.icon className="h-4 w-4 text-emerald-300" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white leading-tight">
                    {f.title}
                  </p>
                  <p className="text-xs text-teal-200/70 mt-0.5 leading-snug">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-slate-50">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-2">
            <span className="material-icons-round text-3xl text-[#93C572]">
              eco
            </span>
            <span className="font-display font-bold text-2xl tracking-tight text-slate-900">
              Cold<span className="text-[#93C572]">Fresh</span>
            </span>
          </div>

          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-display font-bold text-slate-900">
              Masuk ke ColdFresh
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Kelola pesanan, buku alamat, dan wishlist Anda dengan aman.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {/* Email + Password Form */}
          <form
            onSubmit={handleFormSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="space-y-1.5">
              <Label htmlFor="login-page-email">Email</Label>
              <Input
                id="login-page-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@contoh.com"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-page-password">Kata Sandi</Label>
              <div className="relative">
                <Input
                  id="login-page-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white"
            >
              {submitting ? "Memproses..." : "Masuk"}
            </Button>

            <p className="text-center text-xs text-slate-500 pt-1">
              Belum punya akun?{" "}
              <button
                type="button"
                onClick={() => setRegisterOpen(true)}
                className="font-semibold text-teal-700 hover:underline cursor-pointer"
              >
                Daftar akun baru
              </button>
            </p>
          </form>

          {/* Quick Demo Access (Mock mode only) */}
          {!IS_SUPABASE_MODE && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-slate-50 px-3 text-slate-400 uppercase tracking-wider">
                    Akses Cepat Demo
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemoLogin("pelanggan@contoh.com")}
                  className="group w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-teal-500 hover:shadow-md transition-all duration-200 text-left cursor-pointer"
                >
                  <div className="flex-shrink-0 p-2.5 rounded-xl bg-teal-50 group-hover:bg-teal-100">
                    <User className="h-5 w-5 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-teal-700">
                      Masuk sebagai Pelanggan
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      pelanggan@contoh.com
                    </p>
                  </div>
                  <span className="material-icons-round text-slate-300 group-hover:text-teal-500">
                    arrow_forward
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemoLogin("admin@frozenfresh.com")}
                  className="group w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-purple-500 hover:shadow-md transition-all duration-200 text-left cursor-pointer"
                >
                  <div className="flex-shrink-0 p-2.5 rounded-xl bg-purple-50 group-hover:bg-purple-100">
                    <Shield className="h-5 w-5 text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-purple-700">
                      Masuk sebagai Admin
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      admin@frozenfresh.com
                    </p>
                  </div>
                  <span className="material-icons-round text-slate-300 group-hover:text-purple-500">
                    arrow_forward
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <RegisterModal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onSwitchToLogin={() => setRegisterOpen(false)}
      />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100vh-5rem)] flex items-center justify-center text-sm text-slate-500">
          Memuat halaman masuk...
        </main>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

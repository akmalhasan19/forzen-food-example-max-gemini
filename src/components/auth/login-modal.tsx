"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, X } from "lucide-react";
import gsap from "gsap";
import { toast } from "sonner";
import { z } from "zod";
import { syncGuestWishlistOnLogin } from "@/hooks/use-wishlist";
import { getAuthService } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth-store";

const LoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToRegister?: () => void;
}

export function LoginModal({
  isOpen,
  onClose,
  onSwitchToRegister,
}: LoginModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [shouldRender, setShouldRender] = useState(isOpen);

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setShouldRender(true);
      setErrorMsg(null);
    }
  }

  useEffect(() => {
    if (!shouldRender || !overlayRef.current || !modalRef.current) return;

    if (isOpen) {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0, backdropFilter: "blur(0px)" },
        {
          opacity: 1,
          backdropFilter: "blur(4px)",
          duration: 0.3,
          ease: "power2.out",
        }
      );

      gsap.fromTo(
        modalRef.current,
        {
          opacity: 0,
          y: -50,
          x: 100,
          scale: 0,
        },
        {
          opacity: 1,
          y: 0,
          x: 0,
          scale: 1,
          duration: 0.4,
          ease: "back.out(1.2)",
          delay: 0.05,
        }
      );
    } else {
      gsap.to(overlayRef.current, {
        opacity: 0,
        backdropFilter: "blur(0px)",
        duration: 0.2,
        ease: "power2.in",
      });

      gsap.to(modalRef.current, {
        opacity: 0,
        y: 20,
        scale: 0,
        duration: 0.2,
        ease: "power2.in",
        onComplete: () => setShouldRender(false),
      });
    }
  }, [isOpen, shouldRender]);

  if (!shouldRender || typeof window === "undefined") return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = LoginSchema.safeParse({ email, password });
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
      void syncGuestWishlistOnLogin(user.id).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["wishlist", user.id] });
      toast.success(`Selamat datang kembali, ${user.fullName}!`);
      setEmail("");
      setPassword("");
      onClose();
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal masuk ke akun.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={modalRef}
        className="relative w-full max-w-[400px] bg-white rounded-2xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors z-10 cursor-pointer"
          aria-label="Tutup modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8">
          <div className="text-center mb-6 mt-2">
            <h2
              id="login-modal-title"
              className="text-2xl font-bold text-gray-900 mb-2"
            >
              Selamat Datang Kembali
            </h2>
            <p className="text-sm text-gray-500">
              Masuk untuk mengakses pesanan, buku alamat, dan wishlist Anda.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="login-modal-email"
                className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2"
              >
                Alamat Email
              </label>
              <input
                id="login-modal-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@contoh.com"
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#93C572] focus:ring-2 focus:ring-[#93C572]/20 outline-none transition-all placeholder:text-gray-400 text-gray-900"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-modal-password"
                className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="login-modal-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#93C572] focus:ring-2 focus:ring-[#93C572]/20 outline-none transition-all placeholder:text-gray-400 text-gray-900 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#93C572] hover:bg-[#82AA65] disabled:opacity-60 text-white font-semibold py-3.5 rounded-lg transition-colors mt-2 cursor-pointer"
            >
              {submitting ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-600">
              Belum punya akun ColdFresh?{" "}
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="text-[#93C572] hover:text-[#82AA65] font-semibold transition-colors cursor-pointer"
              >
                Buat Akun
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Eye, EyeOff, X } from "lucide-react";
import gsap from "gsap";
import { toast } from "sonner";
import { z } from "zod";
import { syncGuestWishlistOnLogin } from "@/hooks/use-wishlist";
import { getAuthService } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth-store";

const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter."),
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToLogin?: () => void;
}

export function RegisterModal({
  isOpen,
  onClose,
  onSwitchToLogin,
}: RegisterModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null
  );
  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [shouldRender, setShouldRender] = useState(isOpen);

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setShouldRender(true);
      setErrorMsg(null);
      setConfirmationEmail(null);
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

    const parsed = RegisterSchema.safeParse({ fullName, email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Periksa input Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await getAuthService().signUp(parsed.data);

      if (result.status === "confirmation_required") {
        setConfirmationEmail(result.email);
        setPassword("");
        return;
      }

      useAuthStore.getState().setUser?.(result.user);
      void syncGuestWishlistOnLogin(result.user.id).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["wishlist", result.user.id] });
      toast.success("Akun ColdFresh berhasil dibuat!");
      setFullName("");
      setEmail("");
      setPassword("");
      onClose();
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mendaftarkan akun.";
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
        aria-labelledby="register-modal-title"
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
          {confirmationEmail ? (
            <div className="text-center space-y-4 py-4">
              <CheckCircle2 className="w-12 h-12 text-[#93C572] mx-auto" />
              <h2
                id="register-modal-title"
                className="text-xl font-bold text-gray-900"
              >
                Periksa Email Anda
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Kami telah mengirim tautan verifikasi ke{" "}
                <span className="font-semibold text-gray-900">
                  {confirmationEmail}
                </span>
                . Periksa kotak masuk email Anda untuk verifikasi sebelum masuk.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full bg-[#93C572] hover:bg-[#82AA65] text-white font-semibold py-3 rounded-lg transition-colors cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          ) : (
            <>
              <div className="text-center mb-6 mt-2">
                <h2
                  id="register-modal-title"
                  className="text-2xl font-bold text-gray-900 mb-2"
                >
                  Buat Akun ColdFresh
                </h2>
                <p className="text-sm text-gray-500">
                  Daftar untuk menyimpan alamat, melacak pesanan, dan wishlist.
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
                    htmlFor="register-modal-name"
                    className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="register-modal-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sari Wulandari"
                    className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#93C572] focus:ring-2 focus:ring-[#93C572]/20 outline-none transition-all placeholder:text-gray-400 text-gray-900"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-modal-email"
                    className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2"
                  >
                    Alamat Email
                  </label>
                  <input
                    id="register-modal-email"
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
                    htmlFor="register-modal-password"
                    className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      id="register-modal-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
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
                  {submitting ? "Mendaftarkan..." : "Daftar Sekarang"}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-gray-100 text-center">
                <p className="text-sm text-gray-600">
                  Sudah punya akun?{" "}
                  <button
                    type="button"
                    onClick={onSwitchToLogin}
                    className="text-[#93C572] hover:text-[#82AA65] font-semibold transition-colors cursor-pointer"
                  >
                    Masuk
                  </button>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

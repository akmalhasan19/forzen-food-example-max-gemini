"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  User,
  ChevronDown,
  Shield,
  LogOut,
  Heart,
  Package,
  MapPin,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/auth-store";
import { LoginModal } from "../auth/login-modal";
import { RegisterModal } from "../auth/register-modal";

export function ProfileDropdown() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const openLogin = () => {
    setIsLoginModalOpen(true);
    setIsRegisterModalOpen(false);
    setIsOpen(false);
  };
  const openRegister = () => {
    setIsRegisterModalOpen(true);
    setIsLoginModalOpen(false);
    setIsOpen(false);
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    queryClient.removeQueries({ queryKey: ["orders"] });
    queryClient.removeQueries({ queryKey: ["order"] });
    queryClient.removeQueries({ queryKey: ["account"] });
    queryClient.removeQueries({ queryKey: ["wishlist"] });
    queryClient.removeQueries({ queryKey: ["admin"] });
    toast.success("Anda telah keluar dari akun.");
    router.refresh();
  };

  const firstName =
    user?.fullName?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || "Akun";
  const initials = (user?.fullName || "CF")
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative hidden md:block ml-2" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-zinc-800/80 px-2 py-1.5 rounded-full transition-colors cursor-pointer"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {isAuthenticated && user ? (
          <>
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-teal-600 text-white text-xs font-bold">
              {initials}
            </div>
            <span className="font-medium text-[15px] text-gray-900 dark:text-gray-100">
              {firstName}
            </span>
            {user.role === "admin" && (
              <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] px-1.5 py-0">
                Admin
              </Badge>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] border-gray-900 dark:border-gray-100">
              <User
                className="w-5 h-5 text-gray-900 dark:text-gray-100"
                strokeWidth={2}
              />
            </div>
            <span className="font-medium text-[15px] text-gray-900 dark:text-gray-100">
              Masuk / Daftar
            </span>
          </>
        )}
        <ChevronDown
          className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          strokeWidth={2}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-[270px] bg-white dark:bg-zinc-900 rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.1)] border border-gray-100 dark:border-zinc-800 py-4 z-50 transform origin-top-right transition-all animate-in fade-in slide-in-from-top-2 duration-200">
          {!isAuthenticated || !user ? (
            <>
              <div className="px-5 pb-4 border-b border-gray-100 dark:border-zinc-800">
                <h3 className="text-center font-bold text-gray-900 dark:text-white text-[15px] mb-3">
                  Selamat Datang di ColdFresh
                </h3>
                <button
                  type="button"
                  onClick={openLogin}
                  className="block w-full bg-[#93C572] hover:bg-[#82AA65] text-white font-semibold py-2 rounded-md text-center transition-colors mb-3 cursor-pointer"
                >
                  Masuk
                </button>
                <p className="text-center text-[13px] text-gray-500 dark:text-gray-400">
                  Belum punya akun?{" "}
                  <button
                    type="button"
                    className="text-gray-900 dark:text-white font-semibold hover:underline cursor-pointer"
                    onClick={openRegister}
                  >
                    Daftar
                  </button>
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/orders"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <Package className="w-4 h-4 text-slate-400" />
                  Pesanan Saya
                </Link>
                <Link
                  href="/wishlist"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <Heart className="w-4 h-4 text-slate-400" />
                  Wishlist
                </Link>
                <Link
                  href="/contact"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  Pusat Bantuan
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="px-5 pb-3 border-b border-gray-100 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-gray-900 dark:text-white truncate">
                    {user.fullName}
                  </p>
                  <Badge
                    className={
                      user.role === "admin"
                        ? "bg-purple-100 text-purple-800 border-0 text-[10px]"
                        : "bg-teal-100 text-teal-800 border-0 text-[10px]"
                    }
                  >
                    {user.role === "admin" ? "Admin" : "Pelanggan"}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                  {user.email}
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/profile"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <MapPin className="w-4 h-4 text-slate-400" />
                  Profil &amp; Alamat
                </Link>
                <Link
                  href="/orders"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <Package className="w-4 h-4 text-slate-400" />
                  Pesanan Saya
                </Link>
                <Link
                  href="/wishlist"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <Heart className="w-4 h-4 text-slate-400" />
                  Wishlist
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] font-medium text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    <Shield className="w-4 h-4 text-purple-600" />
                    Dashboard Admin
                  </Link>
                )}
                <Link
                  href="/contact"
                  className="flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  Pusat Bantuan
                </Link>
                <div className="mt-1 pt-1 border-t border-gray-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-5 py-2.5 text-[14px] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    Keluar
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSwitchToRegister={openRegister}
      />

      <RegisterModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSwitchToLogin={openLogin}
      />
    </div>
  );
}

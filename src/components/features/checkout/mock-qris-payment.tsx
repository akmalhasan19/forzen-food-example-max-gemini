"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import gsap from "gsap";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils/currency";

interface MockQrisPaymentProps {
  onSuccessAcknowledge?: (redirectPath: string) => void | Promise<void>;
  onScanComplete?: () => void | Promise<void>;
  totalAmount: number;
  isAuthenticated?: boolean;
  ctaLabel?: string;
  hideActionButton?: boolean;
  autoScanDelayMs?: number;
}

export function MockQrisPayment({
  onSuccessAcknowledge,
  onScanComplete,
  totalAmount,
  isAuthenticated = false,
  ctaLabel,
  hideActionButton = false,
  autoScanDelayMs = 3000,
}: MockQrisPaymentProps) {
  const [status, setStatus] = useState<"scanning" | "success">("scanning");

  const scanLineRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const onScanCompleteRef = useRef(onScanComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onScanCompleteRef.current = onScanComplete;
  }, [onScanComplete]);

  const finishScan = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStatus("success");
    void onScanCompleteRef.current?.();
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (status === "scanning") {
      const scanAnim = gsap.to(scanLineRef.current, {
        y: 200,
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: "power1.inOut",
      });

      const timer = setTimeout(() => {
        scanAnim.kill();
        if (qrRef.current) {
          gsap.to(qrRef.current, {
            scale: 0.8,
            opacity: 0,
            duration: 0.4,
            ease: "back.in(1.7)",
            onComplete: () => {
              finishScan();
            },
          });
        } else {
          finishScan();
        }
      }, autoScanDelayMs);

      return () => {
        clearTimeout(timer);
        scanAnim.kill();
      };
    } else if (status === "success") {
      try {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#0d9488", "#14b8a6", "#99f6e4", "#2dd4bf"],
        });
      } catch {
        // Ignore confetti canvas errors in headless/JSDOM environments
      }

      if (successRef.current) {
        gsap.fromTo(
          successRef.current,
          { scale: 0.5, opacity: 0, rotation: -10 },
          {
            scale: 1,
            opacity: 1,
            rotation: 0,
            duration: 0.7,
            ease: "elastic.out(1, 0.5)",
            delay: 0.1,
          }
        );
      }
    }
  }, [status, autoScanDelayMs]);

  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 text-center min-h-[380px] bg-white rounded-xl border border-slate-200">
      {status === "scanning" && (
        <div ref={qrRef} className="space-y-5 flex flex-col items-center">
          <h3 className="text-xl font-bold text-slate-900">
            Menunggu Pembayaran QRIS
          </h3>
          <p className="text-slate-500 text-sm max-w-sm">
            Silakan scan kode QR di bawah ini dengan aplikasi e-wallet atau
            m-banking Anda.
          </p>

          <div className="relative w-52 h-52 bg-white rounded-2xl border-4 border-slate-100 shadow-sm p-4 overflow-hidden">
            <div className="w-full h-full bg-[url('https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=ColdFreshMockPayment123&color=0f172a')] bg-cover opacity-90" />

            <div
              ref={scanLineRef}
              className="absolute top-0 left-0 w-full h-[3px] bg-teal-500 shadow-[0_0_20px_4px_rgba(20,184,166,0.6)] z-10"
              style={{ transform: "translateY(0)" }}
            />
          </div>

          <div className="text-2xl font-bold text-teal-700 bg-teal-50 px-6 py-2 rounded-full">
            {formatPrice(totalAmount)}
          </div>
          <p className="text-sm font-medium text-amber-600 animate-pulse bg-amber-50 px-4 py-1.5 rounded-full inline-block">
            Mengecek transaksi otomatis...
          </p>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={finishScan}
          >
            Simulasikan Pembayaran QRIS Sekarang
          </Button>
        </div>
      )}

      {status === "success" && (
        <div ref={successRef} className="space-y-5 flex flex-col items-center">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-1 shadow-lg shadow-green-100/50">
            <Check className="w-10 h-10" strokeWidth={4} />
          </div>
          <h3 className="text-2xl font-bold text-slate-900">
            Pembayaran Berhasil!
          </h3>
          <p className="text-slate-500 text-sm max-w-sm">
            Terima kasih, pesanan Anda telah kami terima dan akan segera
            disiapkan.
          </p>
          {!hideActionButton && onSuccessAcknowledge && (
            <div className="pt-4">
              <Button
                onClick={() =>
                  onSuccessAcknowledge(isAuthenticated ? "/orders" : "/")
                }
                className="bg-teal-600 hover:bg-teal-700 px-8 py-5 text-base rounded-full font-semibold shadow-xl shadow-teal-600/20"
              >
                {ctaLabel ??
                  (isAuthenticated
                    ? "Lanjut ke Pesanan Saya"
                    : "Kembali ke Home")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

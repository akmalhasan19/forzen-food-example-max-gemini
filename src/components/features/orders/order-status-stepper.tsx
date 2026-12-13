"use client";

import {
  Check,
  Clock,
  CreditCard,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import type { OrderStatus } from "@/types/domain";

const STEPS: Array<{
  status: Exclude<OrderStatus, "cancelled">;
  label: string;
  Icon: React.ElementType;
}> = [
  { status: "pending", label: "Menunggu", Icon: Clock },
  { status: "paid", label: "Dibayar", Icon: CreditCard },
  { status: "packed", label: "Dikemas", Icon: Package },
  { status: "shipped", label: "Dikirim", Icon: Truck },
  { status: "delivered", label: "Terkirim", Icon: Check },
];

export function OrderStatusStepper({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
          <XCircle className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-sm text-red-900">
            Pesanan Dibatalkan
          </p>
          <p className="text-xs text-red-700">
            Pesanan ini telah dibatalkan dan tidak diproses lebih lanjut.
          </p>
        </div>
      </div>
    );
  }

  const activeIndex = STEPS.findIndex((s) => s.status === status);

  return (
    <div className="rounded-xl border bg-white p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        {STEPS.map((step, index) => {
          const isCompleted = index < activeIndex || status === "delivered";
          const isCurrent = index === activeIndex && status !== "delivered";
          const Icon = step.Icon;

          return (
            <div
              key={step.status}
              className="flex-1 flex flex-col items-center relative"
            >
              {/* Connector line */}
              {index < STEPS.length - 1 && (
                <div
                  className={`hidden sm:block absolute top-4 left-1/2 w-full h-0.5 ${
                    index < activeIndex ? "bg-teal-600" : "bg-slate-200"
                  }`}
                />
              )}

              <div
                className={`relative z-10 h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center border-2 transition-colors ${
                  isCompleted
                    ? "bg-teal-600 border-teal-600 text-white"
                    : isCurrent
                      ? "bg-teal-50 border-teal-600 text-teal-700 ring-4 ring-teal-100"
                      : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>

              <span
                className={`mt-2 text-[11px] sm:text-xs font-medium text-center ${
                  isCompleted || isCurrent ? "text-slate-900" : "text-slate-400"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

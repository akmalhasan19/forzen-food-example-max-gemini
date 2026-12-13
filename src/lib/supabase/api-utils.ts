import "server-only";

import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthGuardError } from "@/lib/supabase/auth-guard";
import { OrderServiceError } from "@/services/interfaces/order-service";

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data, error: null }, { status });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      data: null,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof AuthGuardError) {
    return jsonError(err.status, err.code, err.message);
  }

  if (err instanceof OrderServiceError) {
    const statusMap: Record<OrderServiceError["code"], number> = {
      EMPTY_CART: 400,
      INVALID_PRODUCT: 400,
      INVALID_SLOT: 400,
      COLD_CHAIN_OUT_OF_RANGE: 400,
      INVALID_STATUS_TRANSITION: 400,
      FORBIDDEN: 403,
      ORDER_NOT_FOUND: 404,
      SLOT_FULL: 409,
      INSUFFICIENT_STOCK: 409,
    };
    return jsonError(
      statusMap[err.code] ?? 400,
      err.code,
      err.message,
      err.details
    );
  }

  if (err instanceof ZodError) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      err.issues[0]?.message ?? "Data input tidak valid."
    );
  }

  const message =
    err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
  return jsonError(500, "INTERNAL_ERROR", message);
}

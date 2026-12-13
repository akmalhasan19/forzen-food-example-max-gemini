import {
  OrderServiceError,
  type OrderServiceErrorCode,
} from "@/services/interfaces/order-service";

const ORDER_ERROR_CODES = new Set<OrderServiceErrorCode>([
  "EMPTY_CART",
  "INVALID_PRODUCT",
  "INVALID_SLOT",
  "SLOT_FULL",
  "COLD_CHAIN_OUT_OF_RANGE",
  "INSUFFICIENT_STOCK",
  "ORDER_NOT_FOUND",
  "FORBIDDEN",
  "INVALID_STATUS_TRANSITION",
]);

interface ApiEnvelope<T> {
  data: T | null;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  } | null;
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  input: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const json = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || json?.error) {
    const code = json?.error?.code ?? "HTTP_ERROR";
    const message =
      json?.error?.message ?? `Permintaan gagal (${response.status}).`;

    if (ORDER_ERROR_CODES.has(code as OrderServiceErrorCode)) {
      throw new OrderServiceError(
        code as OrderServiceErrorCode,
        message,
        json?.error?.details
      );
    }

    throw new ApiHttpError(response.status, code, message);
  }

  return json?.data as T;
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getOrderService } from "@/services/order.service";
import type { OrderStatus } from "@/types/domain";

export function useAdminOrdersQuery(status?: OrderStatus | "all") {
  return useQuery({
    queryKey: ["admin", "orders", status ?? "all"],
    queryFn: () => getOrderService().allOrders(status),
    staleTime: 30 * 1000,
  });
}

export function useUpdateOrderStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      getOrderService().updateStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "batches"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

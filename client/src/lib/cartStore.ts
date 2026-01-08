import { queryClient, apiRequest } from "@/lib/queryClient";
import type { ProductWithRelations } from "@shared/schema";

export async function addToSalesCart(product: ProductWithRelations, quantity: number = 1): Promise<void> {
  await apiRequest("POST", "/api/cart", {
    productId: product.id,
    quantity,
    skuCode: product.skus?.[0]?.code || null,
  });
  queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
}

export async function clearSalesCart(): Promise<void> {
  await apiRequest("DELETE", "/api/cart");
  queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
}

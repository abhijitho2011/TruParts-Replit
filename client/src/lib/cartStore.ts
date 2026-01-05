import type { CartItem, ProductWithRelations } from "@shared/schema";

const SALES_CART_KEY = "truparts_sales_cart";

export function getSalesCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  const data = localStorage.getItem(SALES_CART_KEY);
  return data ? JSON.parse(data) : [];
}

export function setSalesCart(cart: CartItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SALES_CART_KEY, JSON.stringify(cart));
}

export function addToSalesCart(product: ProductWithRelations): void {
  const cart = getSalesCart();
  const existing = cart.find((item) => item.productId === product.id);
  
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      productId: product.id,
      product,
      skuCode: product.skus?.[0]?.code,
      quantity: 1,
      unitPrice: product.salePrice,
      gstPercent: product.gstPercent,
    });
  }
  
  setSalesCart(cart);
}

export function clearSalesCart(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SALES_CART_KEY);
}

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Trash2, ShoppingCart, Package, Minus, Plus, FileText, CreditCard, UserPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import type { CartItemWithProduct, Party } from "@shared/schema";

export default function Cart() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [checkoutType, setCheckoutType] = useState<"party" | "cash" | null>(null);
  const [selectedPartyId, setSelectedPartyId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const { data: cartItems = [], isLoading } = useQuery<CartItemWithProduct[]>({
    queryKey: ["/api/cart"],
  });

  const { data: parties = [] } = useQuery<Party[]>({
    queryKey: ["/api/parties"],
    queryFn: async () => {
      const response = await fetch("/api/parties?partyType=customer");
      if (!response.ok) throw new Error("Failed to fetch parties");
      return response.json();
    },
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: number; quantity: number }) => {
      return apiRequest("PATCH", `/api/cart/${id}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update quantity", variant: "destructive" });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/cart/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({ title: "Removed", description: "Item removed from cart" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove item", variant: "destructive" });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", "/api/cart");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({ title: "Cleared", description: "Cart has been cleared" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to clear cart", variant: "destructive" });
    },
  });

  const createSaleOrderMutation = useMutation({
    mutationFn: async (data: { order: object; items: object[] }) => {
      return apiRequest("POST", "/api/sale-orders", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sale-orders"] });
      toast({ title: "Success", description: "Sale order created successfully" });
      setCheckoutDialogOpen(false);
      setLocation("/sales");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create sale order", variant: "destructive" });
    },
  });

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => {
      const price = parseFloat(item.product.salePrice);
      return sum + (price * item.quantity);
    }, 0);
  };

  const handleCheckout = async (type: "party" | "cash") => {
    setCheckoutType(type);
    if (type === "party") {
      setCheckoutDialogOpen(true);
    } else {
      setCheckoutDialogOpen(true);
    }
  };

  const handleConfirmCheckout = async () => {
    const today = new Date().toISOString().split("T")[0];
    
    // Calculate totals with GST breakdown
    let orderSubtotal = 0;
    let orderCgst = 0;
    let orderSgst = 0;
    let orderTotal = 0;
    
    const items = cartItems.map(item => {
      const lineTotal = parseFloat(item.product.salePrice) * item.quantity;
      const gstPercent = parseFloat(item.product.gstPercent);
      const taxableAmount = lineTotal / (1 + gstPercent / 100);
      const cgstAmount = taxableAmount * (gstPercent / 200);
      const sgstAmount = taxableAmount * (gstPercent / 200);
      
      orderSubtotal += taxableAmount;
      orderCgst += cgstAmount;
      orderSgst += sgstAmount;
      orderTotal += lineTotal;
      
      return {
        productId: item.productId,
        skuCode: item.skuCode,
        quantity: item.quantity,
        productName: item.product.name,
        unitPrice: item.product.salePrice,
        gstPercent: item.product.gstPercent,
        taxableAmount: taxableAmount.toFixed(2),
        cgstAmount: cgstAmount.toFixed(2),
        sgstAmount: sgstAmount.toFixed(2),
        totalAmount: lineTotal.toFixed(2),
      };
    });
    
    // Get party name from selected party if party checkout
    let partyName = customerName;
    if (checkoutType === "party" && selectedPartyId) {
      const selectedParty = parties.find(p => p.id === parseInt(selectedPartyId));
      partyName = selectedParty?.name || "";
    }
    
    const order = {
      orderDate: today,
      status: "pending",
      partyId: checkoutType === "party" ? parseInt(selectedPartyId) : null,
      partyName: partyName,
      partyPhone: checkoutType === "cash" && customerPhone ? customerPhone : null,
      subtotal: orderSubtotal.toFixed(2),
      cgstAmount: orderCgst.toFixed(2),
      sgstAmount: orderSgst.toFixed(2),
      totalAmount: orderTotal.toFixed(2),
      notes: null,
    };

    createSaleOrderMutation.mutate({ order, items });
  };

  const canCheckout = cartItems.length > 0;
  const canConfirmParty = checkoutType === "party" && selectedPartyId;
  const canConfirmCash = checkoutType === "cash" && customerName.trim();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <ShoppingCart className="h-6 w-6" />
          <h1 className="text-2xl font-semibold" data-testid="text-cart-title">Shopping Cart</h1>
          {cartItems.length > 0 && (
            <Badge variant="secondary" data-testid="badge-cart-count">{cartItems.length} items</Badge>
          )}
        </div>
        {cartItems.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => clearCartMutation.mutate()}
            disabled={clearCartMutation.isPending}
            data-testid="button-clear-cart"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear Cart
          </Button>
        )}
      </div>

      {cartItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-lg font-medium text-muted-foreground">Your cart is empty</h2>
            <p className="text-sm text-muted-foreground mt-1">Add products from the inventory or catalogue</p>
            <Button className="mt-6" onClick={() => setLocation("/inventory")} data-testid="button-browse-inventory">
              Browse Inventory
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item) => (
              <Card key={item.id} data-testid={`card-cart-item-${item.id}`}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate" data-testid={`text-product-name-${item.id}`}>
                      {item.product.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {item.skuCode && (
                        <Badge variant="outline" className="text-xs" data-testid={`badge-sku-${item.id}`}>
                          SKU: {item.skuCode}
                        </Badge>
                      )}
                      <span className="text-sm text-muted-foreground" data-testid={`text-unit-price-${item.id}`}>
                        {formatCurrency(item.product.salePrice)} each
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        if (item.quantity > 1) {
                          updateQuantityMutation.mutate({ id: item.id, quantity: item.quantity - 1 });
                        }
                      }}
                      disabled={item.quantity <= 1 || updateQuantityMutation.isPending}
                      data-testid={`button-decrease-${item.id}`}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => {
                        const qty = parseInt(e.target.value);
                        if (qty >= 1) {
                          updateQuantityMutation.mutate({ id: item.id, quantity: qty });
                        }
                      }}
                      className="w-16 text-center"
                      min={1}
                      data-testid={`input-quantity-${item.id}`}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        updateQuantityMutation.mutate({ id: item.id, quantity: item.quantity + 1 });
                      }}
                      disabled={updateQuantityMutation.isPending}
                      data-testid={`button-increase-${item.id}`}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="text-right min-w-[100px]">
                    <p className="font-semibold" data-testid={`text-line-total-${item.id}`}>
                      {formatCurrency((parseFloat(item.product.salePrice) * item.quantity).toString())}
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItemMutation.mutate(item.id)}
                    disabled={removeItemMutation.isPending}
                    data-testid={`button-remove-${item.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium" data-testid="text-subtotal">
                    {formatCurrency(calculateSubtotal().toString())}
                  </span>
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total</span>
                    <span data-testid="text-total">{formatCurrency(calculateSubtotal().toString())}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Checkout Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  className="w-full"
                  onClick={() => handleCheckout("party")}
                  disabled={!canCheckout}
                  data-testid="button-checkout-party"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Create Sale Order (Party)
                </Button>
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => handleCheckout("cash")}
                  disabled={!canCheckout}
                  data-testid="button-checkout-cash"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Cash Sale
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Dialog open={checkoutDialogOpen} onOpenChange={setCheckoutDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {checkoutType === "party" ? "Create Sale Order" : "Cash Sale"}
            </DialogTitle>
            <DialogDescription>
              {checkoutType === "party"
                ? "Select a party (customer) for this sale order"
                : "Enter customer details for cash sale"}
            </DialogDescription>
          </DialogHeader>

          {checkoutType === "party" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="party">Select Customer</Label>
                <Select value={selectedPartyId} onValueChange={setSelectedPartyId}>
                  <SelectTrigger data-testid="select-party">
                    <SelectValue placeholder="Choose a party..." />
                  </SelectTrigger>
                  <SelectContent>
                    {parties.map((party) => (
                      <SelectItem key={party.id} value={party.id.toString()}>
                        {party.name} {party.gstin ? `(${party.gstin})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerName">Customer Name *</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter customer name"
                  data-testid="input-customer-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerPhone">Phone (Optional)</Label>
                <Input
                  id="customerPhone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Enter phone number"
                  data-testid="input-customer-phone"
                />
              </div>
            </div>
          )}

          <div className="border-t pt-4">
            <div className="flex justify-between text-lg font-semibold">
              <span>Order Total</span>
              <span>{formatCurrency(calculateSubtotal().toString())}</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmCheckout}
              disabled={
                createSaleOrderMutation.isPending ||
                (checkoutType === "party" ? !canConfirmParty : !canConfirmCash)
              }
              data-testid="button-confirm-checkout"
            >
              <FileText className="h-4 w-4 mr-2" />
              {createSaleOrderMutation.isPending ? "Creating..." : "Create Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

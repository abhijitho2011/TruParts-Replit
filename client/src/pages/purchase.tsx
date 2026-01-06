import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Minus,
  Trash2,
  ShoppingCart,
  Package,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  formatCurrency,
  calculateGstFromInclusive,
  getCurrentFinancialYear,
} from "@/lib/utils";
import type {
  ProductWithRelations,
  Party,
  Account,
  CartItem,
} from "@shared/schema";

function ProductSearch({
  onAddToCart,
}: {
  onAddToCart: (product: ProductWithRelations) => void;
}) {
  const [search, setSearch] = useState("");

  const { data: products, isLoading } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products", search],
    queryFn: async () => {
      const url = search ? `/api/products?search=${encodeURIComponent(search)}` : "/api/products";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
    enabled: search.length >= 2,
  });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by SKU or product name... (min 2 chars)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-12 text-base"
          data-testid="input-purchase-product-search"
        />
      </div>

      {search.length >= 2 && (
        <Card>
          <CardContent className="p-0 max-h-[400px] overflow-y-auto">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : !products || products.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <p>No products found</p>
              </div>
            ) : (
              <div className="divide-y">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-4 hover-elevate cursor-pointer"
                    onClick={() => {
                      onAddToCart(product);
                    }}
                    data-testid={`purchase-search-result-${product.id}`}
                  >
                    <div className="flex-1">
                      <p className="font-medium">{product.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {product.skus?.slice(0, 2).map((sku) => (
                          <Badge key={sku.id} variant="secondary" className="text-xs">
                            {sku.code}
                          </Badge>
                        ))}
                        <span className="text-sm text-muted-foreground">
                          Stock: {product.stockQuantity}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(product.purchasePrice)}</p>
                      <p className="text-sm text-muted-foreground">Purchase Price</p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="ml-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToCart(product);
                      }}
                      data-testid={`button-add-purchase-${product.id}`}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PurchaseCart({
  cart,
  onUpdateQuantity,
  onUpdatePrice,
  onRemoveItem,
}: {
  cart: CartItem[];
  onUpdateQuantity: (productId: number, quantity: number) => void;
  onUpdatePrice: (productId: number, price: string) => void;
  onRemoveItem: (productId: number) => void;
}) {
  if (cart.length === 0) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center h-64 text-center">
          <ShoppingCart className="h-16 w-16 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium">Cart is empty</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Search and add products to purchase
          </p>
        </CardContent>
      </Card>
    );
  }

  const calculateItemGst = (item: CartItem) => {
    const total = parseFloat(item.unitPrice) * item.quantity;
    return calculateGstFromInclusive(total, parseFloat(item.gstPercent));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between gap-4">
          <span>Purchase Cart</span>
          <Badge variant="secondary">{cart.length} items</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y max-h-[500px] overflow-y-auto">
          {cart.map((item) => {
            const gstCalc = calculateItemGst(item);
            return (
              <div key={item.productId} className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.product.name}</p>
                    {item.skuCode && (
                      <Badge variant="outline" className="text-xs mt-1">
                        {item.skuCode}
                      </Badge>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      GST: {item.gstPercent}%
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold">{formatCurrency(gstCalc.total.toString())}</p>
                    <p className="text-xs text-muted-foreground">
                      GST: {formatCurrency((gstCalc.cgst + gstCalc.sgst).toString())}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 gap-2">
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.unitPrice}
                      onChange={(e) => onUpdatePrice(item.productId, e.target.value)}
                      className="w-24 h-8 text-sm font-mono text-right"
                      data-testid={`input-price-purchase-${item.productId}`}
                    />
                    <span className="text-muted-foreground text-xs">x</span>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      data-testid={`button-decrease-purchase-${item.productId}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center font-medium text-sm">{item.quantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                      data-testid={`button-increase-purchase-${item.productId}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => onRemoveItem(item.productId)}
                    data-testid={`button-remove-purchase-${item.productId}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Purchase() {
  const { toast } = useToast();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Party | null>(null);
  const [paymentMode, setPaymentMode] = useState<string>("cash");
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [paidAmount, setPaidAmount] = useState<string>("");
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState<string>("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [discountMode, setDiscountMode] = useState<"cash" | "percent">("cash");
  const [discountValue, setDiscountValue] = useState<string>("");
  const [roundOff, setRoundOff] = useState<string>("");

  const { data: parties } = useQuery<Party[]>({
    queryKey: ["/api/parties"],
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (data: unknown) => {
      return apiRequest("POST", "/api/invoices", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parties"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      toast({ title: "Purchase invoice created successfully" });
      setCart([]);
      setSelectedSupplier(null);
      setPaidAmount("");
      setSupplierInvoiceNumber("");
      setCheckoutOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create purchase invoice",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addToCart = (product: ProductWithRelations) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          product,
          skuCode: product.skus?.[0]?.code,
          quantity: 1,
          unitPrice: product.purchasePrice,
          gstPercent: product.gstPercent,
        },
      ];
    });
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity < 1) return;
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const updatePrice = (productId: number, price: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, unitPrice: price } : item
      )
    );
  };

  const removeItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const cartTotals = useMemo(() => {
    let subtotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;

    cart.forEach((item) => {
      const itemTotal = parseFloat(item.unitPrice) * item.quantity;
      const gst = calculateGstFromInclusive(itemTotal, parseFloat(item.gstPercent));
      subtotal += gst.taxableAmount;
      cgstTotal += gst.cgst;
      sgstTotal += gst.sgst;
    });

    const total = subtotal + cgstTotal + sgstTotal;
    
    // Calculate discount amount
    let discountAmount = 0;
    const discountVal = parseFloat(discountValue) || 0;
    if (discountMode === "percent") {
      discountAmount = (total * discountVal) / 100;
    } else {
      discountAmount = discountVal;
    }
    discountAmount = Math.min(discountAmount, total);
    
    const afterDiscount = total - discountAmount;
    const roundOffAmount = parseFloat(roundOff) || 0;
    const grandTotal = afterDiscount + roundOffAmount;
    
    const paid = parseFloat(paidAmount) || 0;
    const balance = grandTotal - paid;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      cgstTotal: Math.round(cgstTotal * 100) / 100,
      sgstTotal: Math.round(sgstTotal * 100) / 100,
      total: Math.round(total * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      roundOffAmount: Math.round(roundOffAmount * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
      paid,
      balance: Math.round(balance * 100) / 100,
    };
  }, [cart, paidAmount, discountMode, discountValue, roundOff]);

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Add products to create a purchase invoice",
        variant: "destructive",
      });
      return;
    }

    if (!selectedSupplier) {
      toast({
        title: "Select a supplier",
        description: "Please select a supplier for this purchase",
        variant: "destructive",
      });
      return;
    }

    const isCashPurchase = !selectedSupplier || paymentMode === "cash";
    const invoiceData = {
      transactionType: "purchase",
      invoiceDate: new Date().toISOString().split("T")[0],
      partyId: selectedSupplier?.id,
      partyName: selectedSupplier?.name || "Cash Purchase",
      isCashSale: isCashPurchase,
      subtotal: cartTotals.subtotal.toFixed(2),
      cgstAmount: cartTotals.cgstTotal.toFixed(2),
      sgstAmount: cartTotals.sgstTotal.toFixed(2),
      totalAmount: cartTotals.total.toFixed(2),
      discountMode,
      discountValue: discountValue || "0",
      discountAmount: cartTotals.discountAmount.toFixed(2),
      roundOffAmount: cartTotals.roundOffAmount.toFixed(2),
      grandTotal: cartTotals.grandTotal.toFixed(2),
      receivedAmount: cartTotals.paid.toFixed(2),
      balanceAmount: cartTotals.balance.toFixed(2),
      paymentMode,
      accountId: selectedAccount ? parseInt(selectedAccount) : null,
      financialYear: getCurrentFinancialYear(),
      supplierInvoiceNumber: supplierInvoiceNumber || null,
      items: cart.map((item) => {
        const gst = calculateGstFromInclusive(
          parseFloat(item.unitPrice) * item.quantity,
          parseFloat(item.gstPercent)
        );
        return {
          productId: item.productId,
          skuCode: item.skuCode,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          gstPercent: item.gstPercent,
          taxableAmount: gst.taxableAmount.toFixed(2),
          cgstAmount: gst.cgst.toFixed(2),
          sgstAmount: gst.sgst.toFixed(2),
          totalAmount: gst.total.toFixed(2),
        };
      }),
    };

    createInvoiceMutation.mutate(invoiceData);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Purchase</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Purchase inventory from parties
          </p>
        </div>
        <Button
          onClick={() => setCheckoutOpen(true)}
          disabled={cart.length === 0}
          data-testid="button-open-purchase-checkout"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Checkout ({cart.length})
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Select Supplier</CardTitle>
            </CardHeader>
            <CardContent>
              <Select
                value={selectedSupplier?.id?.toString() || ""}
                onValueChange={(v) => {
                  const party = parties?.find((p) => p.id.toString() === v);
                  setSelectedSupplier(party || null);
                }}
              >
                <SelectTrigger data-testid="select-party">
                  <SelectValue placeholder="Select party..." />
                </SelectTrigger>
                <SelectContent>
                  {parties?.map((party) => (
                    <SelectItem key={party.id} value={party.id.toString()}>
                      {party.name}
                      {party.gstin && (
                        <span className="text-muted-foreground ml-2">({party.gstin})</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedSupplier && (
                <div className="mt-3 p-3 bg-muted/50 rounded-md">
                  <p className="text-sm font-medium">{selectedSupplier.name}</p>
                  {selectedSupplier.gstin && (
                    <p className="text-xs text-muted-foreground">GSTIN: {selectedSupplier.gstin}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Balance: {formatCurrency(selectedSupplier.currentBalance)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Add Products</CardTitle>
            </CardHeader>
            <CardContent>
              <ProductSearch onAddToCart={addToCart} />
            </CardContent>
          </Card>
        </div>

        <div>
          <PurchaseCart
            cart={cart}
            onUpdateQuantity={updateQuantity}
            onUpdatePrice={updatePrice}
            onRemoveItem={removeItem}
          />
          
          {cart.length > 0 && (
            <Card className="mt-4">
              <CardContent className="pt-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(cartTotals.subtotal.toString())}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GST (CGST + SGST)</span>
                    <span>{formatCurrency((cartTotals.cgstTotal + cartTotals.sgstTotal).toString())}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-semibold text-base">
                    <span>Total</span>
                    <span>{formatCurrency(cartTotals.total.toString())}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Purchase</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Supplier Invoice Number</label>
              <Input
                placeholder="Enter supplier's invoice number..."
                value={supplierInvoiceNumber}
                onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
                data-testid="input-supplier-invoice"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Payment Mode</label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger data-testid="select-payment-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="credit">On Credit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentMode !== "credit" && (
              <div>
                <label className="text-sm font-medium">Select Account</label>
                <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                  <SelectTrigger data-testid="select-account">
                    <SelectValue placeholder="Select account..." />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts
                      ?.filter((a) => paymentMode === "cash" ? a.type === "cash" : a.type === "bank")
                      .map((account) => (
                        <SelectItem key={account.id} value={account.id.toString()}>
                          {account.name} ({formatCurrency(account.balance)})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(cartTotals.subtotal.toString())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">GST</span>
                <span>{formatCurrency((cartTotals.cgstTotal + cartTotals.sgstTotal).toString())}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>Total (before discount)</span>
                <span>{formatCurrency(cartTotals.total.toString())}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm w-20">Discount</label>
              <Select
                value={discountMode}
                onValueChange={(v) => setDiscountMode(v as "cash" | "percent")}
              >
                <SelectTrigger className="w-24" data-testid="select-discount-mode-purchase">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="percent">%</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="flex-1 font-mono"
                data-testid="input-discount-value-purchase"
              />
            </div>
            {cartTotals.discountAmount > 0 && (
              <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                <span>Discount Applied</span>
                <span className="font-mono">-{formatCurrency(cartTotals.discountAmount.toString())}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <label className="text-sm w-20">Round Off</label>
              <Input
                type="number"
                step="0.01"
                placeholder="0"
                value={roundOff}
                onChange={(e) => setRoundOff(e.target.value)}
                className="flex-1 font-mono"
                data-testid="input-round-off-purchase"
              />
            </div>
            {cartTotals.roundOffAmount !== 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Round Off</span>
                <span className="font-mono">
                  {cartTotals.roundOffAmount >= 0 ? "+" : ""}{formatCurrency(cartTotals.roundOffAmount.toString())}
                </span>
              </div>
            )}

            <Separator />

            <div className="flex justify-between font-semibold text-base">
              <span>Grand Total</span>
              <span>{formatCurrency(cartTotals.grandTotal.toString())}</span>
            </div>

            <div>
              <label className="text-sm font-medium">Amount Paid</label>
              <Input
                type="number"
                placeholder={cartTotals.grandTotal.toString()}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                data-testid="input-paid-amount"
              />
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Paid</span>
                <span>{formatCurrency(cartTotals.paid.toString())}</span>
              </div>
              <div className="flex justify-between font-semibold text-destructive">
                <span>Balance Due</span>
                <span>{formatCurrency(cartTotals.balance.toString())}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCheckout}
              disabled={createInvoiceMutation.isPending}
              data-testid="button-create-purchase"
            >
              {createInvoiceMutation.isPending ? "Creating..." : "Create Purchase"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSearch, useLocation } from "wouter";
import { Html5Qrcode } from "html5-qrcode";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Receipt,
  User,
  CreditCard,
  Banknote,
  ScanLine,
  Camera,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
  const [scanDialogOpen, setScanDialogOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanCode, setScanCode] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const { toast } = useToast();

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

  const searchAndAddProduct = async (code: string) => {
    if (!code.trim()) return;
    
    try {
      const res = await fetch(`/api/products?search=${encodeURIComponent(code.trim())}`, { 
        credentials: "include" 
      });
      if (!res.ok) throw new Error("Failed to search product");
      const results: ProductWithRelations[] = await res.json();
      
      if (results.length === 0) {
        toast({
          title: "Product not found",
          description: `No product found with code: ${code}`,
          variant: "destructive",
        });
      } else if (results.length === 1) {
        if (results[0].stockQuantity > 0) {
          onAddToCart(results[0]);
          toast({ title: `Added ${results[0].name} to cart` });
          closeScanDialog();
        } else {
          toast({
            title: "Out of stock",
            description: `${results[0].name} is out of stock`,
            variant: "destructive",
          });
        }
      } else {
        setSearch(code);
        closeScanDialog();
        toast({ title: `Found ${results.length} products`, description: "Select from the list below" });
      }
    } catch (error) {
      toast({
        title: "Search failed",
        description: "Could not search for the scanned code",
        variant: "destructive",
      });
    }
  };

  const startScanner = async () => {
    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;
      
      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          await stopScanner();
          searchAndAddProduct(decodedText);
        },
        () => {}
      );
      setIsScanning(true);
    } catch (err) {
      toast({
        title: "Camera error",
        description: "Could not access camera. Please check permissions or use manual entry.",
        variant: "destructive",
      });
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {}
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  const closeScanDialog = async () => {
    await stopScanner();
    setScanDialogOpen(false);
    setScanCode("");
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by SKU or product name... (min 2 chars)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-12 text-base"
            data-testid="input-product-search"
          />
        </div>
        <Button
          variant="outline"
          className="h-12 px-4"
          onClick={() => setScanDialogOpen(true)}
          data-testid="button-scan-barcode"
        >
          <ScanLine className="h-5 w-5 mr-2" />
          Scan
        </Button>
      </div>

      <Dialog open={scanDialogOpen} onOpenChange={(open) => {
        if (!open) closeScanDialog();
        else setScanDialogOpen(true);
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Scan QR/Barcode
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div 
              id="qr-reader" 
              className="w-full bg-muted rounded-lg overflow-hidden"
              style={{ minHeight: isScanning ? "300px" : "0px" }}
            />
            
            {!isScanning && (
              <Button 
                onClick={startScanner} 
                className="w-full"
                data-testid="button-start-camera"
              >
                <Camera className="h-4 w-4 mr-2" />
                Start Camera Scanner
              </Button>
            )}
            
            {isScanning && (
              <Button 
                variant="outline" 
                onClick={stopScanner} 
                className="w-full"
              >
                <X className="h-4 w-4 mr-2" />
                Stop Camera
              </Button>
            )}
            
            <Separator />
            
            <div>
              <Label className="text-sm text-muted-foreground mb-2 block">
                Or enter code manually:
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter barcode/SKU..."
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      searchAndAddProduct(scanCode);
                    }
                  }}
                  className="flex-1 font-mono"
                  data-testid="input-scan-code"
                />
                <Button onClick={() => searchAndAddProduct(scanCode)} data-testid="button-scan-submit">
                  Search
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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
                      if (product.stockQuantity > 0) {
                        onAddToCart(product);
                      }
                    }}
                    data-testid={`search-result-${product.id}`}
                  >
                    <div className="flex-1">
                      <p className="font-medium">{product.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">
                          {product.brand?.name}
                        </span>
                        {product.skus?.slice(0, 2).map((sku) => (
                          <Badge
                            key={sku.id}
                            variant="outline"
                            className="font-mono text-xs"
                          >
                            {sku.code}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium">
                        {formatCurrency(product.salePrice)}
                      </p>
                      <p
                        className={`text-xs ${
                          product.stockQuantity > 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        Stock: {product.stockQuantity}
                      </p>
                    </div>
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

function CartView({
  cart,
  updateQuantity,
  updatePrice,
  removeItem,
}: {
  cart: CartItem[];
  updateQuantity: (productId: number, quantity: number) => void;
  updatePrice: (productId: number, price: string) => void;
  removeItem: (productId: number) => void;
}) {
  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <ShoppingCart className="h-16 w-16 text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium">Cart is empty</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Search and add products to start billing
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {cart.map((item) => (
        <div
          key={item.productId}
          className="flex items-center gap-3 p-3 rounded-md bg-muted/30"
          data-testid={`cart-item-${item.productId}`}
        >
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{item.product.name}</p>
            <p className="text-xs text-muted-foreground">
              GST: {item.gstPercent}%
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={item.unitPrice}
              onChange={(e) => updatePrice(item.productId, e.target.value)}
              className="w-20 h-8 text-xs font-mono text-right"
              data-testid={`input-price-${item.productId}`}
            />
            <span className="text-muted-foreground text-xs">x</span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
              disabled={item.quantity <= 1}
              data-testid={`button-decrease-${item.productId}`}
            >
              <Minus className="h-3 w-3" />
            </Button>
            <span className="w-6 text-center font-mono text-sm">
              {item.quantity}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
              disabled={item.quantity >= item.product.stockQuantity}
              data-testid={`button-increase-${item.productId}`}
            >
              <Plus className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive"
              onClick={() => removeItem(item.productId)}
              data-testid={`button-remove-${item.productId}`}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
          <div className="w-20 text-right">
            <span className="font-mono font-medium text-sm">
              {formatCurrency(
                parseFloat(item.unitPrice) * item.quantity
              )}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function PaymentDialog({
  open,
  onOpenChange,
  cart,
  onComplete,
  saleOrderId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cart: CartItem[];
  onComplete: () => void;
  saleOrderId: number | null;
}) {
  const { toast } = useToast();
  const [partyType, setPartyType] = useState<"cash" | "party">("cash");
  const [selectedPartyId, setSelectedPartyId] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<"cash" | "bank">("cash");
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [receivedAmount, setReceivedAmount] = useState("");
  const [discountMode, setDiscountMode] = useState<"cash" | "percent">("cash");
  const [discountValue, setDiscountValue] = useState<string>("");
  const [roundOff, setRoundOff] = useState<string>("");

  const { data: parties } = useQuery<Party[]>({
    queryKey: ["/api/parties"],
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  const totals = useMemo(() => {
    let subtotal = 0;
    let totalCgst = 0;
    let totalSgst = 0;

    cart.forEach((item) => {
      const lineTotal = parseFloat(item.unitPrice) * item.quantity;
      const gstBreakup = calculateGstFromInclusive(lineTotal, item.gstPercent);
      subtotal += gstBreakup.taxableAmount;
      totalCgst += gstBreakup.cgst;
      totalSgst += gstBreakup.sgst;
    });

    const rawTotal = subtotal + totalCgst + totalSgst;
    
    // Calculate discount amount
    let discountAmount = 0;
    const discountVal = parseFloat(discountValue) || 0;
    if (discountMode === "percent") {
      discountAmount = (rawTotal * discountVal) / 100;
    } else {
      discountAmount = discountVal;
    }
    discountAmount = Math.min(discountAmount, rawTotal); // Can't discount more than total
    
    const afterDiscount = rawTotal - discountAmount;
    const roundOffAmount = parseFloat(roundOff) || 0;
    const grandTotal = afterDiscount + roundOffAmount;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      cgst: Math.round(totalCgst * 100) / 100,
      sgst: Math.round(totalSgst * 100) / 100,
      total: Math.round(rawTotal * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      roundOffAmount: Math.round(roundOffAmount * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
    };
  }, [cart, discountMode, discountValue, roundOff]);

  const filteredAccounts = accounts?.filter((a) => a.type === paymentMode);
  
  // Auto-select first account when payment mode changes or accounts load
  useEffect(() => {
    if (filteredAccounts && filteredAccounts.length > 0) {
      // Check if current selection is valid for this payment mode
      const currentAccountValid = filteredAccounts.some(a => a.id.toString() === selectedAccountId);
      if (!currentAccountValid) {
        setSelectedAccountId(filteredAccounts[0].id.toString());
      }
    }
  }, [filteredAccounts, paymentMode]);
  
  const selectedAccount = accounts?.find((a) => a.id.toString() === selectedAccountId);

  const createInvoiceMutation = useMutation({
    mutationFn: async () => {
      const items = cart.map((item) => {
        const lineTotal = parseFloat(item.unitPrice) * item.quantity;
        const gstBreakup = calculateGstFromInclusive(lineTotal, item.gstPercent);
        return {
          productId: item.productId,
          skuCode: item.skuCode,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          gstPercent: item.gstPercent,
          taxableAmount: gstBreakup.taxableAmount.toString(),
          cgstAmount: gstBreakup.cgst.toString(),
          sgstAmount: gstBreakup.sgst.toString(),
          totalAmount: lineTotal.toString(),
        };
      });

      const selectedParty = parties?.find(
        (p) => p.id.toString() === selectedPartyId
      );

      return apiRequest("POST", "/api/invoices", {
        invoiceDate: new Date().toISOString().split("T")[0],
        partyId: partyType === "party" ? parseInt(selectedPartyId) : null,
        partyName: partyType === "party" ? selectedParty?.name : "Cash Sale",
        isCashSale: partyType === "cash",
        subtotal: totals.subtotal.toString(),
        cgstAmount: totals.cgst.toString(),
        sgstAmount: totals.sgst.toString(),
        totalAmount: totals.total.toString(),
        discountMode,
        discountValue: discountValue || "0",
        discountAmount: totals.discountAmount.toString(),
        roundOffAmount: totals.roundOffAmount.toString(),
        grandTotal: totals.grandTotal.toString(),
        receivedAmount: receivedAmount || totals.grandTotal.toString(),
        balanceAmount: (
          totals.grandTotal - parseFloat(receivedAmount || totals.grandTotal.toString())
        ).toString(),
        paymentMode,
        accountId: selectedAccountId ? parseInt(selectedAccountId) : null,
        financialYear: getCurrentFinancialYear(),
        saleOrderId: saleOrderId,
        items,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sale-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parties"] });
      toast({ title: "Invoice created successfully" });
      onComplete();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create invoice",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const canProceed =
    partyType === "cash" ||
    (partyType === "party" && selectedPartyId);

  const isCreditAllowed =
    partyType === "party" && parseFloat(receivedAmount || "0") < totals.grandTotal;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg flex flex-col max-h-[90vh]">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Complete Sale
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto flex-1 pr-2">
          <div>
            <Label className="text-sm font-medium">Party Type</Label>
            <RadioGroup
              value={partyType}
              onValueChange={(v) => setPartyType(v as "cash" | "party")}
              className="flex gap-4 mt-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="cash" id="cash" />
                <Label htmlFor="cash" className="cursor-pointer">
                  Cash Sale
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="party" id="party" />
                <Label htmlFor="party" className="cursor-pointer">
                  Registered Party
                </Label>
              </div>
            </RadioGroup>
          </div>

          {partyType === "party" && (
            <div>
              <Label>Select Party</Label>
              <Select
                value={selectedPartyId}
                onValueChange={setSelectedPartyId}
              >
                <SelectTrigger className="mt-2" data-testid="select-party">
                  <SelectValue placeholder="Choose party" />
                </SelectTrigger>
                <SelectContent>
                  {parties?.map((party) => (
                    <SelectItem key={party.id} value={party.id.toString()}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {party.name}
                        {party.gstin && (
                          <span className="text-xs text-muted-foreground">
                            ({party.gstin})
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Taxable Amount</span>
              <span className="font-mono">{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">CGST</span>
              <span className="font-mono">{formatCurrency(totals.cgst)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">SGST</span>
              <span className="font-mono">{formatCurrency(totals.sgst)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-sm font-medium">
              <span>Total (before discount)</span>
              <span className="font-mono">{formatCurrency(totals.total)}</span>
            </div>
            
            <div className="flex items-center gap-2 mt-3">
              <Label className="text-sm w-20">Discount</Label>
              <Select
                value={discountMode}
                onValueChange={(v) => setDiscountMode(v as "cash" | "percent")}
              >
                <SelectTrigger className="w-24" data-testid="select-discount-mode">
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
                data-testid="input-discount-value"
              />
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                <span>Discount Applied</span>
                <span className="font-mono">-{formatCurrency(totals.discountAmount)}</span>
              </div>
            )}
            
            <div className="flex items-center gap-2 mt-2">
              <Label className="text-sm w-20">Round Off</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0"
                value={roundOff}
                onChange={(e) => setRoundOff(e.target.value)}
                className="flex-1 font-mono"
                data-testid="input-round-off"
              />
            </div>
            {totals.roundOffAmount !== 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Round Off</span>
                <span className="font-mono">
                  {totals.roundOffAmount >= 0 ? "+" : ""}{formatCurrency(totals.roundOffAmount)}
                </span>
              </div>
            )}
            
            <Separator />
            <div className="flex justify-between text-lg font-semibold">
              <span>Grand Total</span>
              <span className="font-mono" data-testid="text-total-amount">
                {formatCurrency(totals.grandTotal)}
              </span>
            </div>
          </div>

          <Separator />

          <div>
            <Label className="text-sm font-medium">Payment Mode</Label>
            <RadioGroup
              value={paymentMode}
              onValueChange={(v) => {
                setPaymentMode(v as "cash" | "bank");
                setSelectedAccountId("");
              }}
              className="flex gap-4 mt-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="cash" id="pay-cash" />
                <Label
                  htmlFor="pay-cash"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Banknote className="h-4 w-4" />
                  Cash
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="bank" id="pay-bank" />
                <Label
                  htmlFor="pay-bank"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" />
                  Bank
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div>
            <Label>Select Account</Label>
            <Select
              value={selectedAccountId}
              onValueChange={setSelectedAccountId}
            >
              <SelectTrigger className="mt-2" data-testid="select-sale-account">
                <SelectValue placeholder="Choose account..." />
              </SelectTrigger>
              <SelectContent>
                {filteredAccounts?.map((account) => (
                  <SelectItem key={account.id} value={account.id.toString()}>
                    {account.name} ({formatCurrency(account.balance)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Amount Received</Label>
            <Input
              type="number"
              step="0.01"
              placeholder={totals.grandTotal.toString()}
              value={receivedAmount}
              onChange={(e) => setReceivedAmount(e.target.value)}
              className="mt-2 font-mono"
              data-testid="input-received-amount"
            />
            {isCreditAllowed && (
              <p className="text-xs text-orange-600 mt-1">
                Balance of{" "}
                {formatCurrency(
                  totals.grandTotal - parseFloat(receivedAmount || "0")
                )}{" "}
                will be added to party ledger
              </p>
            )}
            {partyType === "cash" &&
              receivedAmount &&
              parseFloat(receivedAmount) < totals.grandTotal && (
                <p className="text-xs text-destructive mt-1">
                  Cash sales require full payment
                </p>
              )}
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => createInvoiceMutation.mutate()}
            disabled={
              !canProceed ||
              createInvoiceMutation.isPending ||
              (partyType === "cash" &&
                !!receivedAmount &&
                parseFloat(receivedAmount) < totals.grandTotal)
            }
            data-testid="button-complete-sale"
          >
            {createInvoiceMutation.isPending ? "Processing..." : "Complete Sale"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Sales() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [isLoadingFromOrder, setIsLoadingFromOrder] = useState(false);
  const [processedOrderIds, setProcessedOrderIds] = useState<Set<number>>(new Set());
  const [currentSaleOrderId, setCurrentSaleOrderId] = useState<number | null>(null);
  const searchString = useSearch();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Load from sale order if query param is present
  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const saleOrderId = params.get("saleOrderId");
    
    if (!saleOrderId || isLoadingFromOrder) return;
    
    const orderId = parseInt(saleOrderId);
    if (processedOrderIds.has(orderId)) return;
    
    setIsLoadingFromOrder(true);
    
    // Fetch sale order and load items into cart
    fetch(`/api/sale-orders/${orderId}`, { credentials: "include" })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load sale order");
        return res.json();
      })
      .then(async (order) => {
        if (order && order.items && order.items.length > 0) {
          // Fetch products to get full product data
          const products = await Promise.all(
            order.items.map((item: any) =>
              fetch(`/api/products/${item.productId}`, { credentials: "include" })
                .then(res => {
                  if (!res.ok) return null;
                  return res.json();
                })
                .catch(() => null)
            )
          );
          
          const cartItems: CartItem[] = order.items
            .map((item: any, index: number) => {
              const product = products[index];
              if (!product) return null;
              return {
                productId: item.productId,
                product,
                skuCode: item.skuCode,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                gstPercent: item.gstPercent,
              };
            })
            .filter(Boolean) as CartItem[];
          
          if (cartItems.length > 0) {
            setCart(cartItems);
            setCurrentSaleOrderId(orderId);
            setProcessedOrderIds(prev => new Set(prev).add(orderId));
            setLocation("/sales", { replace: true });
            const skippedCount = order.items.length - cartItems.length;
            if (skippedCount > 0) {
              toast({ 
                title: "Partially loaded", 
                description: `${cartItems.length} items loaded. ${skippedCount} items skipped (products not found).`,
              });
            } else {
              toast({ title: "Loaded", description: `${cartItems.length} items loaded from sale order` });
            }
          } else {
            setProcessedOrderIds(prev => new Set(prev).add(orderId));
            setLocation("/sales", { replace: true });
            toast({ 
              title: "Error", 
              description: "Could not load products from sale order - products may have been deleted", 
              variant: "destructive" 
            });
          }
        }
      })
      .catch((error) => {
        console.error(error);
        setProcessedOrderIds(prev => new Set(prev).add(orderId));
        setLocation("/sales", { replace: true });
        toast({ 
          title: "Error", 
          description: "Failed to load sale order", 
          variant: "destructive" 
        });
      })
      .finally(() => {
        setIsLoadingFromOrder(false);
      });
  }, [searchString, isLoadingFromOrder, processedOrderIds, setLocation, toast]);

  const addToCart = (product: ProductWithRelations) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      let newCart: CartItem[];
      if (existing) {
        if (existing.quantity < product.stockQuantity) {
          newCart = prev.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        } else {
          return prev;
        }
      } else {
        newCart = [
          ...prev,
          {
            productId: product.id,
            product,
            skuCode: product.skus?.[0]?.code,
            quantity: 1,
            unitPrice: product.salePrice,
            gstPercent: product.gstPercent,
          },
        ];
      }
      return newCart;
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

  const clearCart = () => {
    setCart([]);
  };

  const cartTotal = useMemo(() => {
    return cart.reduce(
      (sum, item) => sum + parseFloat(item.unitPrice) * item.quantity,
      0
    );
  }, [cart]);

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6">
      <div className="flex-1 lg:w-2/3 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Sales</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create new invoice
          </p>
        </div>

        <ProductSearch onAddToCart={addToCart} />

        <Card className="flex-1">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Cart ({cart.length} items)
            </CardTitle>
            {cart.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCart}
                className="text-destructive"
                data-testid="button-clear-cart"
              >
                Clear All
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <CartView
              cart={cart}
              updateQuantity={updateQuantity}
              updatePrice={updatePrice}
              removeItem={removeItem}
            />
          </CardContent>
        </Card>
      </div>

      <div className="lg:w-1/3">
        <Card className="sticky top-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              Invoice Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Items</span>
                <span>{cart.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Quantity</span>
                <span>
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-xl font-bold">
                <span>Total</span>
                <span className="font-mono" data-testid="text-cart-total">
                  {formatCurrency(cartTotal)}
                </span>
              </div>
            </div>

            <Button
              className="w-full h-12 text-base"
              disabled={cart.length === 0}
              onClick={() => setPaymentDialogOpen(true)}
              data-testid="button-proceed-payment"
            >
              <Receipt className="h-5 w-5 mr-2" />
              Proceed to Payment
            </Button>

            <div className="text-xs text-center text-muted-foreground">
              Press F9 for quick payment
            </div>
          </CardContent>
        </Card>
      </div>

      <PaymentDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        cart={cart}
        onComplete={() => {
          clearCart();
          setCurrentSaleOrderId(null);
        }}
        saleOrderId={currentSaleOrderId}
      />
    </div>
  );
}

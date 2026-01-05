import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Download,
  FileText,
  Package,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import type { InvoiceWithRelations, ProductWithRelations, Party } from "@shared/schema";

function SalesRegister() {
  const { data: invoices, isLoading } = useQuery<InvoiceWithRelations[]>({
    queryKey: ["/api/invoices", "sale"],
    queryFn: async () => {
      const res = await fetch("/api/invoices?transactionType=sale", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch invoices");
      return res.json();
    },
  });

  const totals = invoices?.reduce(
    (acc, inv) => ({
      subtotal: acc.subtotal + Number(inv.subtotal),
      cgst: acc.cgst + Number(inv.cgstAmount),
      sgst: acc.sgst + Number(inv.sgstAmount),
      total: acc.total + Number(inv.totalAmount),
      received: acc.received + Number(inv.receivedAmount),
      // Only count outstanding from unpaid/partial invoices
      balance: acc.balance + (inv.status !== "paid" ? Number(inv.balanceAmount) : 0),
    }),
    { subtotal: 0, cgst: 0, sgst: 0, total: 0, received: 0, balance: 0 }
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Sales</p>
            <p className="text-2xl font-semibold font-mono">{formatCurrency(totals?.total || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">GST Collected</p>
            <p className="text-2xl font-semibold font-mono">
              {formatCurrency((totals?.cgst || 0) + (totals?.sgst || 0))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Amount Received</p>
            <p className="text-2xl font-semibold font-mono text-green-600">
              {formatCurrency(totals?.received || 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Outstanding</p>
            <p className="text-2xl font-semibold font-mono text-red-600">
              {formatCurrency(totals?.balance || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left py-3 px-4">Invoice #</th>
                  <th className="text-left py-3 px-4">Date</th>
                  <th className="text-left py-3 px-4">Party</th>
                  <th className="text-right py-3 px-4">Taxable</th>
                  <th className="text-right py-3 px-4">CGST</th>
                  <th className="text-right py-3 px-4">SGST</th>
                  <th className="text-right py-3 px-4">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoices?.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-b-0">
                    <td className="py-3 px-4 font-mono">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {format(new Date(inv.invoiceDate), "dd MMM yyyy")}
                    </td>
                    <td className="py-3 px-4">{inv.partyName || "Cash"}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(inv.subtotal)}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(inv.cgstAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(inv.sgstAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono font-medium">
                      {formatCurrency(inv.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted/50 font-medium">
                  <td colSpan={3} className="py-3 px-4">Total</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.subtotal || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.cgst || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.sgst || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.total || 0)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PurchaseRegister() {
  const { data: invoices, isLoading } = useQuery<InvoiceWithRelations[]>({
    queryKey: ["/api/invoices", "purchase"],
    queryFn: async () => {
      const res = await fetch("/api/invoices?transactionType=purchase", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch invoices");
      return res.json();
    },
  });

  const totals = invoices?.reduce(
    (acc, inv) => ({
      subtotal: acc.subtotal + Number(inv.subtotal),
      cgst: acc.cgst + Number(inv.cgstAmount),
      sgst: acc.sgst + Number(inv.sgstAmount),
      total: acc.total + Number(inv.totalAmount),
      paid: acc.paid + Number(inv.receivedAmount),
      // Only count outstanding from unpaid/partial invoices
      balance: acc.balance + (inv.status !== "paid" ? Number(inv.balanceAmount) : 0),
    }),
    { subtotal: 0, cgst: 0, sgst: 0, total: 0, paid: 0, balance: 0 }
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Purchases</p>
            <p className="text-2xl font-semibold font-mono">{formatCurrency(totals?.total || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">GST Paid</p>
            <p className="text-2xl font-semibold font-mono">
              {formatCurrency((totals?.cgst || 0) + (totals?.sgst || 0))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Amount Paid</p>
            <p className="text-2xl font-semibold font-mono text-green-600">
              {formatCurrency(totals?.paid || 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Payable</p>
            <p className="text-2xl font-semibold font-mono text-red-600">
              {formatCurrency(totals?.balance || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left py-3 px-4">Invoice #</th>
                  <th className="text-left py-3 px-4">Date</th>
                  <th className="text-left py-3 px-4">Supplier</th>
                  <th className="text-right py-3 px-4">Taxable</th>
                  <th className="text-right py-3 px-4">CGST</th>
                  <th className="text-right py-3 px-4">SGST</th>
                  <th className="text-right py-3 px-4">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoices?.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-b-0">
                    <td className="py-3 px-4 font-mono">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {format(new Date(inv.invoiceDate), "dd MMM yyyy")}
                    </td>
                    <td className="py-3 px-4">{inv.partyName || "Cash"}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(inv.subtotal)}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(inv.cgstAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(inv.sgstAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono font-medium">
                      {formatCurrency(inv.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted/50 font-medium">
                  <td colSpan={3} className="py-3 px-4">Total</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.subtotal || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.cgst || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.sgst || 0)}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totals?.total || 0)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StockValuation() {
  const { data: products, isLoading } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products"],
  });

  const totalValue = products?.reduce((sum, p) => {
    return sum + p.stockQuantity * parseFloat(p.purchasePrice);
  }, 0) || 0;

  const totalSaleValue = products?.reduce((sum, p) => {
    return sum + p.stockQuantity * parseFloat(p.salePrice);
  }, 0) || 0;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Products</p>
            <p className="text-2xl font-semibold">{products?.length || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Stock Value (Cost)</p>
            <p className="text-2xl font-semibold font-mono">{formatCurrency(totalValue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Stock Value (Sale)</p>
            <p className="text-2xl font-semibold font-mono text-green-600">{formatCurrency(totalSaleValue)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left py-3 px-4">Product</th>
                  <th className="text-left py-3 px-4">Brand</th>
                  <th className="text-right py-3 px-4">Stock</th>
                  <th className="text-right py-3 px-4">Purchase Price</th>
                  <th className="text-right py-3 px-4">Sale Price</th>
                  <th className="text-right py-3 px-4">Stock Value</th>
                </tr>
              </thead>
              <tbody>
                {products?.map((product) => (
                  <tr key={product.id} className="border-b last:border-b-0">
                    <td className="py-3 px-4">{product.name}</td>
                    <td className="py-3 px-4 text-muted-foreground">{product.brand?.name}</td>
                    <td className="py-3 px-4 text-right">{product.stockQuantity}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(product.purchasePrice)}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatCurrency(product.salePrice)}</td>
                    <td className="py-3 px-4 text-right font-mono font-medium">
                      {formatCurrency(product.stockQuantity * parseFloat(product.purchasePrice))}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted/50 font-medium">
                  <td colSpan={5} className="py-3 px-4">Total Stock Value</td>
                  <td className="py-3 px-4 text-right font-mono">{formatCurrency(totalValue)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function OutstandingReport() {
  const { data: parties, isLoading } = useQuery<Party[]>({
    queryKey: ["/api/parties"],
  });

  const partiesWithBalance = parties?.filter((p) => parseFloat(p.currentBalance) !== 0) || [];

  const totalReceivable = partiesWithBalance
    .filter((p) => parseFloat(p.currentBalance) > 0)
    .reduce((sum, p) => sum + parseFloat(p.currentBalance), 0);

  const totalPayable = partiesWithBalance
    .filter((p) => parseFloat(p.currentBalance) < 0)
    .reduce((sum, p) => sum + Math.abs(parseFloat(p.currentBalance)), 0);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Receivable</p>
            <p className="text-2xl font-semibold font-mono text-green-600">
              {formatCurrency(totalReceivable)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Payable</p>
            <p className="text-2xl font-semibold font-mono text-red-600">
              {formatCurrency(totalPayable)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Outstanding Balances</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left py-3 px-4">Party Name</th>
                  <th className="text-left py-3 px-4">Contact</th>
                  <th className="text-right py-3 px-4">Balance</th>
                  <th className="text-center py-3 px-4">Type</th>
                </tr>
              </thead>
              <tbody>
                {partiesWithBalance.map((party) => {
                  const balance = parseFloat(party.currentBalance);
                  return (
                    <tr key={party.id} className="border-b last:border-b-0">
                      <td className="py-3 px-4 font-medium">{party.name}</td>
                      <td className="py-3 px-4 text-muted-foreground">{party.phone || "-"}</td>
                      <td className={`py-3 px-4 text-right font-mono font-medium ${
                        balance > 0 ? "text-green-600" : "text-red-600"
                      }`}>
                        {formatCurrency(Math.abs(balance))}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {balance > 0 ? (
                          <span className="text-green-600 text-xs">Receivable</span>
                        ) : (
                          <span className="text-red-600 text-xs">Payable</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Reports() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Reports</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View business reports and analytics
        </p>
      </div>

      <Tabs defaultValue="sales-register" className="w-full">
        <TabsList className="flex-wrap">
          <TabsTrigger value="sales-register" data-testid="tab-sales-register">
            <FileText className="h-4 w-4 mr-2" />
            Sales Register
          </TabsTrigger>
          <TabsTrigger value="purchase-register" data-testid="tab-purchase-register">
            <FileText className="h-4 w-4 mr-2" />
            Purchase Register
          </TabsTrigger>
          <TabsTrigger value="stock-valuation" data-testid="tab-stock-valuation">
            <Package className="h-4 w-4 mr-2" />
            Stock Valuation
          </TabsTrigger>
          <TabsTrigger value="outstanding" data-testid="tab-outstanding">
            <Users className="h-4 w-4 mr-2" />
            Outstanding
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sales-register" className="mt-4">
          <SalesRegister />
        </TabsContent>
        <TabsContent value="purchase-register" className="mt-4">
          <PurchaseRegister />
        </TabsContent>
        <TabsContent value="stock-valuation" className="mt-4">
          <StockValuation />
        </TabsContent>
        <TabsContent value="outstanding" className="mt-4">
          <OutstandingReport />
        </TabsContent>
      </Tabs>
    </div>
  );
}

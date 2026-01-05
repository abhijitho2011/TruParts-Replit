import { useQuery } from "@tanstack/react-query";
import {
  Package,
  TrendingUp,
  AlertTriangle,
  DollarSign,
  ShoppingCart,
  Users,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { DashboardStats, Invoice, ProductWithRelations } from "@shared/schema";

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  trend?: "up" | "down";
  trendValue?: string;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>{value}</span>
            {trend && trendValue && (
              <span
                className={`flex items-center text-xs ${
                  trend === "up" ? "text-green-600" : "text-red-600"
                }`}
              >
                {trend === "up" ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {trendValue}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RecentSalesTable({
  invoices,
  loading,
}: {
  invoices: Invoice[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <ShoppingCart className="h-12 w-12 text-muted-foreground/50 mb-3" />
        <p className="text-sm text-muted-foreground">No recent sales</p>
        <p className="text-xs text-muted-foreground mt-1">
          Start by creating your first invoice
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Invoice #
            </th>
            <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Party
            </th>
            <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Amount
            </th>
            <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr
              key={invoice.id}
              className="border-b last:border-b-0 hover-elevate"
              data-testid={`row-invoice-${invoice.id}`}
            >
              <td className="py-3 px-2">
                <span className="font-mono text-sm">{invoice.invoiceNumber}</span>
              </td>
              <td className="py-3 px-2">
                <span className="text-sm">{invoice.partyName}</span>
              </td>
              <td className="py-3 px-2 text-right">
                <span className="font-mono text-sm">
                  {formatCurrency(invoice.totalAmount)}
                </span>
              </td>
              <td className="py-3 px-2 text-center">
                <Badge
                  variant={
                    invoice.status === "paid"
                      ? "default"
                      : invoice.status === "partial"
                      ? "secondary"
                      : "outline"
                  }
                  className="text-xs"
                >
                  {invoice.status}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LowStockTable({
  products,
  loading,
}: {
  products: ProductWithRelations[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Package className="h-12 w-12 text-muted-foreground/50 mb-3" />
        <p className="text-sm text-muted-foreground">All stock levels healthy</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Product
            </th>
            <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Stock
            </th>
            <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-2">
              Reorder
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr
              key={product.id}
              className="border-b last:border-b-0 hover-elevate"
              data-testid={`row-lowstock-${product.id}`}
            >
              <td className="py-3 px-2">
                <div>
                  <span className="text-sm font-medium">{product.name}</span>
                  <p className="text-xs text-muted-foreground">
                    {product.brand?.name}
                  </p>
                </div>
              </td>
              <td className="py-3 px-2 text-right">
                <span
                  className={`font-mono text-sm ${
                    product.stockQuantity <= 0
                      ? "text-red-600"
                      : "text-orange-600"
                  }`}
                >
                  {product.stockQuantity}
                </span>
              </td>
              <td className="py-3 px-2 text-right">
                <span className="font-mono text-sm text-muted-foreground">
                  {product.reorderLevel}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: recentInvoices, isLoading: invoicesLoading } = useQuery<
    Invoice[]
  >({
    queryKey: ["/api/invoices/recent"],
  });

  const { data: lowStockProducts, isLoading: lowStockLoading } = useQuery<
    ProductWithRelations[]
  >({
    queryKey: ["/api/products/low-stock"],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your business performance
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Sales Today"
          value={stats ? formatCurrency(stats.salesToday) : "-"}
          icon={TrendingUp}
          loading={statsLoading}
        />
        <StatCard
          title="Outstanding"
          value={stats ? formatCurrency(stats.totalOutstanding) : "-"}
          icon={DollarSign}
          loading={statsLoading}
        />
        <StatCard
          title="Low Stock Items"
          value={stats ? formatNumber(stats.lowStockCount) : "-"}
          icon={AlertTriangle}
          loading={statsLoading}
        />
        <StatCard
          title="Inventory Value"
          value={stats ? formatCurrency(stats.totalInventoryValue) : "-"}
          icon={Package}
          loading={statsLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
            <CardTitle className="text-lg font-semibold">Recent Sales</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <RecentSalesTable
              invoices={recentInvoices || []}
              loading={invoicesLoading}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
            <CardTitle className="text-lg font-semibold">Low Stock Alert</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <LowStockTable
              products={lowStockProducts || []}
              loading={lowStockLoading}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover-elevate cursor-pointer">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
              <ShoppingCart className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">New Sale</p>
              <p className="text-xs text-muted-foreground">Create invoice</p>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate cursor-pointer">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Add Product</p>
              <p className="text-xs text-muted-foreground">New inventory item</p>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate cursor-pointer">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Add Party</p>
              <p className="text-xs text-muted-foreground">New customer</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

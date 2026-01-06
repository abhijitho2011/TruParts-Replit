import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Package,
  ImageIcon,
  Filter,
  X,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatCurrency } from "@/lib/utils";
import type { CatalogueProduct, Make, Brand, Category } from "@shared/schema";

interface CatalogueResponse {
  success: boolean;
  count: number;
  products: CatalogueProduct[];
}

function ProductCard({
  product,
  onClick,
}: {
  product: CatalogueProduct;
  onClick: () => void;
}) {
  return (
    <Card
      className="cursor-pointer hover-elevate transition-all"
      onClick={onClick}
      data-testid={`card-catalogue-product-${product.id}`}
    >
      <CardContent className="p-4">
        <div className="flex gap-4">
          <div className="h-20 w-20 rounded-md border bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
            {product.imageUrls && product.imageUrls.length > 0 ? (
              <img
                src={product.imageUrls[0]}
                alt={product.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  e.currentTarget.parentElement?.querySelector(".fallback-icon")?.classList.remove("hidden");
                }}
              />
            ) : null}
            <ImageIcon className={`h-8 w-8 text-muted-foreground fallback-icon ${product.imageUrls && product.imageUrls.length > 0 ? "hidden" : ""}`} />
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate" data-testid={`text-product-name-${product.id}`}>
              {product.name}
            </h3>
            <p className="text-xs text-muted-foreground truncate">
              {product.brandName} | {product.makeName} {product.modelName}
            </p>
            <div className="flex flex-wrap gap-1 mt-2">
              {product.skus.slice(0, 2).map((sku) => (
                <Badge key={sku} variant="outline" className="text-xs font-mono">
                  {sku}
                </Badge>
              ))}
              {product.skus.length > 2 && (
                <Badge variant="secondary" className="text-xs">
                  +{product.skus.length - 2}
                </Badge>
              )}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="font-bold text-base" data-testid={`text-price-${product.id}`}>
                {formatCurrency(product.salePrice)}
              </span>
              <Badge variant={product.inStock ? "default" : "secondary"}>
                {product.inStock ? "In Stock" : "Out of Stock"}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ProductDetailDialog({
  product,
  open,
  onOpenChange,
}: {
  product: CatalogueProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {product.imageUrls && product.imageUrls.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {product.imageUrls.map((url, index) => (
                <div key={index} className="h-32 w-32 rounded-md border bg-muted flex-shrink-0 overflow-hidden">
                  <img
                    src={url}
                    alt={`${product.name} - Image ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Brand</p>
              <p className="font-medium">{product.brandName}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Category</p>
              <p className="font-medium">{product.categoryName} / {product.subCategoryName}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Vehicle Compatibility</p>
              <p className="font-medium">{product.makeName} {product.modelName} {product.variantName}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">HS Code</p>
              <p className="font-medium font-mono">{product.hsCode}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">GST Rate</p>
              <p className="font-medium">{product.gstPercent}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Availability</p>
              <Badge variant={product.inStock ? "default" : "secondary"}>
                {product.inStock ? `${product.stockQuantity} in Stock` : "Out of Stock"}
              </Badge>
            </div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-2">SKU / Part Numbers</p>
            <div className="flex flex-wrap gap-2">
              {product.skus.map((sku) => (
                <Badge key={sku} variant="outline" className="font-mono">
                  {sku}
                </Badge>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sale Price (Incl. GST)</span>
              <span className="text-2xl font-bold">{formatCurrency(product.salePrice)}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FilterSheet({
  filters,
  setFilters,
}: {
  filters: { makeId?: string; brandId?: string; categoryId?: string; inStock?: string };
  setFilters: (filters: { makeId?: string; brandId?: string; categoryId?: string; inStock?: string }) => void;
}) {
  const { data: makes } = useQuery<Make[]>({ queryKey: ["/api/makes"] });
  const { data: brands } = useQuery<Brand[]>({ queryKey: ["/api/brands"] });
  const { data: categories } = useQuery<Category[]>({ queryKey: ["/api/categories"] });

  const clearFilters = () => {
    setFilters({});
  };

  const hasFilters = filters.makeId || filters.brandId || filters.categoryId || filters.inStock;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" data-testid="button-catalogue-filters">
          <Filter className="h-4 w-4 mr-2" />
          Filters
          {hasFilters && (
            <Badge variant="secondary" className="ml-2">
              Active
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filter Products</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium">Make</label>
            <Select
              value={filters.makeId || "all"}
              onValueChange={(v) => setFilters({ ...filters, makeId: v === "all" ? undefined : v })}
            >
              <SelectTrigger data-testid="select-filter-make">
                <SelectValue placeholder="All Makes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Makes</SelectItem>
                {makes?.map((make) => (
                  <SelectItem key={make.id} value={make.id.toString()}>
                    {make.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Brand</label>
            <Select
              value={filters.brandId || "all"}
              onValueChange={(v) => setFilters({ ...filters, brandId: v === "all" ? undefined : v })}
            >
              <SelectTrigger data-testid="select-filter-brand">
                <SelectValue placeholder="All Brands" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Brands</SelectItem>
                {brands?.map((brand) => (
                  <SelectItem key={brand.id} value={brand.id.toString()}>
                    {brand.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Category</label>
            <Select
              value={filters.categoryId || "all"}
              onValueChange={(v) => setFilters({ ...filters, categoryId: v === "all" ? undefined : v })}
            >
              <SelectTrigger data-testid="select-filter-category">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories?.map((category) => (
                  <SelectItem key={category.id} value={category.id.toString()}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Stock Status</label>
            <Select
              value={filters.inStock || "all"}
              onValueChange={(v) => setFilters({ ...filters, inStock: v === "all" ? undefined : v })}
            >
              <SelectTrigger data-testid="select-filter-stock">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                <SelectItem value="true">In Stock Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasFilters && (
            <Button variant="outline" onClick={clearFilters} className="w-full">
              <X className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function CataloguePage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<{
    makeId?: string;
    brandId?: string;
    categoryId?: string;
    inStock?: string;
  }>({});
  const [selectedProduct, setSelectedProduct] = useState<CatalogueProduct | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const queryParams = new URLSearchParams();
  if (search) queryParams.set("search", search);
  if (filters.makeId) queryParams.set("makeId", filters.makeId);
  if (filters.brandId) queryParams.set("brandId", filters.brandId);
  if (filters.categoryId) queryParams.set("categoryId", filters.categoryId);
  if (filters.inStock) queryParams.set("inStock", filters.inStock);

  const { data, isLoading } = useQuery<CatalogueResponse>({
    queryKey: ["/api/catalogue/products", queryParams.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/catalogue/products?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch catalogue");
      return res.json();
    },
  });

  const catalogueUrl = typeof window !== "undefined" 
    ? `${window.location.origin}/catalogue` 
    : "/catalogue";

  const apiUrl = typeof window !== "undefined"
    ? `${window.location.origin}/api/catalogue/products`
    : "/api/catalogue/products";

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-catalogue-title">
            <Package className="h-6 w-6" />
            Product Catalogue
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            TruParts - True Quality Parts. Truly Priced Right.
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(catalogueUrl)}
            data-testid="button-copy-catalogue-link"
          >
            {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
            {copied ? "Copied!" : "Copy Link"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(apiUrl, "_blank")}
            data-testid="button-open-api"
          >
            <ExternalLink className="h-4 w-4 mr-1" />
            API
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">API Endpoint:</span>
            <code className="bg-muted px-2 py-1 rounded text-xs font-mono flex-1 truncate">
              {apiUrl}
            </code>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(apiUrl)}
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products, SKUs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-catalogue-search"
          />
        </div>
        <FilterSheet filters={filters} setFilters={setFilters} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <Skeleton className="h-20 w-20 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-6 w-1/3" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : data?.products && data.products.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground">
            Showing {data.count} product{data.count !== 1 ? "s" : ""}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={() => {
                  setSelectedProduct(product);
                  setDetailOpen(true);
                }}
              />
            ))}
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No Products Found</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Try adjusting your search or filters
            </p>
          </CardContent>
        </Card>
      )}

      <ProductDetailDialog
        product={selectedProduct}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Package,
  X,
  Grid3X3,
  List,
  Car,
  Tag,
  Boxes,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Moon,
  Sun,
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
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { useTheme } from "@/lib/theme-provider";
import type { CatalogueProduct, Make, Model, Variant, Brand, Category, SubCategory } from "@shared/schema";

interface CatalogueResponse {
  success: boolean;
  count: number;
  products: CatalogueProduct[];
}

function ProductCard({
  product,
  onClick,
  viewMode,
}: {
  product: CatalogueProduct;
  onClick: () => void;
  viewMode: "grid" | "list";
}) {
  if (viewMode === "list") {
    return (
      <Card
        className="cursor-pointer hover-elevate transition-all overflow-hidden group"
        onClick={onClick}
        data-testid={`card-catalogue-product-${product.id}`}
      >
        <CardContent className="p-0">
          <div className="flex items-stretch">
            <div className="h-28 w-28 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center overflow-hidden flex-shrink-0 relative">
              {product.imageUrls && product.imageUrls.length > 0 ? (
                <img
                  src={product.imageUrls[0]}
                  alt={product.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    e.currentTarget.parentElement?.querySelector(".fallback-icon")?.classList.remove("hidden");
                  }}
                />
              ) : null}
              <div className={`absolute inset-0 flex items-center justify-center fallback-icon ${product.imageUrls && product.imageUrls.length > 0 ? "hidden" : ""}`}>
                <Package className="h-10 w-10 text-muted-foreground/40" />
              </div>
              {product.imageUrls && product.imageUrls.length > 1 && (
                <Badge className="absolute bottom-1 right-1 text-xs px-1.5 py-0.5 bg-black/60 text-white border-0">
                  +{product.imageUrls.length - 1}
                </Badge>
              )}
            </div>
            
            <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-base truncate" data-testid={`text-product-name-${product.id}`}>
                    {product.name}
                  </h3>
                  <Badge 
                    variant={product.inStock ? "default" : "secondary"}
                    className={`flex-shrink-0 ${product.inStock ? "bg-green-600 hover:bg-green-700" : ""}`}
                  >
                    {product.inStock ? (
                      <><CheckCircle2 className="h-3 w-3 mr-1" /> In Stock</>
                    ) : (
                      <><XCircle className="h-3 w-3 mr-1" /> Out of Stock</>
                    )}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                  <Tag className="h-3 w-3" />
                  {product.brandName}
                  <span className="text-muted-foreground/50">|</span>
                  <Car className="h-3 w-3" />
                  {product.makeName} {product.modelName}
                </p>
              </div>
              
              <div className="flex items-center justify-between mt-2">
                <div className="flex flex-wrap gap-1">
                  {product.skus.slice(0, 3).map((sku) => (
                    <Badge key={sku} variant="outline" className="text-xs font-mono px-1.5 py-0">
                      {sku}
                    </Badge>
                  ))}
                  {product.skus.length > 3 && (
                    <Badge variant="secondary" className="text-xs px-1.5 py-0">
                      +{product.skus.length - 3}
                    </Badge>
                  )}
                </div>
                <span className="font-bold text-lg text-[#D9534F] flex items-center" data-testid={`text-price-${product.id}`}>
                  {formatCurrency(product.salePrice)}
                </span>
              </div>
            </div>
            
            <div className="flex items-center pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="cursor-pointer hover-elevate transition-all overflow-hidden group"
      onClick={onClick}
      data-testid={`card-catalogue-product-${product.id}`}
    >
      <div className="aspect-square bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center overflow-hidden relative">
        {product.imageUrls && product.imageUrls.length > 0 ? (
          <img
            src={product.imageUrls[0]}
            alt={product.name}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.style.display = "none";
              e.currentTarget.parentElement?.querySelector(".fallback-icon")?.classList.remove("hidden");
            }}
          />
        ) : null}
        <div className={`absolute inset-0 flex items-center justify-center fallback-icon ${product.imageUrls && product.imageUrls.length > 0 ? "hidden" : ""}`}>
          <Package className="h-16 w-16 text-muted-foreground/30" />
        </div>
        
        <Badge 
          variant={product.inStock ? "default" : "secondary"}
          className={`absolute top-2 right-2 ${product.inStock ? "bg-green-600 hover:bg-green-700" : ""}`}
        >
          {product.inStock ? "In Stock" : "Out of Stock"}
        </Badge>
        
        {product.imageUrls && product.imageUrls.length > 1 && (
          <Badge className="absolute bottom-2 right-2 text-xs px-1.5 py-0.5 bg-black/60 text-white border-0">
            +{product.imageUrls.length - 1} photos
          </Badge>
        )}
      </div>
      
      <CardContent className="p-4">
        <h3 className="font-semibold text-sm line-clamp-2 min-h-[2.5rem]" data-testid={`text-product-name-${product.id}`}>
          {product.name}
        </h3>
        
        <div className="mt-2 space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Tag className="h-3 w-3" />
            {product.brandName}
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Car className="h-3 w-3" />
            {product.makeName} {product.modelName}
          </p>
        </div>
        
        <Separator className="my-3" />
        
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {product.skus.slice(0, 1).map((sku) => (
              <Badge key={sku} variant="outline" className="text-xs font-mono">
                {sku}
              </Badge>
            ))}
            {product.skus.length > 1 && (
              <Badge variant="secondary" className="text-xs">
                +{product.skus.length - 1}
              </Badge>
            )}
          </div>
          <span className="font-bold text-lg text-[#D9534F]" data-testid={`text-price-${product.id}`}>
            {formatCurrency(product.salePrice)}
          </span>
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
  const [selectedImage, setSelectedImage] = useState(0);
  
  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <div className="grid md:grid-cols-2 gap-0">
          <div className="bg-gradient-to-br from-muted to-muted/50 p-6 flex flex-col items-center justify-center min-h-[300px]">
            <div className="w-full aspect-square rounded-lg overflow-hidden bg-background/50 flex items-center justify-center mb-4">
              {product.imageUrls && product.imageUrls.length > 0 ? (
                <img
                  src={product.imageUrls[selectedImage] || product.imageUrls[0]}
                  alt={product.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Package className="h-24 w-24 text-muted-foreground/30" />
              )}
            </div>
            
            {product.imageUrls && product.imageUrls.length > 1 && (
              <div className="flex gap-2 justify-center flex-wrap">
                {product.imageUrls.map((url, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`h-14 w-14 rounded-md border-2 overflow-hidden transition-all ${
                      selectedImage === index ? "border-[#D9534F] ring-2 ring-[#D9534F]/20" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} - Image ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <div className="p-6">
            <DialogHeader className="text-left">
              <div className="flex items-start gap-2">
                <Badge 
                  variant={product.inStock ? "default" : "secondary"}
                  className={`${product.inStock ? "bg-green-600" : ""}`}
                >
                  {product.inStock ? `${product.stockQuantity} in Stock` : "Out of Stock"}
                </Badge>
              </div>
              <DialogTitle className="text-xl mt-2">{product.name}</DialogTitle>
            </DialogHeader>
            
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Brand</p>
                  <p className="font-medium flex items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    {product.brandName}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Category</p>
                  <p className="font-medium flex items-center gap-2">
                    <Boxes className="h-4 w-4 text-muted-foreground" />
                    {product.categoryName}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Vehicle Compatibility</p>
                <div className="flex items-center gap-2 text-sm">
                  <Car className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{product.makeName}</span>
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  <span>{product.modelName}</span>
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-muted-foreground">{product.variantName}</span>
                </div>
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">HS Code</p>
                  <p className="font-mono text-sm">{product.hsCode}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">GST Rate</p>
                  <p className="font-medium">{product.gstPercent}%</p>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">SKU / Part Numbers</p>
                <div className="flex flex-wrap gap-2">
                  {product.skus.map((sku) => (
                    <Badge key={sku} variant="outline" className="font-mono text-sm px-3 py-1">
                      {sku}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div className="pt-4 mt-4 border-t bg-gradient-to-r from-[#D9534F]/5 to-transparent -mx-6 px-6 pb-2 rounded-b-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Sale Price</p>
                    <p className="text-sm text-muted-foreground">(Including GST)</p>
                  </div>
                  <span className="text-3xl font-bold text-[#D9534F] flex items-center">
                    {formatCurrency(product.salePrice)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ThemeToggleButton() {
  const { theme, setTheme } = useTheme();
  
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      data-testid="button-theme-toggle"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}

export default function PublicCataloguePage() {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState<{
    makeId?: string;
    modelId?: string;
    variantId?: string;
    categoryId?: string;
    subCategoryId?: string;
    brandId?: string;
  }>({});
  const [selectedProduct, setSelectedProduct] = useState<CatalogueProduct | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const { data: makes } = useQuery<Make[]>({ queryKey: ["/api/makes"] });
  const { data: models } = useQuery<Model[]>({ 
    queryKey: ["/api/models", filters.makeId],
    queryFn: async () => {
      const url = filters.makeId ? `/api/models?makeId=${filters.makeId}` : '/api/models';
      const res = await fetch(url);
      return res.json();
    },
  });
  const { data: variants } = useQuery<Variant[]>({ 
    queryKey: ["/api/variants", filters.modelId],
    queryFn: async () => {
      const url = filters.modelId ? `/api/variants?modelId=${filters.modelId}` : '/api/variants';
      const res = await fetch(url);
      return res.json();
    },
  });
  const { data: categories } = useQuery<Category[]>({ queryKey: ["/api/categories"] });
  const { data: subCategories } = useQuery<SubCategory[]>({ 
    queryKey: ["/api/subcategories", filters.categoryId],
    queryFn: async () => {
      const url = filters.categoryId ? `/api/subcategories?categoryId=${filters.categoryId}` : '/api/subcategories';
      const res = await fetch(url);
      return res.json();
    },
  });
  const { data: brands } = useQuery<Brand[]>({ queryKey: ["/api/brands"] });

  const queryParams = new URLSearchParams();
  if (search) queryParams.set("search", search);
  if (filters.makeId) queryParams.set("makeId", filters.makeId);
  if (filters.modelId) queryParams.set("modelId", filters.modelId);
  if (filters.variantId) queryParams.set("variantId", filters.variantId);
  if (filters.categoryId) queryParams.set("categoryId", filters.categoryId);
  if (filters.subCategoryId) queryParams.set("subCategoryId", filters.subCategoryId);
  if (filters.brandId) queryParams.set("brandId", filters.brandId);

  const { data, isLoading } = useQuery<CatalogueResponse>({
    queryKey: ["/api/catalogue/products", queryParams.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/catalogue/products?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch catalogue");
      return res.json();
    },
  });

  const hasFilters = filters.makeId || filters.modelId || filters.variantId || filters.categoryId || filters.subCategoryId || filters.brandId;

  const clearFilters = () => {
    setFilters({});
  };

  const updateFilter = (key: keyof typeof filters, value: string | undefined) => {
    const newFilters = { ...filters, [key]: value };
    
    if (key === "makeId") {
      newFilters.modelId = undefined;
      newFilters.variantId = undefined;
    }
    if (key === "modelId") {
      newFilters.variantId = undefined;
    }
    if (key === "categoryId") {
      newFilters.subCategoryId = undefined;
    }
    
    setFilters(newFilters);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-[#D9534F] flex items-center justify-center text-white">
                <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                  <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  <span className="text-[#D9534F]">Tru</span>Parts
                  <sup className="text-[10px] text-muted-foreground ml-0.5">TM</sup>
                </h1>
                <p className="text-xs text-muted-foreground italic">True Quality Parts. Truly Priced Right.</p>
              </div>
            </div>
            
            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[250px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products, SKUs, brands..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-11"
                data-testid="input-catalogue-search"
              />
            </div>
            
            <div className="flex border rounded-md">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("grid")}
                className="rounded-r-none"
                data-testid="button-view-grid"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("list")}
                className="rounded-l-none"
                data-testid="button-view-list"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Select
              value={filters.makeId || "all"}
              onValueChange={(v) => updateFilter("makeId", v === "all" ? undefined : v)}
            >
              <SelectTrigger className="w-[140px]" data-testid="select-filter-make">
                <SelectValue placeholder="Make" />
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

            <Select
              value={filters.modelId || "all"}
              onValueChange={(v) => updateFilter("modelId", v === "all" ? undefined : v)}
              disabled={!filters.makeId}
            >
              <SelectTrigger className="w-[140px]" data-testid="select-filter-model">
                <SelectValue placeholder="Model" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Models</SelectItem>
                {models?.map((model) => (
                  <SelectItem key={model.id} value={model.id.toString()}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.variantId || "all"}
              onValueChange={(v) => updateFilter("variantId", v === "all" ? undefined : v)}
              disabled={!filters.modelId}
            >
              <SelectTrigger className="w-[140px]" data-testid="select-filter-variant">
                <SelectValue placeholder="Variant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Variants</SelectItem>
                {variants?.map((variant) => (
                  <SelectItem key={variant.id} value={variant.id.toString()}>
                    {variant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.categoryId || "all"}
              onValueChange={(v) => updateFilter("categoryId", v === "all" ? undefined : v)}
            >
              <SelectTrigger className="w-[140px]" data-testid="select-filter-category">
                <SelectValue placeholder="Category" />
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

            <Select
              value={filters.subCategoryId || "all"}
              onValueChange={(v) => updateFilter("subCategoryId", v === "all" ? undefined : v)}
              disabled={!filters.categoryId}
            >
              <SelectTrigger className="w-[140px]" data-testid="select-filter-subcategory">
                <SelectValue placeholder="Sub Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sub Categories</SelectItem>
                {subCategories?.map((subCategory) => (
                  <SelectItem key={subCategory.id} value={subCategory.id.toString()}>
                    {subCategory.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.brandId || "all"}
              onValueChange={(v) => updateFilter("brandId", v === "all" ? undefined : v)}
            >
              <SelectTrigger className="w-[140px]" data-testid="select-filter-brand">
                <SelectValue placeholder="Brand" />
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

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" : "space-y-3"}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Card key={i}>
                  <CardContent className={viewMode === "grid" ? "p-0" : "p-0"}>
                    {viewMode === "grid" ? (
                      <>
                        <Skeleton className="aspect-square w-full" />
                        <div className="p-4 space-y-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                          <Skeleton className="h-6 w-1/3 mt-3" />
                        </div>
                      </>
                    ) : (
                      <div className="flex gap-4 p-0">
                        <Skeleton className="h-28 w-28" />
                        <div className="flex-1 py-4 pr-4 space-y-2">
                          <Skeleton className="h-5 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                          <Skeleton className="h-6 w-1/4 mt-3" />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : data?.products && data.products.length > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing <span className="font-semibold text-foreground">{data.count}</span> product{data.count !== 1 ? "s" : ""}
                </p>
              </div>
              
              <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" : "space-y-3"}>
                {data.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    viewMode={viewMode}
                    onClick={() => {
                      setSelectedProduct(product);
                      setDetailOpen(true);
                    }}
                  />
                ))}
              </div>
            </>
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-16 text-center">
                <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Package className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold">No Products Found</h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-sm mx-auto">
                  Try adjusting your search terms or filters to find what you're looking for
                </p>
                {(search || hasFilters) && (
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => {
                      setSearch("");
                      setFilters({});
                    }}
                  >
                    Clear all filters
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <footer className="border-t mt-12 py-6 bg-muted/30">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            Contact us for orders and inquiries
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Powered by TruParts ERP
          </p>
        </div>
      </footer>

      <ProductDetailDialog
        product={selectedProduct}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}

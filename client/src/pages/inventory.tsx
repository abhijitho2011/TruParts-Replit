import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Plus,
  Search,
  Package,
  Edit,
  Eye,
  MoreVertical,
  X,
  ShoppingCart,
  Upload,
  ImageIcon,
  Trash2,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useUpload } from "@/hooks/use-upload";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  formatCurrency,
  getStockStatus,
  getStockStatusColor,
} from "@/lib/utils";
import { addToSalesCart } from "@/lib/cartStore";
import type {
  ProductWithRelations,
  Make,
  Model,
  Variant,
  Category,
  SubCategory,
  Brand,
  Sku,
} from "@shared/schema";

const productFormSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  brandId: z.number().min(1, "Brand is required"),
  categoryId: z.number().min(1, "Category is required"),
  subCategoryId: z.number().min(1, "Sub-category is required"),
  makeId: z.number().min(1, "Make is required"),
  modelId: z.number().min(1, "Model is required"),
  variantId: z.number().min(1, "Variant is required"),
  hsCode: z.string().min(1, "HS Code is required"),
  gstPercent: z.string().min(1, "GST % is required"),
  purchasePrice: z.string().min(1, "Purchase price is required"),
  salePrice: z.string().min(1, "Sale price is required"),
  openingStock: z.number().min(0, "Opening stock must be 0 or greater"),
  reorderLevel: z.number().min(0, "Reorder level must be 0 or greater"),
  lengthCm: z.string().optional(),
  widthCm: z.string().optional(),
  heightCm: z.string().optional(),
  storageRack: z.string().optional(),
  skus: z.array(z.string()).min(1, "At least one SKU is required"),
  imageUrls: z.array(z.string()).optional().default([]),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

function ProductForm({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: ProductWithRelations;
}) {
  const { toast } = useToast();
  const [skuInput, setSkuInput] = useState("");
  const [skuList, setSkuList] = useState<string[]>(
    product?.skus?.map((s) => s.code) || []
  );
  const [imageUrls, setImageUrls] = useState<string[]>(
    product?.imageUrls || []
  );
  const [isUploading, setIsUploading] = useState(false);
  const { getUploadParameters } = useUpload();

  const { data: makes } = useQuery<Make[]>({ queryKey: ["/api/makes"] });
  const { data: brands } = useQuery<Brand[]>({ queryKey: ["/api/brands"] });
  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: product?.name || "",
      brandId: product?.brandId || 0,
      categoryId: product?.categoryId || 0,
      subCategoryId: product?.subCategoryId || 0,
      makeId: product?.makeId || 0,
      modelId: product?.modelId || 0,
      variantId: product?.variantId || 0,
      hsCode: product?.hsCode || "",
      gstPercent: product?.gstPercent || "18",
      purchasePrice: product?.purchasePrice || "",
      salePrice: product?.salePrice || "",
      openingStock: product?.stockQuantity || 0,
      reorderLevel: product?.reorderLevel || 5,
      lengthCm: product?.lengthCm || "",
      widthCm: product?.widthCm || "",
      heightCm: product?.heightCm || "",
      storageRack: product?.storageRack || "",
      skus: product?.skus?.map((s) => s.code) || [],
      imageUrls: product?.imageUrls || [],
    },
  });

  const selectedMakeId = form.watch("makeId");
  const selectedModelId = form.watch("modelId");
  const selectedCategoryId = form.watch("categoryId");

  const { data: models } = useQuery<Model[]>({
    queryKey: ["/api/models", { makeId: selectedMakeId }],
    queryFn: async () => {
      const res = await fetch(`/api/models?makeId=${selectedMakeId}`);
      if (!res.ok) throw new Error("Failed to fetch models");
      return res.json();
    },
    enabled: selectedMakeId > 0,
  });

  const { data: variants } = useQuery<Variant[]>({
    queryKey: ["/api/variants", { modelId: selectedModelId }],
    queryFn: async () => {
      const res = await fetch(`/api/variants?modelId=${selectedModelId}`);
      if (!res.ok) throw new Error("Failed to fetch variants");
      return res.json();
    },
    enabled: selectedModelId > 0,
  });

  const { data: subCategories } = useQuery<SubCategory[]>({
    queryKey: ["/api/sub-categories", { categoryId: selectedCategoryId }],
    queryFn: async () => {
      const res = await fetch(`/api/sub-categories?categoryId=${selectedCategoryId}`);
      if (!res.ok) throw new Error("Failed to fetch sub-categories");
      return res.json();
    },
    enabled: selectedCategoryId > 0,
  });

  const createMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("POST", "/api/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product created successfully" });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create product",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("PATCH", `/api/products/${product?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product updated successfully" });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update product",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addSku = () => {
    if (skuInput.trim() && !skuList.includes(skuInput.trim())) {
      const newList = [...skuList, skuInput.trim()];
      setSkuList(newList);
      form.setValue("skus", newList);
      setSkuInput("");
    }
  };

  const removeSku = (sku: string) => {
    const newList = skuList.filter((s) => s !== sku);
    setSkuList(newList);
    form.setValue("skus", newList);
  };

  const onSubmit = (data: ProductFormValues) => {
    // Clean up empty strings for optional decimal fields
    const submitData = {
      ...data,
      imageUrls,
      lengthCm: data.lengthCm && data.lengthCm.trim() !== "" ? data.lengthCm : undefined,
      widthCm: data.widthCm && data.widthCm.trim() !== "" ? data.widthCm : undefined,
      heightCm: data.heightCm && data.heightCm.trim() !== "" ? data.heightCm : undefined,
      storageRack: data.storageRack && data.storageRack.trim() !== "" ? data.storageRack : undefined,
    };
    if (product) {
      updateMutation.mutate(submitData);
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          toast({
            title: "Invalid file type",
            description: "Please upload only image files",
            variant: "destructive",
          });
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast({
            title: "File too large",
            description: "Please upload images smaller than 5MB",
            variant: "destructive",
          });
          continue;
        }

        const response = await fetch("/api/uploads/request-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name,
            size: file.size,
            contentType: file.type,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to get upload URL");
        }

        const { uploadURL, objectPath } = await response.json();

        await fetch(uploadURL, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type },
        });

        setImageUrls((prev) => [...prev, objectPath]);
        form.setValue("imageUrls", [...imageUrls, objectPath]);
      }
      toast({ title: "Image uploaded successfully" });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const removeImage = (index: number) => {
    const newUrls = imageUrls.filter((_, i) => i !== index);
    setImageUrls(newUrls);
    form.setValue("imageUrls", newUrls);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {product ? "Edit Product" : "Add New Product"}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., ABS Sensor"
                      {...field}
                      data-testid="input-product-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="brandId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(v) => field.onChange(parseInt(v))}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-brand">
                          <SelectValue placeholder="Select brand" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {brands?.map((brand) => (
                          <SelectItem key={brand.id} value={brand.id.toString()}>
                            {brand.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hsCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>HS Code</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., 8708.30"
                        {...field}
                        data-testid="input-hs-code"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(v) => {
                        field.onChange(parseInt(v));
                        form.setValue("subCategoryId", 0);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="subCategoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sub-Category</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(v) => field.onChange(parseInt(v))}
                      disabled={!selectedCategoryId}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-subcategory">
                          <SelectValue placeholder="Select sub-category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subCategories?.map((sub) => (
                          <SelectItem key={sub.id} value={sub.id.toString()}>
                            {sub.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="makeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Make</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(v) => {
                        field.onChange(parseInt(v));
                        form.setValue("modelId", 0);
                        form.setValue("variantId", 0);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-make">
                          <SelectValue placeholder="Select make" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {makes?.map((make) => (
                          <SelectItem key={make.id} value={make.id.toString()}>
                            {make.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="modelId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(v) => {
                        field.onChange(parseInt(v));
                        form.setValue("variantId", 0);
                      }}
                      disabled={!selectedMakeId}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-model">
                          <SelectValue placeholder="Select model" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {models?.map((model) => (
                          <SelectItem key={model.id} value={model.id.toString()}>
                            {model.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="variantId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Variant</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(v) => field.onChange(parseInt(v))}
                      disabled={!selectedModelId}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-variant">
                          <SelectValue placeholder="Select variant" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {variants?.map((variant) => (
                          <SelectItem
                            key={variant.id}
                            value={variant.id.toString()}
                          >
                            {variant.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="gstPercent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>GST %</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-gst">
                          <SelectValue placeholder="Select GST" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="12">12%</SelectItem>
                        <SelectItem value="18">18%</SelectItem>
                        <SelectItem value="28">28%</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="purchasePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purchase Price (Incl. GST)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        data-testid="input-purchase-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="salePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sale Price (Incl. GST)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        data-testid="input-sale-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="openingStock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Opening Stock</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        data-testid="input-opening-stock"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reorderLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reorder Level</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="5"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        data-testid="input-reorder-level"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <FormField
                control={form.control}
                name="lengthCm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Length (cm)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0"
                        {...field}
                        data-testid="input-length"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="widthCm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Width (cm)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0"
                        {...field}
                        data-testid="input-width"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="heightCm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Height (cm)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0"
                        {...field}
                        data-testid="input-height"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="storageRack"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Storage Rack</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., A1-R2"
                        {...field}
                        data-testid="input-storage-rack"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div>
              <Label>SKU / Part Numbers</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  placeholder="Enter SKU code"
                  value={skuInput}
                  onChange={(e) => setSkuInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSku();
                    }
                  }}
                  data-testid="input-sku"
                />
                <Button type="button" onClick={addSku} data-testid="button-add-sku">
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {skuList.map((sku) => (
                  <Badge
                    key={sku}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    <span className="font-mono text-xs">{sku}</span>
                    <button
                      type="button"
                      onClick={() => removeSku(sku)}
                      className="ml-1"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              {form.formState.errors.skus && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.skus.message}
                </p>
              )}
            </div>

            <div>
              <Label>Product Images</Label>
              <div className="mt-2 space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    disabled={isUploading}
                    className="hidden"
                    id="image-upload"
                    data-testid="input-product-images"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById("image-upload")?.click()}
                    disabled={isUploading || imageUrls.length >= 5}
                    data-testid="button-upload-image"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {isUploading ? "Uploading..." : "Upload Images"}
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Max 5 images, 5MB each
                  </span>
                </div>
                
                {imageUrls.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {imageUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <div className="h-20 w-20 rounded-md border bg-muted flex items-center justify-center overflow-hidden">
                          <img
                            src={url}
                            alt={`Product image ${index + 1}`}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              e.currentTarget.parentElement?.querySelector(".fallback-icon")?.classList.remove("hidden");
                            }}
                          />
                          <ImageIcon className="h-8 w-8 text-muted-foreground fallback-icon hidden" />
                        </div>
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeImage(index)}
                          data-testid={`button-remove-image-${index}`}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-save-product"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : product
                  ? "Update Product"
                  : "Add Product"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function InlineFilters({
  filters,
  setFilters,
}: {
  filters: Record<string, string>;
  setFilters: (filters: Record<string, string>) => void;
}) {
  const { data: makes } = useQuery<Make[]>({ queryKey: ["/api/makes"] });
  const { data: brands } = useQuery<Brand[]>({ queryKey: ["/api/brands"] });
  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const selectedMakeId = filters.makeId ? parseInt(filters.makeId) : undefined;
  const selectedModelId = filters.modelId ? parseInt(filters.modelId) : undefined;
  const selectedCategoryId = filters.categoryId ? parseInt(filters.categoryId) : undefined;

  const { data: models } = useQuery<Model[]>({
    queryKey: ["/api/models", selectedMakeId],
    queryFn: async () => {
      const res = await fetch(`/api/models?makeId=${selectedMakeId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch models");
      return res.json();
    },
    enabled: !!selectedMakeId,
  });

  const { data: variants } = useQuery<Variant[]>({
    queryKey: ["/api/variants", selectedModelId],
    queryFn: async () => {
      const res = await fetch(`/api/variants?modelId=${selectedModelId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch variants");
      return res.json();
    },
    enabled: !!selectedModelId,
  });

  const { data: subCategories } = useQuery<SubCategory[]>({
    queryKey: ["/api/sub-categories", selectedCategoryId],
    queryFn: async () => {
      const res = await fetch(`/api/sub-categories?categoryId=${selectedCategoryId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sub-categories");
      return res.json();
    },
    enabled: !!selectedCategoryId,
  });

  const handleMakeChange = (v: string) => {
    const { modelId, variantId, ...rest } = filters;
    setFilters({ ...rest, makeId: v === "all" ? "" : v });
  };

  const handleModelChange = (v: string) => {
    const { variantId, ...rest } = filters;
    setFilters({ ...rest, modelId: v === "all" ? "" : v });
  };

  const handleCategoryChange = (v: string) => {
    const { subCategoryId, ...rest } = filters;
    setFilters({ ...rest, categoryId: v === "all" ? "" : v });
  };

  const hasFilters = Object.values(filters).some(v => v);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <Select
        value={filters.makeId || "all"}
        onValueChange={handleMakeChange}
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-make">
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
        onValueChange={handleModelChange}
        disabled={!selectedMakeId}
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-model">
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
        onValueChange={(v) =>
          setFilters({ ...filters, variantId: v === "all" ? "" : v })
        }
        disabled={!selectedModelId}
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-variant">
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
        onValueChange={handleCategoryChange}
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-category">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Categories</SelectItem>
          {categories?.map((cat) => (
            <SelectItem key={cat.id} value={cat.id.toString()}>
              {cat.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.subCategoryId || "all"}
        onValueChange={(v) =>
          setFilters({ ...filters, subCategoryId: v === "all" ? "" : v })
        }
        disabled={!selectedCategoryId}
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-subcategory">
          <SelectValue placeholder="Sub Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Sub Categories</SelectItem>
          {subCategories?.map((sub) => (
            <SelectItem key={sub.id} value={sub.id.toString()}>
              {sub.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.brandId || "all"}
        onValueChange={(v) =>
          setFilters({ ...filters, brandId: v === "all" ? "" : v })
        }
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-brand">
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

      <Select
        value={filters.stockStatus || "all"}
        onValueChange={(v) =>
          setFilters({ ...filters, stockStatus: v === "all" ? "" : v })
        }
      >
        <SelectTrigger className="w-[130px]" data-testid="filter-stock-status">
          <SelectValue placeholder="Stock" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Stock</SelectItem>
          <SelectItem value="in">In Stock</SelectItem>
          <SelectItem value="low">Low Stock</SelectItem>
          <SelectItem value="out">Out of Stock</SelectItem>
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setFilters({})}
          data-testid="button-clear-filters"
        >
          <X className="h-4 w-4 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}

export default function Inventory() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<
    ProductWithRelations | undefined
  >();

  const handleAddToCart = async (product: ProductWithRelations) => {
    if (product.stockQuantity <= 0) {
      toast({
        title: "Out of Stock",
        description: "This product is currently out of stock",
        variant: "destructive",
      });
      return;
    }
    try {
      await addToSalesCart(product);
      toast({ 
        title: `Added ${product.name} to cart`,
        description: "Go to Cart to complete the order",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add product to cart",
        variant: "destructive",
      });
    }
  };

  const buildProductsUrl = () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const queryString = params.toString();
    return queryString ? `/api/products?${queryString}` : "/api/products";
  };

  const { data: products, isLoading } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products", search, ...Object.values(filters)],
    queryFn: async () => {
      const res = await fetch(buildProductsUrl(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
  });

  const openEditForm = (product: ProductWithRelations) => {
    setSelectedProduct(product);
    setFormOpen(true);
  };

  const openNewForm = () => {
    setSelectedProduct(undefined);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Inventory</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your products and stock levels
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => {
              window.location.href = "/api/products/sample-excel";
            }}
            data-testid="button-download-sample"
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Sample Format
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              window.location.href = "/api/products/export-excel";
            }}
            data-testid="button-download-inventory"
          >
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
          <label>
            <Button
              variant="outline"
              asChild
              disabled={uploading}
              data-testid="button-upload-inventory"
            >
              <span>
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    
                    // Check file size (max 5MB)
                    if (file.size > 5 * 1024 * 1024) {
                      toast({
                        title: "File Too Large",
                        description: "Maximum file size is 5MB",
                        variant: "destructive",
                      });
                      e.target.value = "";
                      return;
                    }
                    
                    setUploading(true);
                    const reader = new FileReader();
                    reader.onload = async (evt) => {
                      try {
                        const data = evt.target?.result;
                        const workbook = XLSX.read(data, { type: "binary" });
                        const sheetName = workbook.SheetNames[0];
                        const sheet = workbook.Sheets[sheetName];
                        const jsonData = XLSX.utils.sheet_to_json(sheet);
                        
                        const res = await fetch("/api/products/import-excel", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ data: jsonData }),
                          credentials: "include",
                        });
                        
                        if (res.ok) {
                          const result = await res.json();
                          queryClient.invalidateQueries({ queryKey: ["/api/products"] });
                          toast({
                            title: "Import Complete",
                            description: `${result.success} products imported, ${result.failed} failed`,
                            variant: result.failed > 0 ? "destructive" : "default",
                          });
                          if (result.errors?.length > 0) {
                            console.log("Import errors:", result.errors);
                          }
                        } else {
                          const error = await res.json();
                          toast({
                            title: "Import Failed",
                            description: error.error || "Failed to import data",
                            variant: "destructive",
                          });
                        }
                      } catch (err) {
                        toast({
                          title: "Error",
                          description: "Error reading file",
                          variant: "destructive",
                        });
                      } finally {
                        setUploading(false);
                      }
                      e.target.value = "";
                    };
                    reader.readAsBinaryString(file);
                  }}
                />
              </span>
            </Button>
          </label>
          <Button onClick={openNewForm} data-testid="button-add-product">
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by SKU or product name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
        <InlineFilters filters={filters} setFilters={setFilters} />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !products || products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No products found</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                {search || Object.keys(filters).length > 0
                  ? "Try adjusting your search or filters"
                  : "Get started by adding your first product"}
              </p>
              {!search && Object.keys(filters).length === 0 && (
                <Button onClick={openNewForm}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Product
                    </th>
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      SKU
                    </th>
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Vehicle
                    </th>
                    <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Stock
                    </th>
                    <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Sale Price
                    </th>
                    <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Status
                    </th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const status = getStockStatus(
                      product.stockQuantity,
                      product.reorderLevel
                    );
                    return (
                      <tr
                        key={product.id}
                        className="border-b last:border-b-0 hover-elevate"
                        data-testid={`row-product-${product.id}`}
                      >
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-medium text-sm">{product.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {product.brand?.name} | {product.category?.name}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {product.skus?.slice(0, 2).map((sku) => (
                              <Badge
                                key={sku.id}
                                variant="outline"
                                className="font-mono text-xs"
                              >
                                {sku.code}
                              </Badge>
                            ))}
                            {product.skus && product.skus.length > 2 && (
                              <Badge variant="secondary" className="text-xs">
                                +{product.skus.length - 2}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-sm text-muted-foreground">
                            {product.make?.name} {product.model?.name}{" "}
                            {product.variant?.name}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="font-mono text-sm">
                            {product.stockQuantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="font-mono text-sm">
                            {formatCurrency(product.salePrice)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge
                            className={`text-xs ${getStockStatusColor(status)}`}
                            variant="secondary"
                          >
                            {status === "in"
                              ? "In Stock"
                              : status === "low"
                              ? "Low Stock"
                              : "Out"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleAddToCart(product)}
                              disabled={product.stockQuantity <= 0}
                              data-testid={`button-add-to-cart-${product.id}`}
                            >
                              <ShoppingCart className="h-4 w-4 mr-1" />
                              Add
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  data-testid={`button-actions-${product.id}`}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => openEditForm(product)}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProductForm
        open={formOpen}
        onOpenChange={setFormOpen}
        product={selectedProduct}
      />
    </div>
  );
}

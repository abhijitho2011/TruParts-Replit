import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Edit, Layers, MoreVertical, ChevronRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import type { Category, SubCategoryWithCategory } from "@shared/schema";

const categoryFormSchema = z.object({
  name: z.string().min(1, "Category name is required"),
  isActive: z.boolean().default(true),
});

const subCategoryFormSchema = z.object({
  name: z.string().min(1, "Sub-category name is required"),
  categoryId: z.number().min(1, "Category is required"),
  isActive: z.boolean().default(true),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;
type SubCategoryFormValues = z.infer<typeof subCategoryFormSchema>;

function CategoryForm({
  open,
  onOpenChange,
  category,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category;
}) {
  const { toast } = useToast();

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name || "",
      isActive: category?.isActive ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CategoryFormValues) => {
      return apiRequest("POST", "/api/categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Category created successfully" });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create category",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CategoryFormValues) => {
      return apiRequest("PATCH", `/api/categories/${category?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Category updated successfully" });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update category",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CategoryFormValues) => {
    if (category) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{category ? "Edit Category" : "Add New Category"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Electronics, Engine Parts"
                      {...field}
                      data-testid="input-category-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Inactive categories won't appear in dropdowns
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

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
                data-testid="button-save-category"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : category
                  ? "Update"
                  : "Add Category"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function SubCategoryForm({
  open,
  onOpenChange,
  subCategory,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subCategory?: SubCategoryWithCategory;
}) {
  const { toast } = useToast();

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const form = useForm<SubCategoryFormValues>({
    resolver: zodResolver(subCategoryFormSchema),
    defaultValues: {
      name: subCategory?.name || "",
      categoryId: subCategory?.categoryId || 0,
      isActive: subCategory?.isActive ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: SubCategoryFormValues) => {
      return apiRequest("POST", "/api/sub-categories", data);
    },
    onSuccess: () => {
      toast({ title: "Sub-category created successfully" });
      onOpenChange(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/sub-categories"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create sub-category",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: SubCategoryFormValues) => {
      return apiRequest("PATCH", `/api/sub-categories/${subCategory?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sub-categories"] });
      toast({ title: "Sub-category updated successfully" });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update sub-category",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SubCategoryFormValues) => {
    if (subCategory) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {subCategory ? "Edit Sub-Category" : "Add New Sub-Category"}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent Category</FormLabel>
                  <Select
                    value={field.value?.toString()}
                    onValueChange={(v) => field.onChange(parseInt(v))}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories?.filter(c => c.isActive).map((cat) => (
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
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sub-Category Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Sensors, Filters"
                      {...field}
                      data-testid="input-subcategory-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Inactive sub-categories won't appear in dropdowns
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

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
                data-testid="button-save-subcategory"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : subCategory
                  ? "Update"
                  : "Add Sub-Category"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function CategoriesSettings() {
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [subCategoryFormOpen, setSubCategoryFormOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | undefined>();
  const [selectedSubCategory, setSelectedSubCategory] = useState<SubCategoryWithCategory | undefined>();
  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null);
  const [deleteSubCategoryId, setDeleteSubCategoryId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: subCategories, isLoading: subCategoriesLoading } = useQuery<SubCategoryWithCategory[]>({
    queryKey: ["/api/sub-categories/all"],
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Category deleted successfully" });
      setDeleteCategoryId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete category",
        description: error.message || "It may be in use by products or sub-categories.",
        variant: "destructive",
      });
      setDeleteCategoryId(null);
    },
  });

  const deleteSubCategoryMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/sub-categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sub-categories"] });
      toast({ title: "Sub-category deleted successfully" });
      setDeleteSubCategoryId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete sub-category",
        description: error.message || "It may be in use by products.",
        variant: "destructive",
      });
      setDeleteSubCategoryId(null);
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Categories</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage product categories and sub-categories
        </p>
      </div>

      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="subcategories">Sub-Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button
              onClick={() => {
                setSelectedCategory(undefined);
                setCategoryFormOpen(true);
              }}
              data-testid="button-add-category"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {categoriesLoading ? (
                <div className="p-6 space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : !categories || categories.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Layers className="h-16 w-16 text-muted-foreground/50 mb-4" />
                  <h3 className="text-lg font-medium">No categories found</h3>
                  <p className="text-sm text-muted-foreground mt-1 mb-4">
                    Add your first category
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                          Category Name
                        </th>
                        <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                          Status
                        </th>
                        <th className="py-3 px-4"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((category) => (
                        <tr
                          key={category.id}
                          className="border-b last:border-b-0 hover-elevate"
                          data-testid={`row-category-${category.id}`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <Layers className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{category.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Badge variant={category.isActive ? "default" : "secondary"}>
                              {category.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedCategory(category);
                                    setCategoryFormOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => setDeleteCategoryId(category.id)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subcategories" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button
              onClick={() => {
                setSelectedSubCategory(undefined);
                setSubCategoryFormOpen(true);
              }}
              data-testid="button-add-subcategory"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Sub-Category
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {subCategoriesLoading ? (
                <div className="p-6 space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : !subCategories || subCategories.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Layers className="h-16 w-16 text-muted-foreground/50 mb-4" />
                  <h3 className="text-lg font-medium">No sub-categories found</h3>
                  <p className="text-sm text-muted-foreground mt-1 mb-4">
                    Add your first sub-category
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                          Sub-Category
                        </th>
                        <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                          Category
                        </th>
                        <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                          Status
                        </th>
                        <th className="py-3 px-4"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {subCategories.map((sub) => (
                        <tr
                          key={sub.id}
                          className="border-b last:border-b-0 hover-elevate"
                          data-testid={`row-subcategory-${sub.id}`}
                        >
                          <td className="py-3 px-4">
                            <span className="font-medium">{sub.name}</span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <span>{sub.category?.name}</span>
                              <ChevronRight className="h-3 w-3" />
                              <span className="text-foreground">{sub.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Badge variant={sub.isActive ? "default" : "secondary"}>
                              {sub.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedSubCategory(sub);
                                    setSubCategoryFormOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => setDeleteSubCategoryId(sub.id)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <CategoryForm
        open={categoryFormOpen}
        onOpenChange={setCategoryFormOpen}
        category={selectedCategory}
      />

      <SubCategoryForm
        open={subCategoryFormOpen}
        onOpenChange={setSubCategoryFormOpen}
        subCategory={selectedSubCategory}
      />

      <AlertDialog open={deleteCategoryId !== null} onOpenChange={() => setDeleteCategoryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this category? This action cannot be undone.
              If this category is used by any products or sub-categories, the deletion will fail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteCategoryId && deleteCategoryMutation.mutate(deleteCategoryId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCategoryMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteSubCategoryId !== null} onOpenChange={() => setDeleteSubCategoryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Sub-Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this sub-category? This action cannot be undone.
              If this sub-category is used by any products, the deletion will fail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteSubCategoryId && deleteSubCategoryMutation.mutate(deleteSubCategoryId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteSubCategoryMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

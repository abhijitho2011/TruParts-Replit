import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Edit, Car, MoreVertical, Trash2 } from "lucide-react";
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
import type { Make, Model, VariantWithModel } from "@shared/schema";

const variantFormSchema = z.object({
  name: z.string().min(1, "Variant name is required"),
  modelId: z.number().min(1, "Model is required"),
  isActive: z.boolean().default(true),
});

type VariantFormValues = z.infer<typeof variantFormSchema>;

function VariantForm({
  open,
  onOpenChange,
  variant,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant?: VariantWithModel;
}) {
  const { toast } = useToast();
  const [selectedMakeId, setSelectedMakeId] = useState<number>(
    variant?.model?.makeId || 0
  );

  const { data: makes } = useQuery<Make[]>({ queryKey: ["/api/makes"] });
  const { data: models } = useQuery<Model[]>({
    queryKey: ["/api/models", { makeId: selectedMakeId }],
    queryFn: async () => {
      const res = await fetch(`/api/models?makeId=${selectedMakeId}`);
      if (!res.ok) throw new Error("Failed to fetch models");
      return res.json();
    },
    enabled: selectedMakeId > 0,
  });

  const form = useForm<VariantFormValues>({
    resolver: zodResolver(variantFormSchema),
    defaultValues: {
      name: variant?.name || "",
      modelId: variant?.modelId || 0,
      isActive: variant?.isActive ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: VariantFormValues) => {
      return apiRequest("POST", "/api/variants", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variants"] });
      toast({ title: "Variant created successfully" });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create variant",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: VariantFormValues) => {
      return apiRequest("PATCH", `/api/variants/${variant?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variants"] });
      toast({ title: "Variant updated successfully" });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update variant",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: VariantFormValues) => {
    if (variant) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{variant ? "Edit Variant" : "Add New Variant"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <FormLabel>Make</FormLabel>
              <Select
                value={selectedMakeId?.toString()}
                onValueChange={(v) => {
                  setSelectedMakeId(parseInt(v));
                  form.setValue("modelId", 0);
                }}
              >
                <SelectTrigger className="mt-2" data-testid="select-make">
                  <SelectValue placeholder="Select make first" />
                </SelectTrigger>
                <SelectContent>
                  {makes?.filter(m => m.isActive).map((make) => (
                    <SelectItem key={make.id} value={make.id.toString()}>
                      {make.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <FormField
              control={form.control}
              name="modelId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model</FormLabel>
                  <Select
                    value={field.value?.toString()}
                    onValueChange={(v) => field.onChange(parseInt(v))}
                    disabled={!selectedMakeId}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-model">
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {models?.filter(m => m.isActive).map((model) => (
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
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Variant Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., F30 320D, W213 E200"
                      {...field}
                      data-testid="input-variant-name"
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
                      Inactive variants won't appear in dropdowns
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
                data-testid="button-save-variant"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : variant
                  ? "Update"
                  : "Add Variant"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function VariantsSettings() {
  const [formOpen, setFormOpen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<VariantWithModel | undefined>();
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: variants, isLoading } = useQuery<VariantWithModel[]>({
    queryKey: ["/api/variants/all"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/variants/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variants"] });
      toast({ title: "Variant deleted successfully" });
      setDeleteId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete variant",
        description: error.message || "It may be in use by products.",
        variant: "destructive",
      });
      setDeleteId(null);
    },
  });

  const openEditForm = (variant: VariantWithModel) => {
    setSelectedVariant(variant);
    setFormOpen(true);
  };

  const openNewForm = () => {
    setSelectedVariant(undefined);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Car Variants</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage vehicle variants within models
          </p>
        </div>
        <Button onClick={openNewForm} data-testid="button-add-variant">
          <Plus className="h-4 w-4 mr-2" />
          Add Variant
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !variants || variants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Car className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No variants found</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                Add your first car variant
              </p>
              <Button onClick={openNewForm}>
                <Plus className="h-4 w-4 mr-2" />
                Add Variant
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Variant Name
                    </th>
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Model
                    </th>
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Make
                    </th>
                    <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Status
                    </th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((variant) => (
                    <tr
                      key={variant.id}
                      className="border-b last:border-b-0 hover-elevate"
                      data-testid={`row-variant-${variant.id}`}
                    >
                      <td className="py-3 px-4">
                        <span className="font-medium">{variant.name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="outline">{variant.model?.name}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-muted-foreground">
                          {variant.model?.make?.name}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant={variant.isActive ? "default" : "secondary"}>
                          {variant.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              data-testid={`button-actions-${variant.id}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditForm(variant)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => setDeleteId(variant.id)}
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

      <VariantForm open={formOpen} onOpenChange={setFormOpen} variant={selectedVariant} />

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Variant</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this variant? This action cannot be undone.
              If this variant is used by any products, the deletion will fail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

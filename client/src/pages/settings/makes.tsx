import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Car, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { Make } from "@shared/schema";

const makeFormSchema = z.object({
  name: z.string().min(1, "Make name is required"),
  isActive: z.boolean().default(true),
});

type MakeFormValues = z.infer<typeof makeFormSchema>;

function MakeForm({
  open,
  onOpenChange,
  make,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  make?: Make;
}) {
  const { toast } = useToast();

  const form = useForm<MakeFormValues>({
    resolver: zodResolver(makeFormSchema),
    defaultValues: {
      name: make?.name || "",
      isActive: make?.isActive ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: MakeFormValues) => {
      return apiRequest("POST", "/api/makes", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/makes"] });
      toast({ title: "Make created successfully" });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create make",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: MakeFormValues) => {
      return apiRequest("PATCH", `/api/makes/${make?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/makes"] });
      toast({ title: "Make updated successfully" });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update make",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: MakeFormValues) => {
    if (make) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{make ? "Edit Make" : "Add New Make"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Make Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., BMW, Mercedes, Audi"
                      {...field}
                      data-testid="input-make-name"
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
                      Inactive makes won't appear in dropdowns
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
                data-testid="button-save-make"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : make
                  ? "Update"
                  : "Add Make"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function MakesSettings() {
  const [formOpen, setFormOpen] = useState(false);
  const [selectedMake, setSelectedMake] = useState<Make | undefined>();
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: makes, isLoading } = useQuery<Make[]>({
    queryKey: ["/api/makes"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/makes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/makes"] });
      toast({ title: "Make deleted successfully" });
      setDeleteId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete make",
        description: error.message || "It may be in use by products.",
        variant: "destructive",
      });
      setDeleteId(null);
    },
  });

  const openEditForm = (make: Make) => {
    setSelectedMake(make);
    setFormOpen(true);
  };

  const openNewForm = () => {
    setSelectedMake(undefined);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Car Makes</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage vehicle manufacturers
          </p>
        </div>
        <Button onClick={openNewForm} data-testid="button-add-make">
          <Plus className="h-4 w-4 mr-2" />
          Add Make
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
          ) : !makes || makes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Car className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No makes found</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                Add your first car manufacturer
              </p>
              <Button onClick={openNewForm}>
                <Plus className="h-4 w-4 mr-2" />
                Add Make
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Make Name
                    </th>
                    <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Status
                    </th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {makes.map((make) => (
                    <tr
                      key={make.id}
                      className="border-b last:border-b-0 hover-elevate"
                      data-testid={`row-make-${make.id}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Car className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{make.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant={make.isActive ? "default" : "secondary"}>
                          {make.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              data-testid={`button-actions-${make.id}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditForm(make)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => setDeleteId(make.id)}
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

      <MakeForm open={formOpen} onOpenChange={setFormOpen} make={selectedMake} />

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Make</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this make? This action cannot be undone.
              If this make is used by any products, the deletion will fail.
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

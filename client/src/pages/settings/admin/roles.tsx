import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Pencil, Trash2, Shield, ShieldCheck } from "lucide-react";
import type { RoleWithPermissions, PermissionModule, InsertRolePermission } from "@shared/schema";
import { PERMISSION_MODULES } from "@shared/schema";

const MODULE_LABELS: Record<PermissionModule, string> = {
  dashboard: "Dashboard",
  inventory: "Inventory",
  cart: "Cart",
  sale_orders: "Sale Orders",
  purchase_orders: "Purchase Orders",
  purchase: "Purchase",
  sales: "Sales",
  invoices: "Invoices",
  payments: "Payments",
  parties: "Parties",
  ledger: "Ledger",
  reports: "Reports",
  catalogue: "Catalogue",
  online_orders: "Online Orders",
  integrations: "Integrations",
  settings_makes: "Settings: Makes",
  settings_models: "Settings: Models",
  settings_variants: "Settings: Variants",
  settings_categories: "Settings: Categories",
  settings_brands: "Settings: Brands",
  settings_accounts: "Settings: Accounts",
  admin_users: "Admin: Users",
  admin_roles: "Admin: Roles",
};

interface RoleFormProps {
  role?: RoleWithPermissions;
  onClose: () => void;
}

function RoleForm({ role, onClose }: RoleFormProps) {
  const [name, setName] = useState(role?.name || "");
  const [description, setDescription] = useState(role?.description || "");
  const [permissions, setPermissions] = useState<Record<PermissionModule, { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean }>>(() => {
    const initial: any = {};
    PERMISSION_MODULES.forEach(mod => {
      const perm = role?.permissions?.find(p => p.module === mod);
      initial[mod] = {
        canView: perm?.canView || false,
        canCreate: perm?.canCreate || false,
        canEdit: perm?.canEdit || false,
        canDelete: perm?.canDelete || false,
      };
    });
    return initial;
  });
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; permissions: Omit<InsertRolePermission, 'roleId'>[] }) => {
      const res = await apiRequest("POST", "/api/admin/roles", data);
      if (!res.ok) throw new Error("Failed to create role");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/roles"] });
      toast({ title: "Role created successfully" });
      onClose();
    },
    onError: () => {
      toast({ title: "Failed to create role", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; permissions: Omit<InsertRolePermission, 'roleId'>[] }) => {
      const res = await apiRequest("PATCH", `/api/admin/roles/${role!.id}`, data);
      if (!res.ok) throw new Error("Failed to update role");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/roles"] });
      toast({ title: "Role updated successfully" });
      onClose();
    },
    onError: () => {
      toast({ title: "Failed to update role", variant: "destructive" });
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const permsList: Omit<InsertRolePermission, 'roleId'>[] = Object.entries(permissions).map(([mod, perm]) => ({
      module: mod as PermissionModule,
      ...perm,
    }));
    const data = { name, description, permissions: permsList };
    if (role) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  }

  function toggleAll(action: 'canView' | 'canCreate' | 'canEdit' | 'canDelete', value: boolean) {
    const updated = { ...permissions };
    PERMISSION_MODULES.forEach(mod => {
      updated[mod][action] = value;
    });
    setPermissions(updated);
  }

  function toggleModule(mod: PermissionModule, action: 'canView' | 'canCreate' | 'canEdit' | 'canDelete', value: boolean) {
    setPermissions(prev => ({
      ...prev,
      [mod]: { ...prev[mod], [action]: value },
    }));
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Role Name</Label>
          <Input
            id="name"
            data-testid="input-role-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Manager"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            data-testid="input-role-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Role description"
          />
        </div>
      </div>

      <div className="border rounded-md">
        <div className="p-3 border-b bg-muted/50">
          <h4 className="font-medium">Permissions</h4>
        </div>
        <ScrollArea className="h-[300px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background border-b">
              <tr>
                <th className="text-left p-2 font-medium">Module</th>
                <th className="p-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-medium">View</span>
                    <Checkbox
                      checked={PERMISSION_MODULES.every(m => permissions[m].canView)}
                      onCheckedChange={(v) => toggleAll('canView', !!v)}
                    />
                  </div>
                </th>
                <th className="p-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-medium">Create</span>
                    <Checkbox
                      checked={PERMISSION_MODULES.every(m => permissions[m].canCreate)}
                      onCheckedChange={(v) => toggleAll('canCreate', !!v)}
                    />
                  </div>
                </th>
                <th className="p-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-medium">Edit</span>
                    <Checkbox
                      checked={PERMISSION_MODULES.every(m => permissions[m].canEdit)}
                      onCheckedChange={(v) => toggleAll('canEdit', !!v)}
                    />
                  </div>
                </th>
                <th className="p-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-medium">Delete</span>
                    <Checkbox
                      checked={PERMISSION_MODULES.every(m => permissions[m].canDelete)}
                      onCheckedChange={(v) => toggleAll('canDelete', !!v)}
                    />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MODULES.map((mod) => (
                <tr key={mod} className="border-b last:border-0 hover-elevate">
                  <td className="p-2 font-medium">{MODULE_LABELS[mod]}</td>
                  <td className="p-2 text-center">
                    <Checkbox
                      checked={permissions[mod].canView}
                      onCheckedChange={(v) => toggleModule(mod, 'canView', !!v)}
                    />
                  </td>
                  <td className="p-2 text-center">
                    <Checkbox
                      checked={permissions[mod].canCreate}
                      onCheckedChange={(v) => toggleModule(mod, 'canCreate', !!v)}
                    />
                  </td>
                  <td className="p-2 text-center">
                    <Checkbox
                      checked={permissions[mod].canEdit}
                      onCheckedChange={(v) => toggleModule(mod, 'canEdit', !!v)}
                    />
                  </td>
                  <td className="p-2 text-center">
                    <Checkbox
                      checked={permissions[mod].canDelete}
                      onCheckedChange={(v) => toggleModule(mod, 'canDelete', !!v)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" data-testid="button-save-role" disabled={isPending}>
          {isPending ? "Saving..." : role ? "Update Role" : "Create Role"}
        </Button>
      </div>
    </form>
  );
}

export default function RolesPage() {
  const [editingRole, setEditingRole] = useState<RoleWithPermissions | undefined>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: roles, isLoading } = useQuery<RoleWithPermissions[]>({
    queryKey: ["/api/admin/roles"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/roles/${id}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete role");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/roles"] });
      toast({ title: "Role deleted successfully" });
    },
    onError: (error) => {
      toast({ title: error.message, variant: "destructive" });
    },
  });

  function handleEdit(role: RoleWithPermissions) {
    setEditingRole(role);
    setIsDialogOpen(true);
  }

  function handleCreate() {
    setEditingRole(undefined);
    setIsDialogOpen(true);
  }

  function handleDialogClose() {
    setIsDialogOpen(false);
    setEditingRole(undefined);
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-roles-title">Role Management</h1>
          <p className="text-muted-foreground">Configure roles and their permissions</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-role" onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Add Role
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingRole ? "Edit Role" : "Create Role"}</DialogTitle>
            </DialogHeader>
            <RoleForm role={editingRole} onClose={handleDialogClose} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
              <CardContent><Skeleton className="h-20 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roles?.map((role) => {
            const permCount = role.permissions?.filter(p => p.canView || p.canCreate || p.canEdit || p.canDelete).length || 0;
            return (
              <Card key={role.id} data-testid={`card-role-${role.id}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {role.isSystemRole ? (
                        <ShieldCheck className="h-5 w-5 text-primary" />
                      ) : (
                        <Shield className="h-5 w-5 text-muted-foreground" />
                      )}
                      <CardTitle className="text-lg">{role.name}</CardTitle>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => handleEdit(role)} data-testid={`button-edit-role-${role.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {!role.isSystemRole && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(role.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-role-${role.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3">{role.description || "No description"}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary">{permCount} modules</Badge>
                    {role.isSystemRole && <Badge>System Role</Badge>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

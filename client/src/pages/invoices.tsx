import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  FileText,
  Search,
  Eye,
  Trash2,
  MoreVertical,
  Edit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import type { InvoiceWithRelations } from "@shared/schema";

function InvoiceList({ transactionType }: { transactionType: "sale" | "purchase" }) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithRelations | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceWithRelations | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [invoiceToEdit, setInvoiceToEdit] = useState<InvoiceWithRelations | null>(null);
  const [editNotes, setEditNotes] = useState("");
  const [editSupplierInvoice, setEditSupplierInvoice] = useState("");

  const { data: invoices, isLoading } = useQuery<InvoiceWithRelations[]>({
    queryKey: ["/api/invoices", transactionType, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("transactionType", transactionType);
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/invoices?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch invoices");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/invoices/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parties"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      toast({ title: "Invoice deleted successfully" });
      setDeleteDialogOpen(false);
      setInvoiceToDelete(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete invoice",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, unknown> }) => {
      return apiRequest("PATCH", `/api/invoices/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({ title: "Invoice updated successfully" });
      setEditDialogOpen(false);
      setInvoiceToEdit(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update invoice",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const openEditDialog = (invoice: InvoiceWithRelations) => {
    setInvoiceToEdit(invoice);
    setEditNotes("");
    setEditSupplierInvoice(invoice.supplierInvoiceNumber || "");
    setEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (!invoiceToEdit) return;
    const updateData: Record<string, unknown> = {};
    if (transactionType === "purchase" && editSupplierInvoice !== (invoiceToEdit.supplierInvoiceNumber || "")) {
      updateData.supplierInvoiceNumber = editSupplierInvoice || null;
    }
    if (Object.keys(updateData).length === 0) {
      setEditDialogOpen(false);
      return;
    }
    updateMutation.mutate({ id: invoiceToEdit.id, data: updateData });
  };

  const hasEditChanges = () => {
    if (!invoiceToEdit) return false;
    if (transactionType === "purchase") {
      return editSupplierInvoice !== (invoiceToEdit.supplierInvoiceNumber || "");
    }
    return false;
  };

  const filteredInvoices = invoices?.filter((inv) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      inv.invoiceNumber.toLowerCase().includes(searchLower) ||
      inv.partyName?.toLowerCase().includes(searchLower)
    );
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Paid</Badge>;
      case "partial":
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Partial</Badge>;
      default:
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by invoice number or party..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-invoice-search"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !filteredInvoices || filteredInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <FileText className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No invoices found</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {search ? "Try adjusting your search" : `No ${transactionType} invoices yet`}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Invoice #
                    </th>
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Date
                    </th>
                    <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Party
                    </th>
                    <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Total
                    </th>
                    <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Balance
                    </th>
                    <th className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                      Status
                    </th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-b last:border-b-0 hover-elevate"
                      data-testid={`row-invoice-${invoice.id}`}
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono text-sm font-medium">
                          {invoice.invoiceNumber}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        {format(new Date(invoice.invoiceDate), "dd MMM yyyy")}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm">{invoice.partyName || "Cash"}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm">
                        {formatCurrency(invoice.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm">
                        {formatCurrency(invoice.balanceAmount)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(invoice.status)}
                      </td>
                      <td className="py-3 px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              data-testid={`button-invoice-actions-${invoice.id}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setSelectedInvoice(invoice)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEditDialog(invoice)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => {
                                setInvoiceToDelete(invoice);
                                setDeleteDialogOpen(true);
                              }}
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

      <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice {selectedInvoice?.invoiceNumber}</DialogTitle>
            <DialogDescription>
              {selectedInvoice && format(new Date(selectedInvoice.invoiceDate), "dd MMMM yyyy")}
            </DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Party:</span>
                  <span className="ml-2 font-medium">{selectedInvoice.partyName || "Cash"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <span className="ml-2">{getStatusBadge(selectedInvoice.status)}</span>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium">Items</h4>
                <div className="border rounded-md">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left py-2 px-3">Product</th>
                        <th className="text-right py-2 px-3">Qty</th>
                        <th className="text-right py-2 px-3">Price</th>
                        <th className="text-right py-2 px-3">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items?.map((item, idx) => (
                        <tr key={idx} className="border-b last:border-b-0">
                          <td className="py-2 px-3">{item.productName}</td>
                          <td className="py-2 px-3 text-right">{item.quantity}</td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCurrency(item.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <Separator />
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-mono">{formatCurrency(selectedInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">CGST:</span>
                  <span className="font-mono">{formatCurrency(selectedInvoice.cgstAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SGST:</span>
                  <span className="font-mono">{formatCurrency(selectedInvoice.sgstAmount)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>Total:</span>
                  <span className="font-mono">{formatCurrency(selectedInvoice.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Received:</span>
                  <span className="font-mono">{formatCurrency(selectedInvoice.receivedAmount)}</span>
                </div>
                <div className="flex justify-between font-medium text-destructive">
                  <span>Balance:</span>
                  <span className="font-mono">{formatCurrency(selectedInvoice.balanceAmount)}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedInvoice(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete invoice {invoiceToDelete?.invoiceNumber}? This will reverse all stock and ledger changes. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => invoiceToDelete && deleteMutation.mutate(invoiceToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Invoice {invoiceToEdit?.invoiceNumber}</DialogTitle>
            <DialogDescription>
              Update invoice details
            </DialogDescription>
          </DialogHeader>
          {invoiceToEdit && (
            <div className="space-y-4">
              {transactionType === "purchase" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Supplier Invoice Number</label>
                  <Input
                    value={editSupplierInvoice}
                    onChange={(e) => setEditSupplierInvoice(e.target.value)}
                    placeholder="Enter supplier invoice number..."
                    data-testid="input-supplier-invoice"
                  />
                </div>
              )}
              <div className="space-y-1 text-sm bg-muted/50 p-3 rounded-md">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Amount:</span>
                  <span className="font-mono">{formatCurrency(invoiceToEdit.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Received:</span>
                  <span className="font-mono">{formatCurrency(invoiceToEdit.receivedAmount)}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Balance:</span>
                  <span className="font-mono">{formatCurrency(invoiceToEdit.balanceAmount)}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditSubmit}
              disabled={updateMutation.isPending || !hasEditChanges()}
              data-testid="button-save-invoice"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Invoices() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Invoices</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View and manage all sales and purchase invoices
        </p>
      </div>

      <Tabs defaultValue="sales" className="w-full">
        <TabsList>
          <TabsTrigger value="sales" data-testid="tab-sales-invoices">Sales Invoices</TabsTrigger>
          <TabsTrigger value="purchases" data-testid="tab-purchase-invoices">Purchase Invoices</TabsTrigger>
        </TabsList>
        <TabsContent value="sales" className="mt-4">
          <InvoiceList transactionType="sale" />
        </TabsContent>
        <TabsContent value="purchases" className="mt-4">
          <InvoiceList transactionType="purchase" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

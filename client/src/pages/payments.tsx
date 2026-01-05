import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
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
import type { Party, Account, Payment } from "@shared/schema";

function PaymentForm({
  type,
  open,
  onOpenChange,
}: {
  type: "in" | "out";
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const [selectedParty, setSelectedParty] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<string>("cash");
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const { data: parties } = useQuery<Party[]>({
    queryKey: ["/api/parties"],
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (data: unknown) => {
      return apiRequest("POST", "/api/payments/standalone", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parties"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      toast({
        title: type === "in" ? "Payment received successfully" : "Payment made successfully",
      });
      resetForm();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create payment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSelectedParty("");
    setAmount("");
    setPaymentMode("cash");
    setSelectedAccount("");
    setNotes("");
  };

  const handleSubmit = () => {
    if (!selectedParty || !amount || !selectedAccount) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields",
        variant: "destructive",
      });
      return;
    }

    createPaymentMutation.mutate({
      partyId: parseInt(selectedParty),
      amount,
      paymentMode,
      accountId: parseInt(selectedAccount),
      transactionType: type === "in" ? "receipt" : "payment",
      notes,
      paymentDate: new Date().toISOString().split("T")[0],
    });
  };

  const selectedPartyData = parties?.find((p) => p.id.toString() === selectedParty);
  const filteredAccounts = accounts?.filter(
    (a) => paymentMode === "cash" ? a.type === "cash" : a.type === "bank"
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {type === "in" ? (
              <ArrowDownCircle className="h-5 w-5 text-green-500" />
            ) : (
              <ArrowUpCircle className="h-5 w-5 text-red-500" />
            )}
            {type === "in" ? "Receive Payment" : "Make Payment"}
          </DialogTitle>
          <DialogDescription>
            {type === "in"
              ? "Record a payment received from a party"
              : "Record a payment made to a party"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Select Party</Label>
            <Select value={selectedParty} onValueChange={setSelectedParty}>
              <SelectTrigger data-testid="select-payment-party">
                <SelectValue placeholder="Select party..." />
              </SelectTrigger>
              <SelectContent>
                {parties?.map((party) => (
                  <SelectItem key={party.id} value={party.id.toString()}>
                    {party.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedPartyData && (
              <p className="text-xs text-muted-foreground mt-1">
                Current Balance: {formatCurrency(selectedPartyData.currentBalance)}
              </p>
            )}
          </div>

          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-testid="input-payment-amount"
            />
          </div>

          <div>
            <Label>Payment Mode</Label>
            <Select value={paymentMode} onValueChange={(v) => {
              setPaymentMode(v);
              setSelectedAccount("");
            }}>
              <SelectTrigger data-testid="select-payment-mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="bank">Bank Transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Select Account</Label>
            <Select value={selectedAccount} onValueChange={setSelectedAccount}>
              <SelectTrigger data-testid="select-payment-account">
                <SelectValue placeholder="Select account..." />
              </SelectTrigger>
              <SelectContent>
                {filteredAccounts?.map((account) => (
                  <SelectItem key={account.id} value={account.id.toString()}>
                    {account.name} ({formatCurrency(account.balance)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Notes (Optional)</Label>
            <Input
              placeholder="Payment notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              data-testid="input-payment-notes"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createPaymentMutation.isPending}
            data-testid="button-submit-payment"
          >
            {createPaymentMutation.isPending
              ? "Processing..."
              : type === "in"
              ? "Receive Payment"
              : "Make Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentHistory() {
  const { toast } = useToast();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);

  const { data: payments, isLoading } = useQuery<Payment[]>({
    queryKey: ["/api/payments"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/payments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parties"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({ title: "Payment deleted successfully" });
      setDeleteDialogOpen(false);
      setPaymentToDelete(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete payment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Payments</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !payments || payments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <p>No payments recorded yet</p>
            </div>
          ) : (
            <div className="divide-y max-h-[500px] overflow-y-auto">
              {payments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    {payment.transactionType === "receipt" ? (
                      <ArrowDownCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <ArrowUpCircle className="h-5 w-5 text-red-500" />
                    )}
                    <div>
                      <p className="font-medium text-sm">
                        {payment.transactionType === "receipt" ? "Payment In" : "Payment Out"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(payment.paymentDate), "dd MMM yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className={`font-mono font-medium ${
                        payment.transactionType === "receipt" ? "text-green-600" : "text-red-600"
                      }`}>
                        {payment.transactionType === "receipt" ? "+" : "-"}
                        {formatCurrency(payment.amount)}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {payment.paymentMode}
                      </Badge>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setPaymentToDelete(payment);
                        setDeleteDialogOpen(true);
                      }}
                      data-testid={`button-delete-payment-${payment.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment</AlertDialogTitle>
            <AlertDialogDescription>
              This will reverse the payment and update account balances and party ledger.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground"
              onClick={() => paymentToDelete && deleteMutation.mutate(paymentToDelete.id)}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Payment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function Payments() {
  const [paymentInOpen, setPaymentInOpen] = useState(false);
  const [paymentOutOpen, setPaymentOutOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Payments</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Record payment receipts and payments
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setPaymentOutOpen(true)}
            data-testid="button-payment-out"
          >
            <ArrowUpCircle className="h-4 w-4 mr-2" />
            Payment Out
          </Button>
          <Button onClick={() => setPaymentInOpen(true)} data-testid="button-payment-in">
            <ArrowDownCircle className="h-4 w-4 mr-2" />
            Payment In
          </Button>
        </div>
      </div>

      <PaymentHistory />

      <PaymentForm type="in" open={paymentInOpen} onOpenChange={setPaymentInOpen} />
      <PaymentForm type="out" open={paymentOutOpen} onOpenChange={setPaymentOutOpen} />
    </div>
  );
}

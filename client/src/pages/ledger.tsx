import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { BookOpen, Search, ArrowDownCircle, ArrowUpCircle, FileText } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import type { Party, InvoiceWithRelations, Payment } from "@shared/schema";

interface LedgerEntry {
  id: string;
  date: string;
  type: "invoice" | "payment";
  description: string;
  debit: number;
  credit: number;
  balance: number;
  reference: string;
}

export default function Ledger() {
  const searchString = useSearch();
  const urlParams = new URLSearchParams(searchString);
  const partyIdFromUrl = urlParams.get("partyId");
  
  const [selectedParty, setSelectedParty] = useState<string>("");

  const { data: parties } = useQuery<Party[]>({
    queryKey: ["/api/parties"],
  });

  // Auto-select party from URL parameter
  useEffect(() => {
    if (partyIdFromUrl && !selectedParty) {
      setSelectedParty(partyIdFromUrl);
    }
  }, [partyIdFromUrl, selectedParty]);

  const { data: invoices } = useQuery<InvoiceWithRelations[]>({
    queryKey: ["/api/invoices", selectedParty],
    queryFn: async () => {
      if (!selectedParty) return [];
      const res = await fetch(`/api/invoices?partyId=${selectedParty}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch invoices");
      return res.json();
    },
    enabled: !!selectedParty,
  });

  const { data: payments } = useQuery<Payment[]>({
    queryKey: ["/api/payments", selectedParty],
    queryFn: async () => {
      if (!selectedParty) return [];
      const res = await fetch(`/api/payments?partyId=${selectedParty}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch payments");
      return res.json();
    },
    enabled: !!selectedParty,
  });

  const selectedPartyData = parties?.find((p) => p.id.toString() === selectedParty);

  const ledgerEntries: LedgerEntry[] = [];
  let runningBalance = 0;

  if (invoices && payments) {
    const allEntries: { date: Date; entry: Omit<LedgerEntry, "balance"> }[] = [];

    invoices.forEach((inv) => {
      const isSale = inv.transactionType === "sale";
      const receivedAmt = parseFloat(inv.receivedAmount);
      
      // Add invoice entry (shows amount owed)
      allEntries.push({
        date: new Date(inv.invoiceDate),
        entry: {
          id: `inv-${inv.id}`,
          date: inv.invoiceDate,
          type: "invoice",
          description: isSale ? "Sales Invoice" : "Purchase Invoice",
          debit: isSale ? parseFloat(inv.totalAmount) : 0,
          credit: isSale ? 0 : parseFloat(inv.totalAmount),
          reference: inv.invoiceNumber,
        },
      });
      
      // Add initial payment if any (payment made at time of invoice)
      if (receivedAmt > 0) {
        allEntries.push({
          date: new Date(inv.invoiceDate),
          entry: {
            id: `inv-pmt-${inv.id}`,
            date: inv.invoiceDate,
            type: "payment",
            description: isSale ? "Initial Payment Received" : "Initial Payment Made",
            debit: isSale ? 0 : receivedAmt,
            credit: isSale ? receivedAmt : 0,
            reference: `${inv.invoiceNumber} (Initial)`,
          },
        });
      }
    });

    payments.forEach((pmt) => {
      const isReceipt = pmt.transactionType === "receipt";
      allEntries.push({
        date: new Date(pmt.paymentDate),
        entry: {
          id: `pmt-${pmt.id}`,
          date: pmt.paymentDate,
          type: "payment",
          description: isReceipt ? "Payment Received" : "Payment Made",
          debit: isReceipt ? 0 : parseFloat(pmt.amount),
          credit: isReceipt ? parseFloat(pmt.amount) : 0,
          reference: `PMT-${pmt.id}`,
        },
      });
    });

    allEntries.sort((a, b) => a.date.getTime() - b.date.getTime());

    allEntries.forEach(({ entry }) => {
      runningBalance += entry.debit - entry.credit;
      ledgerEntries.push({
        ...entry,
        balance: runningBalance,
      });
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Party Ledger</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View transaction history for each party
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Select Party</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedParty} onValueChange={setSelectedParty}>
            <SelectTrigger data-testid="select-ledger-party">
              <SelectValue placeholder="Select a party to view ledger..." />
            </SelectTrigger>
            <SelectContent>
              {parties?.map((party) => (
                <SelectItem key={party.id} value={party.id.toString()}>
                  {party.name}
                  <span className="text-muted-foreground ml-2">
                    (Balance: {formatCurrency(party.currentBalance)})
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedPartyData && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base">{selectedPartyData.name}</CardTitle>
                {selectedPartyData.gstin && (
                  <p className="text-xs text-muted-foreground mt-1">
                    GSTIN: {selectedPartyData.gstin}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Current Balance</p>
                <p className={`text-xl font-semibold font-mono ${
                  parseFloat(selectedPartyData.currentBalance) >= 0
                    ? "text-green-600"
                    : "text-red-600"
                }`}>
                  {formatCurrency(selectedPartyData.currentBalance)}
                </p>
              </div>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="p-0">
            {ledgerEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <BookOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium">No transactions found</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  No invoices or payments recorded for this party
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                        Date
                      </th>
                      <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                        Description
                      </th>
                      <th className="text-left text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                        Reference
                      </th>
                      <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                        Debit
                      </th>
                      <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                        Credit
                      </th>
                      <th className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground py-3 px-4">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-b last:border-b-0 hover-elevate"
                      >
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {format(new Date(entry.date), "dd MMM yyyy")}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {entry.type === "invoice" ? (
                              <FileText className="h-4 w-4 text-muted-foreground" />
                            ) : entry.credit > 0 ? (
                              <ArrowDownCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <ArrowUpCircle className="h-4 w-4 text-red-500" />
                            )}
                            <span className="text-sm">{entry.description}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline" className="font-mono text-xs">
                            {entry.reference}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-sm">
                          {entry.debit > 0 ? formatCurrency(entry.debit.toString()) : "-"}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-sm">
                          {entry.credit > 0 ? formatCurrency(entry.credit.toString()) : "-"}
                        </td>
                        <td className={`py-3 px-4 text-right font-mono text-sm font-medium ${
                          entry.balance >= 0 ? "text-green-600" : "text-red-600"
                        }`}>
                          {formatCurrency(entry.balance.toString())}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CreditCard, Truck, MessageSquare, Settings, Plus, CheckCircle2, AlertCircle, Trash2 } from "lucide-react";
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
import type { PaymentProvider, ShippingProvider, WhatsappConfig } from "@shared/schema";

export default function Integrations() {
  const { toast } = useToast();
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddShipping, setShowAddShipping] = useState(false);
  const [editingProvider, setEditingProvider] = useState<PaymentProvider | ShippingProvider | null>(null);
  const [providerType, setProviderType] = useState<"payment" | "shipping">("payment");
  const [deletePaymentId, setDeletePaymentId] = useState<number | null>(null);
  const [deleteShippingId, setDeleteShippingId] = useState<number | null>(null);

  const { data: paymentProviders } = useQuery<PaymentProvider[]>({
    queryKey: ["/api/payment-providers"],
  });

  const { data: shippingProviders } = useQuery<ShippingProvider[]>({
    queryKey: ["/api/shipping-providers"],
  });

  const { data: whatsappConfig } = useQuery<WhatsappConfig>({
    queryKey: ["/api/whatsapp-config"],
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (data: Partial<PaymentProvider>) => {
      return apiRequest("POST", "/api/payment-providers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-providers"] });
      toast({ title: "Payment provider added" });
      setShowAddPayment(false);
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<PaymentProvider> }) => {
      return apiRequest("PATCH", `/api/payment-providers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-providers"] });
      toast({ title: "Payment provider updated" });
      setEditingProvider(null);
    },
  });

  const createShippingMutation = useMutation({
    mutationFn: async (data: Partial<ShippingProvider>) => {
      return apiRequest("POST", "/api/shipping-providers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-providers"] });
      toast({ title: "Shipping provider added" });
      setShowAddShipping(false);
    },
  });

  const updateShippingMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ShippingProvider> }) => {
      return apiRequest("PATCH", `/api/shipping-providers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-providers"] });
      toast({ title: "Shipping provider updated" });
      setEditingProvider(null);
    },
  });

  const deletePaymentMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/payment-providers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-providers"] });
      toast({ title: "Payment provider deleted" });
      setDeletePaymentId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete payment provider",
        description: error.message,
        variant: "destructive",
      });
      setDeletePaymentId(null);
    },
  });

  const deleteShippingMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/shipping-providers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-providers"] });
      toast({ title: "Shipping provider deleted" });
      setDeleteShippingId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete shipping provider",
        description: error.message,
        variant: "destructive",
      });
      setDeleteShippingId(null);
    },
  });

  const updateWhatsappMutation = useMutation({
    mutationFn: async (data: Partial<WhatsappConfig>) => {
      return apiRequest("PATCH", "/api/whatsapp-config", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp-config"] });
      toast({ title: "WhatsApp config updated" });
    },
  });

  const handleAddDefaultProviders = async () => {
    const paymentDefaults = [
      { name: "razorpay", displayName: "Razorpay" },
      { name: "payu", displayName: "PayU" },
      { name: "paytm", displayName: "Paytm" },
    ];
    const shippingDefaults = [
      { name: "shiprocket", displayName: "Shiprocket" },
      { name: "delhivery", displayName: "Delhivery" },
    ];

    for (const p of paymentDefaults) {
      if (!paymentProviders?.find(pp => pp.name === p.name)) {
        await createPaymentMutation.mutateAsync(p);
      }
    }
    for (const s of shippingDefaults) {
      if (!shippingProviders?.find(sp => sp.name === s.name)) {
        await createShippingMutation.mutateAsync(s);
      }
    }
    toast({ title: "Default providers added" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Integrations</h1>
          <p className="text-muted-foreground">Configure payment gateways, shipping, and WhatsApp</p>
        </div>
        <Button onClick={handleAddDefaultProviders} data-testid="button-add-defaults">
          <Plus className="h-4 w-4 mr-2" />
          Add Default Providers
        </Button>
      </div>

      <Tabs defaultValue="payment" className="space-y-4">
        <TabsList>
          <TabsTrigger value="payment" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Payment Gateways
          </TabsTrigger>
          <TabsTrigger value="shipping" className="flex items-center gap-2">
            <Truck className="h-4 w-4" />
            Shipping
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            WhatsApp
          </TabsTrigger>
        </TabsList>

        <TabsContent value="payment" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {paymentProviders?.map((provider) => (
              <Card key={provider.id} data-testid={`card-payment-${provider.name}`}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle className="text-lg">{provider.displayName}</CardTitle>
                    <CardDescription>{provider.name}</CardDescription>
                  </div>
                  {provider.isConfigured ? (
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Configured
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Not Configured
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Active</Label>
                    <Switch
                      checked={provider.isActive}
                      onCheckedChange={(checked) => {
                        updatePaymentMutation.mutate({
                          id: provider.id,
                          data: { isActive: checked },
                        });
                      }}
                      data-testid={`switch-active-${provider.name}`}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setEditingProvider(provider);
                        setProviderType("payment");
                      }}
                      data-testid={`button-configure-${provider.name}`}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Configure
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setDeletePaymentId(provider.id)}
                      className="text-destructive hover:text-destructive"
                      data-testid={`button-delete-${provider.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {(!paymentProviders || paymentProviders.length === 0) && (
              <div className="col-span-3 text-center py-12 text-muted-foreground">
                <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No payment providers configured</p>
                <p className="text-sm">Click "Add Default Providers" to get started</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="shipping" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {shippingProviders?.map((provider) => (
              <Card key={provider.id} data-testid={`card-shipping-${provider.name}`}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle className="text-lg">{provider.displayName}</CardTitle>
                    <CardDescription>{provider.name}</CardDescription>
                  </div>
                  {provider.isConfigured ? (
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Configured
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Not Configured
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Active</Label>
                    <Switch
                      checked={provider.isActive}
                      onCheckedChange={(checked) => {
                        updateShippingMutation.mutate({
                          id: provider.id,
                          data: { isActive: checked },
                        });
                      }}
                      data-testid={`switch-active-${provider.name}`}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setEditingProvider(provider);
                        setProviderType("shipping");
                      }}
                      data-testid={`button-configure-${provider.name}`}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Configure
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setDeleteShippingId(provider.id)}
                      className="text-destructive hover:text-destructive"
                      data-testid={`button-delete-${provider.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {(!shippingProviders || shippingProviders.length === 0) && (
              <div className="col-span-3 text-center py-12 text-muted-foreground">
                <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No shipping providers configured</p>
                <p className="text-sm">Click "Add Default Providers" to get started</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="whatsapp" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-green-600" />
                WhatsApp Business API
              </CardTitle>
              <CardDescription>
                Connect your WhatsApp Business account to receive orders via WhatsApp
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-md">
                <div>
                  <p className="font-medium">WhatsApp Integration</p>
                  <p className="text-sm text-muted-foreground">
                    {whatsappConfig?.isConfigured ? "Connected and ready" : "Not configured"}
                  </p>
                </div>
                <Switch
                  checked={whatsappConfig?.isActive || false}
                  onCheckedChange={(checked) => {
                    updateWhatsappMutation.mutate({ isActive: checked });
                  }}
                  data-testid="switch-whatsapp-active"
                />
              </div>

              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="phoneNumberId">Phone Number ID</Label>
                  <Input
                    id="phoneNumberId"
                    placeholder="Enter WhatsApp Phone Number ID"
                    defaultValue={whatsappConfig?.phoneNumberId || ""}
                    onBlur={(e) => {
                      if (e.target.value !== whatsappConfig?.phoneNumberId) {
                        updateWhatsappMutation.mutate({ phoneNumberId: e.target.value });
                      }
                    }}
                    data-testid="input-phone-number-id"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="businessAccountId">Business Account ID</Label>
                  <Input
                    id="businessAccountId"
                    placeholder="Enter WhatsApp Business Account ID"
                    defaultValue={whatsappConfig?.businessAccountId || ""}
                    onBlur={(e) => {
                      if (e.target.value !== whatsappConfig?.businessAccountId) {
                        updateWhatsappMutation.mutate({ businessAccountId: e.target.value });
                      }
                    }}
                    data-testid="input-business-account-id"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="webhookToken">Webhook Verify Token</Label>
                  <Input
                    id="webhookToken"
                    placeholder="Enter a secret token for webhook verification"
                    defaultValue={whatsappConfig?.webhookVerifyToken || ""}
                    onBlur={(e) => {
                      if (e.target.value !== whatsappConfig?.webhookVerifyToken) {
                        updateWhatsappMutation.mutate({ webhookVerifyToken: e.target.value });
                      }
                    }}
                    data-testid="input-webhook-token"
                  />
                  <p className="text-xs text-muted-foreground">
                    Webhook URL: {window.location.origin}/webhooks/whatsapp
                  </p>
                </div>
              </div>

              <div className="p-4 bg-muted rounded-md">
                <p className="text-sm font-medium mb-2">Setup Instructions:</p>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Create a Meta Business account and WhatsApp Business App</li>
                  <li>Get your Phone Number ID and Business Account ID from Meta</li>
                  <li>Add the WHATSAPP_ACCESS_TOKEN to your environment secrets</li>
                  <li>Configure the webhook URL in Meta Developer Console</li>
                  <li>Use the verify token above when setting up the webhook</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingProvider} onOpenChange={() => setEditingProvider(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Configure {(editingProvider as any)?.displayName}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-md">
              <p className="text-sm font-medium mb-2">API Configuration Required</p>
              <p className="text-sm text-muted-foreground">
                To configure {(editingProvider as any)?.displayName}, you need to add the following secrets:
              </p>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                {providerType === "payment" && (editingProvider as PaymentProvider)?.name === "razorpay" && (
                  <>
                    <li>RAZORPAY_KEY_ID</li>
                    <li>RAZORPAY_KEY_SECRET</li>
                  </>
                )}
                {providerType === "payment" && (editingProvider as PaymentProvider)?.name === "payu" && (
                  <>
                    <li>PAYU_MERCHANT_KEY</li>
                    <li>PAYU_MERCHANT_SALT</li>
                  </>
                )}
                {providerType === "payment" && (editingProvider as PaymentProvider)?.name === "paytm" && (
                  <>
                    <li>PAYTM_MID</li>
                    <li>PAYTM_MERCHANT_KEY</li>
                  </>
                )}
                {providerType === "shipping" && (editingProvider as ShippingProvider)?.name === "shiprocket" && (
                  <>
                    <li>SHIPROCKET_EMAIL</li>
                    <li>SHIPROCKET_PASSWORD</li>
                  </>
                )}
                {providerType === "shipping" && (editingProvider as ShippingProvider)?.name === "delhivery" && (
                  <>
                    <li>DELHIVERY_API_KEY</li>
                  </>
                )}
              </ul>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                if (providerType === "payment") {
                  updatePaymentMutation.mutate({
                    id: editingProvider!.id,
                    data: { isConfigured: true },
                  });
                } else {
                  updateShippingMutation.mutate({
                    id: editingProvider!.id,
                    data: { isConfigured: true },
                  });
                }
              }}
              data-testid="button-mark-configured"
            >
              Mark as Configured
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deletePaymentId !== null} onOpenChange={() => setDeletePaymentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment Provider</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this payment provider? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletePaymentId && deletePaymentMutation.mutate(deletePaymentId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletePaymentMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteShippingId !== null} onOpenChange={() => setDeleteShippingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Shipping Provider</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this shipping provider? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteShippingId && deleteShippingMutation.mutate(deleteShippingId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteShippingMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

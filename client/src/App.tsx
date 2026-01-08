import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AuthProvider, useAuth } from "@/lib/auth";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Inventory from "@/pages/inventory";
import Purchase from "@/pages/purchase";
import Sales from "@/pages/sales";
import Parties from "@/pages/parties";
import Invoices from "@/pages/invoices";
import Payments from "@/pages/payments";
import Ledger from "@/pages/ledger";
import Reports from "@/pages/reports";
import Cart from "@/pages/cart";
import SaleOrders from "@/pages/sale-orders";
import PurchaseOrders from "@/pages/purchase-orders";
import MakesSettings from "@/pages/settings/makes";
import ModelsSettings from "@/pages/settings/models";
import VariantsSettings from "@/pages/settings/variants";
import CategoriesSettings from "@/pages/settings/categories";
import BrandsSettings from "@/pages/settings/brands";
import AccountsSettings from "@/pages/settings/accounts";
import RolesAdmin from "@/pages/settings/admin/roles";
import UsersAdmin from "@/pages/settings/admin/users";
import Catalogue from "@/pages/catalogue";
import PublicCatalogue from "@/pages/public-catalogue";
import OnlineOrders from "@/pages/online-orders";
import Integrations from "@/pages/integrations";
import POS from "@/pages/pos";
import Login from "@/pages/login";
import { Loader2 } from "lucide-react";

function ERPRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/pos" component={POS} />
      <Route path="/inventory" component={Inventory} />
      <Route path="/purchase" component={Purchase} />
      <Route path="/sales" component={Sales} />
      <Route path="/cart" component={Cart} />
      <Route path="/sale-orders" component={SaleOrders} />
      <Route path="/purchase-orders" component={PurchaseOrders} />
      <Route path="/invoices" component={Invoices} />
      <Route path="/payments" component={Payments} />
      <Route path="/parties" component={Parties} />
      <Route path="/ledger" component={Ledger} />
      <Route path="/reports" component={Reports} />
      <Route path="/catalogue" component={Catalogue} />
      <Route path="/online-orders" component={OnlineOrders} />
      <Route path="/integrations" component={Integrations} />
      <Route path="/settings/makes" component={MakesSettings} />
      <Route path="/settings/models" component={ModelsSettings} />
      <Route path="/settings/variants" component={VariantsSettings} />
      <Route path="/settings/categories" component={CategoriesSettings} />
      <Route path="/settings/brands" component={BrandsSettings} />
      <Route path="/settings/accounts" component={AccountsSettings} />
      <Route path="/admin/roles" component={RolesAdmin} />
      <Route path="/admin/users" component={UsersAdmin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ERPLayout() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex h-14 items-center justify-between gap-4 border-b bg-background px-4 shrink-0">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto p-6">
            <ERPRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AuthenticatedApp() {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();
  
  const isPublicRoute = location.startsWith("/public/");
  const isLoginRoute = location === "/login";

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isPublicRoute) {
    return (
      <Switch>
        <Route path="/public/catalogue" component={PublicCatalogue} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  if (!user && !isLoginRoute) {
    return <Redirect to="/login" />;
  }

  if (user && isLoginRoute) {
    return <Redirect to="/" />;
  }

  if (isLoginRoute) {
    return <Login />;
  }

  return <ERPLayout />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="truparts-theme">
        <TooltipProvider>
          <AuthProvider>
            <AuthenticatedApp />
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

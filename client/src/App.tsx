import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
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
import Catalogue from "@/pages/catalogue";
import PublicCatalogue from "@/pages/public-catalogue";
import OnlineOrders from "@/pages/online-orders";
import Integrations from "@/pages/integrations";

function ERPRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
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

function App() {
  const [location] = useLocation();
  
  // Check if this is a public route (no sidebar)
  const isPublicRoute = location.startsWith("/public/");

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="truparts-theme">
        <TooltipProvider>
          {isPublicRoute ? (
            <Switch>
              <Route path="/public/catalogue" component={PublicCatalogue} />
              <Route component={NotFound} />
            </Switch>
          ) : (
            <ERPLayout />
          )}
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

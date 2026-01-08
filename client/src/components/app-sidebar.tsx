import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Settings,
  Car,
  Tags,
  BadgeCheck,
  Layers,
  Wallet,
  ChevronDown,
  FileText,
  CreditCard,
  BookOpen,
  BarChart3,
  CheckSquare,
  BookMarked,
  ClipboardList,
  Globe,
  Plug,
  Shield,
  UserCog,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useState } from "react";
import logoImage from "@assets/WhatsApp_Image_2026-01-06_at_6.52.06_PM_1767706025526.jpeg";

const mainNavItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Inventory", url: "/inventory", icon: Package },
  { title: "Cart", url: "/cart", icon: ShoppingCart },
  { title: "Sale Orders", url: "/sale-orders", icon: FileText },
  { title: "Purchase Orders", url: "/purchase-orders", icon: ClipboardList },
  { title: "Purchase", url: "/purchase", icon: Truck },
  { title: "Sales", url: "/sales", icon: CreditCard },
  { title: "Invoices", url: "/invoices", icon: FileText },
  { title: "Payments", url: "/payments", icon: CreditCard },
  { title: "Parties", url: "/parties", icon: Users },
  { title: "Ledger", url: "/ledger", icon: BookOpen },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Catalogue", url: "/catalogue", icon: BookMarked },
  { title: "Online Orders", url: "/online-orders", icon: Globe },
  { title: "Integrations", url: "/integrations", icon: Plug },
];

const settingsItems = [
  {
    title: "Inventory Settings",
    icon: Package,
    children: [
      { title: "Car Makes", url: "/settings/makes", icon: Car },
      { title: "Models", url: "/settings/models", icon: Car },
      { title: "Variants", url: "/settings/variants", icon: Car },
      { title: "Categories", url: "/settings/categories", icon: Layers },
      { title: "Brands", url: "/settings/brands", icon: BadgeCheck },
    ],
  },
  {
    title: "Accounts",
    icon: Wallet,
    children: [
      { title: "Cash & Bank", url: "/settings/accounts", icon: Wallet },
    ],
  },
];

const adminItems = [
  { title: "User Management", url: "/admin/users", icon: UserCog },
  { title: "Role Management", url: "/admin/roles", icon: Shield },
];

export function AppSidebar() {
  const [location] = useLocation();
  const [openSettings, setOpenSettings] = useState<string[]>([]);
  const { user, logout, hasPermission } = useAuth();

  const toggleSetting = (title: string) => {
    setOpenSettings((prev) =>
      prev.includes(title)
        ? prev.filter((t) => t !== title)
        : [...prev, title]
    );
  };

  const showAdmin = hasPermission('admin_users', 'canView') || hasPermission('admin_roles', 'canView');

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#D9534F] text-white">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg" data-testid="text-app-name">
              <span className="text-[#D9534F]">Tru</span>
              <span className="text-foreground">Parts</span>
              <span className="text-[10px] align-super text-muted-foreground">TM</span>
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Main Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase()}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Settings
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsItems.map((item) => (
                <Collapsible
                  key={item.title}
                  open={openSettings.includes(item.title)}
                  onOpenChange={() => toggleSetting(item.title)}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                        <ChevronDown
                          className={`ml-auto h-4 w-4 transition-transform ${
                            openSettings.includes(item.title) ? "rotate-180" : ""
                          }`}
                        />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.children.map((child) => (
                          <SidebarMenuSubItem key={child.title}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={location === child.url}
                            >
                              <Link href={child.url} data-testid={`nav-${child.title.toLowerCase().replace(/\s+/g, '-')}`}>
                                <child.icon className="h-3 w-3" />
                                <span>{child.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {showAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Administration
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => {
                  const permModule = item.url === '/admin/users' ? 'admin_users' : 'admin_roles';
                  if (!hasPermission(permModule, 'canView')) return null;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.url}
                        data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Link href={item.url}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="space-y-3">
          {user && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium truncate" data-testid="text-user-name">{user.fullName}</span>
                <span className="text-xs text-muted-foreground truncate">{user.roleName}</span>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={logout}
                data-testid="button-logout"
                className="shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div className="text-xs text-muted-foreground">
            <span>FY 2025-26</span>
            <span className="mx-2">|</span>
            <span>INR</span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

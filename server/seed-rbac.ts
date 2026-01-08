import bcrypt from "bcrypt";
import { db } from "./db";
import { roles, rolePermissions, users, PERMISSION_MODULES, type PermissionModule } from "@shared/schema";
import { eq } from "drizzle-orm";

async function seedRBAC() {
  console.log("Seeding RBAC data...");

  // Check if admin role already exists
  const existingRoles = await db.select().from(roles);
  if (existingRoles.length > 0) {
    console.log("RBAC data already exists, skipping seed.");
    return;
  }

  // Create Admin role with full permissions
  const [adminRole] = await db.insert(roles).values({
    name: "Admin",
    description: "Full system access",
    isSystemRole: true,
  }).returning();

  // Add all permissions for Admin
  for (const mod of PERMISSION_MODULES) {
    await db.insert(rolePermissions).values({
      roleId: adminRole.id,
      module: mod,
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
    });
  }
  console.log("Created Admin role with full permissions");

  // Create Manager role (all except integrations/admin)
  const [managerRole] = await db.insert(roles).values({
    name: "Manager",
    description: "Full access except system settings and integrations",
    isSystemRole: true,
  }).returning();

  const managerExclude = ['integrations', 'admin_users', 'admin_roles'];
  for (const mod of PERMISSION_MODULES) {
    const isExcluded = managerExclude.includes(mod);
    await db.insert(rolePermissions).values({
      roleId: managerRole.id,
      module: mod,
      canView: !isExcluded,
      canCreate: !isExcluded,
      canEdit: !isExcluded,
      canDelete: !isExcluded,
    });
  }
  console.log("Created Manager role");

  // Create Counter Sales role (sales workflow only)
  const [counterSalesRole] = await db.insert(roles).values({
    name: "Counter Sales",
    description: "Sales counter operations only",
    isSystemRole: true,
  }).returning();

  const counterSalesModules = ['dashboard', 'inventory', 'cart', 'sales', 'invoices', 'parties', 'payments', 'catalogue'];
  for (const mod of PERMISSION_MODULES) {
    const hasAccess = counterSalesModules.includes(mod);
    await db.insert(rolePermissions).values({
      roleId: counterSalesRole.id,
      module: mod,
      canView: hasAccess,
      canCreate: hasAccess && mod !== 'dashboard',
      canEdit: hasAccess && mod !== 'dashboard',
      canDelete: false,
    });
  }
  console.log("Created Counter Sales role");

  // Create Marketing role (view-only with payment-in access)
  const [marketingRole] = await db.insert(roles).values({
    name: "Marketing",
    description: "View-only access with payment collection",
    isSystemRole: false,
  }).returning();

  const marketingViewModules = ['dashboard', 'inventory', 'catalogue', 'parties', 'reports'];
  const marketingEditModules = ['payments'];
  for (const mod of PERMISSION_MODULES) {
    const canView = marketingViewModules.includes(mod) || marketingEditModules.includes(mod);
    const canEdit = marketingEditModules.includes(mod);
    await db.insert(rolePermissions).values({
      roleId: marketingRole.id,
      module: mod,
      canView,
      canCreate: canEdit,
      canEdit: canEdit,
      canDelete: false,
    });
  }
  console.log("Created Marketing role");

  // Create default admin user
  const passwordHash = await bcrypt.hash("admin123", 10);
  await db.insert(users).values({
    username: "admin@truparts.in",
    passwordHash,
    fullName: "System Administrator",
    email: "admin@truparts.in",
    roleId: adminRole.id,
    isActive: true,
  });
  console.log("Created default admin user (login: admin@truparts.in, password: admin123)");

  console.log("RBAC seeding complete!");
}

seedRBAC()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
  });

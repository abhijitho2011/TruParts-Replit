import { db } from "./db";
import { users, roles, rolePermissions, PERMISSION_MODULES } from "@shared/schema";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";

export async function seedRBACIfNeeded() {
  try {
    const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
    
    if (existingUsers.length > 0) {
      console.log("RBAC already seeded, skipping...");
      return;
    }

    console.log("No users found, seeding RBAC data...");

    const existingRoles = await db.select({ id: roles.id }).from(roles).limit(1);
    
    let adminRoleId: number;

    if (existingRoles.length === 0) {
      const [adminRole] = await db.insert(roles).values({
        name: "Admin",
        description: "Full system access",
        isSystemRole: true,
      }).returning();
      adminRoleId = adminRole.id;

      for (const mod of PERMISSION_MODULES) {
        await db.insert(rolePermissions).values({
          roleId: adminRoleId,
          module: mod,
          canView: true,
          canCreate: true,
          canEdit: true,
          canDelete: true,
        });
      }
      console.log("Created Admin role with full permissions");

      const [managerRole] = await db.insert(roles).values({
        name: "Manager",
        description: "Full access except system settings and integrations",
        isSystemRole: true,
      }).returning();

      for (const mod of PERMISSION_MODULES) {
        const hasFullAccess = !['integrations', 'admin_users', 'admin_roles'].includes(mod);
        await db.insert(rolePermissions).values({
          roleId: managerRole.id,
          module: mod,
          canView: hasFullAccess,
          canCreate: hasFullAccess,
          canEdit: hasFullAccess,
          canDelete: hasFullAccess,
        });
      }
      console.log("Created Manager role");

      const [counterRole] = await db.insert(roles).values({
        name: "Counter Sales",
        description: "Sales counter operations only",
        isSystemRole: true,
      }).returning();

      const counterModules = ['dashboard', 'inventory', 'cart', 'sales', 'invoices', 'payments', 'parties', 'catalogue'];
      for (const mod of PERMISSION_MODULES) {
        const hasAccess = counterModules.includes(mod);
        await db.insert(rolePermissions).values({
          roleId: counterRole.id,
          module: mod,
          canView: hasAccess,
          canCreate: hasAccess && mod !== 'dashboard',
          canEdit: hasAccess && mod !== 'dashboard',
          canDelete: false,
        });
      }
      console.log("Created Counter Sales role");
    } else {
      const [existingAdminRole] = await db.select().from(roles).where(eq(roles.name, "Admin")).limit(1);
      adminRoleId = existingAdminRole?.id || existingRoles[0].id;
    }

    const passwordHash = await bcrypt.hash("admin123", 10);
    await db.insert(users).values({
      username: "admin@truparts.in",
      passwordHash,
      fullName: "System Administrator",
      email: "admin@truparts.in",
      roleId: adminRoleId,
      isActive: true,
    });
    console.log("Created default admin user (login: admin@truparts.in, password: admin123)");

    console.log("RBAC seeding complete!");
  } catch (error) {
    console.error("Error during RBAC seeding:", error);
  }
}

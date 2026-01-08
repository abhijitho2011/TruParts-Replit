import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============= VEHICLE HIERARCHY =============
export const makes = pgTable("makes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
});

export const makesRelations = relations(makes, ({ many }) => ({
  models: many(models),
}));

export const models = pgTable("models", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  makeId: integer("make_id").notNull().references(() => makes.id),
  isActive: boolean("is_active").notNull().default(true),
});

export const modelsRelations = relations(models, ({ one, many }) => ({
  make: one(makes, { fields: [models.makeId], references: [makes.id] }),
  variants: many(variants),
}));

export const variants = pgTable("variants", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  modelId: integer("model_id").notNull().references(() => models.id),
  isActive: boolean("is_active").notNull().default(true),
});

export const variantsRelations = relations(variants, ({ one }) => ({
  model: one(models, { fields: [variants.modelId], references: [models.id] }),
}));

// ============= CATEGORY HIERARCHY =============
export const categories = pgTable("categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  subCategories: many(subCategories),
}));

export const subCategories = pgTable("sub_categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  isActive: boolean("is_active").notNull().default(true),
});

export const subCategoriesRelations = relations(subCategories, ({ one }) => ({
  category: one(categories, { fields: [subCategories.categoryId], references: [categories.id] }),
}));

// ============= BRAND MASTER =============
export const brands = pgTable("brands", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  isOem: boolean("is_oem").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
});

// ============= PRODUCTS & SKUs =============
export const products = pgTable("products", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  brandId: integer("brand_id").notNull().references(() => brands.id),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  subCategoryId: integer("sub_category_id").notNull().references(() => subCategories.id),
  makeId: integer("make_id").notNull().references(() => makes.id),
  modelId: integer("model_id").notNull().references(() => models.id),
  variantId: integer("variant_id").notNull().references(() => variants.id),
  hsCode: text("hs_code").notNull(),
  gstPercent: decimal("gst_percent", { precision: 5, scale: 2 }).notNull(),
  purchasePrice: decimal("purchase_price", { precision: 12, scale: 2 }).notNull(),
  salePrice: decimal("sale_price", { precision: 12, scale: 2 }).notNull(),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  reorderLevel: integer("reorder_level").notNull().default(5),
  lengthCm: decimal("length_cm", { precision: 10, scale: 2 }),
  widthCm: decimal("width_cm", { precision: 10, scale: 2 }),
  heightCm: decimal("height_cm", { precision: 10, scale: 2 }),
  storageRack: text("storage_rack"),
  imageUrls: text("image_urls").array().default([]),
  isActive: boolean("is_active").notNull().default(true),
});

export const productsRelations = relations(products, ({ one, many }) => ({
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  subCategory: one(subCategories, { fields: [products.subCategoryId], references: [subCategories.id] }),
  make: one(makes, { fields: [products.makeId], references: [makes.id] }),
  model: one(models, { fields: [products.modelId], references: [models.id] }),
  variant: one(variants, { fields: [products.variantId], references: [variants.id] }),
  skus: many(skus),
}));

export const skus = pgTable("skus", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: text("code").notNull().unique(),
  productId: integer("product_id").notNull().references(() => products.id),
  isActive: boolean("is_active").notNull().default(true),
});

export const skusRelations = relations(skus, ({ one }) => ({
  product: one(products, { fields: [skus.productId], references: [products.id] }),
}));

// ============= PARTY (CUSTOMER/SUPPLIER) MANAGEMENT =============
export const parties = pgTable("parties", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  partyType: text("party_type").notNull().default("customer"), // 'customer' or 'supplier'
  gstin: text("gstin"),
  address: text("address"),
  phone: text("phone"),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  creditLimit: decimal("credit_limit", { precision: 12, scale: 2 }).notNull().default("0"),
  openingBalance: decimal("opening_balance", { precision: 12, scale: 2 }).notNull().default("0"),
  currentBalance: decimal("current_balance", { precision: 12, scale: 2 }).notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
});

export const partiesRelations = relations(parties, ({ many }) => ({
  invoices: many(invoices),
  payments: many(payments),
}));

// ============= ACCOUNTS (CASH & BANK) =============
export const accounts = pgTable("accounts", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'cash' or 'bank'
  bankName: text("bank_name"),
  accountNumber: text("account_number"),
  ifscCode: text("ifsc_code"),
  balance: decimal("balance", { precision: 14, scale: 2 }).notNull().default("0"),
  isDefault: boolean("is_default").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
});

// ============= INVOICES =============
export const invoices = pgTable("invoices", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  transactionType: text("transaction_type").notNull().default("sale"), // 'sale' or 'purchase'
  invoiceNumber: text("invoice_number").notNull().unique(),
  invoiceDate: date("invoice_date").notNull(),
  partyId: integer("party_id").references(() => parties.id),
  partyName: text("party_name").notNull(),
  isCashSale: boolean("is_cash_sale").notNull().default(true),
  subtotal: decimal("subtotal", { precision: 14, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 12, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 12, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 14, scale: 2 }).notNull(),
  discountMode: text("discount_mode").default("cash"), // 'cash' or 'percent'
  discountValue: decimal("discount_value", { precision: 12, scale: 2 }).default("0"),
  discountAmount: decimal("discount_amount", { precision: 12, scale: 2 }).default("0"),
  roundOffAmount: decimal("round_off_amount", { precision: 8, scale: 2 }).default("0"),
  grandTotal: decimal("grand_total", { precision: 14, scale: 2 }).notNull().default("0"),
  receivedAmount: decimal("received_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  balanceAmount: decimal("balance_amount", { precision: 14, scale: 2 }).notNull(),
  paymentMode: text("payment_mode").notNull(), // 'cash', 'bank', 'split'
  accountId: integer("account_id").references(() => accounts.id),
  status: text("status").notNull().default("pending"), // 'pending', 'partial', 'paid'
  financialYear: text("financial_year").notNull(),
  supplierInvoiceNumber: text("supplier_invoice_number"), // For purchases
  supplierInvoiceDate: date("supplier_invoice_date"), // For purchases
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  party: one(parties, { fields: [invoices.partyId], references: [parties.id] }),
  account: one(accounts, { fields: [invoices.accountId], references: [accounts.id] }),
  items: many(invoiceItems),
  payments: many(payments),
}));

export const invoiceItems = pgTable("invoice_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceId: integer("invoice_id").notNull().references(() => invoices.id),
  productId: integer("product_id").notNull().references(() => products.id),
  skuCode: text("sku_code"),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
  gstPercent: decimal("gst_percent", { precision: 5, scale: 2 }).notNull(),
  taxableAmount: decimal("taxable_amount", { precision: 12, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 10, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 10, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
});

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, { fields: [invoiceItems.invoiceId], references: [invoices.id] }),
  product: one(products, { fields: [invoiceItems.productId], references: [products.id] }),
}));

// ============= PAYMENTS =============
export const payments = pgTable("payments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  transactionType: text("transaction_type").notNull().default("receipt"), // 'receipt' (from customer) or 'payment' (to supplier)
  partyId: integer("party_id").notNull().references(() => parties.id),
  invoiceId: integer("invoice_id").references(() => invoices.id),
  amount: decimal("amount", { precision: 14, scale: 2 }).notNull(),
  paymentMode: text("payment_mode").notNull(),
  accountId: integer("account_id").references(() => accounts.id),
  paymentDate: date("payment_date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentsRelations = relations(payments, ({ one }) => ({
  party: one(parties, { fields: [payments.partyId], references: [parties.id] }),
  invoice: one(invoices, { fields: [payments.invoiceId], references: [invoices.id] }),
  account: one(accounts, { fields: [payments.accountId], references: [accounts.id] }),
}));

// ============= SHOPPING CART =============
export const cartItems = pgTable("cart_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  productId: integer("product_id").notNull().references(() => products.id),
  skuCode: text("sku_code"),
  quantity: integer("quantity").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  product: one(products, { fields: [cartItems.productId], references: [products.id] }),
}));

// ============= SALE ORDERS (QUOTATIONS / PENDING ORDERS) =============
export const saleOrders = pgTable("sale_orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderNumber: text("order_number").notNull().unique(),
  orderDate: date("order_date").notNull(),
  partyId: integer("party_id").references(() => parties.id),
  partyName: text("party_name").notNull(),
  partyPhone: text("party_phone"),
  subtotal: decimal("subtotal", { precision: 14, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 12, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 12, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 14, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"), // 'pending', 'confirmed', 'invoiced', 'cancelled'
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const saleOrdersRelations = relations(saleOrders, ({ one, many }) => ({
  party: one(parties, { fields: [saleOrders.partyId], references: [parties.id] }),
  items: many(saleOrderItems),
}));

export const saleOrderItems = pgTable("sale_order_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  saleOrderId: integer("sale_order_id").notNull().references(() => saleOrders.id),
  productId: integer("product_id").notNull().references(() => products.id),
  skuCode: text("sku_code"),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
  gstPercent: decimal("gst_percent", { precision: 5, scale: 2 }).notNull(),
  taxableAmount: decimal("taxable_amount", { precision: 12, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 10, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 10, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
});

export const saleOrderItemsRelations = relations(saleOrderItems, ({ one }) => ({
  saleOrder: one(saleOrders, { fields: [saleOrderItems.saleOrderId], references: [saleOrders.id] }),
  product: one(products, { fields: [saleOrderItems.productId], references: [products.id] }),
}));

// ============= PURCHASE ORDERS =============
export const purchaseOrders = pgTable("purchase_orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderNumber: text("order_number").notNull().unique(),
  orderDate: date("order_date").notNull(),
  partyId: integer("party_id").notNull().references(() => parties.id),
  partyName: text("party_name").notNull(),
  subtotal: decimal("subtotal", { precision: 14, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 12, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 12, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 14, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"), // 'pending', 'confirmed', 'received', 'cancelled'
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
  party: one(parties, { fields: [purchaseOrders.partyId], references: [parties.id] }),
  items: many(purchaseOrderItems),
}));

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  purchaseOrderId: integer("purchase_order_id").notNull().references(() => purchaseOrders.id),
  productId: integer("product_id").notNull().references(() => products.id),
  skuCode: text("sku_code"),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
  gstPercent: decimal("gst_percent", { precision: 5, scale: 2 }).notNull(),
  taxableAmount: decimal("taxable_amount", { precision: 12, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 10, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 10, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
});

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  purchaseOrder: one(purchaseOrders, { fields: [purchaseOrderItems.purchaseOrderId], references: [purchaseOrders.id] }),
  product: one(products, { fields: [purchaseOrderItems.productId], references: [products.id] }),
}));

// ============= STOCK ADJUSTMENTS (AUDIT TRAIL) =============
export const stockAdjustments = pgTable("stock_adjustments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  productId: integer("product_id").notNull().references(() => products.id),
  previousQuantity: integer("previous_quantity").notNull(),
  newQuantity: integer("new_quantity").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const stockAdjustmentsRelations = relations(stockAdjustments, ({ one }) => ({
  product: one(products, { fields: [stockAdjustments.productId], references: [products.id] }),
}));

// ============= PAYMENT PROVIDERS =============
export const paymentProviders = pgTable("payment_providers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(), // 'razorpay', 'payu', 'paytm'
  displayName: text("display_name").notNull(),
  isActive: boolean("is_active").notNull().default(false),
  isConfigured: boolean("is_configured").notNull().default(false),
  config: text("config"), // JSON string for non-sensitive config
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============= SHIPPING PROVIDERS =============
export const shippingProviders = pgTable("shipping_providers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(), // 'shiprocket', 'delhivery'
  displayName: text("display_name").notNull(),
  isActive: boolean("is_active").notNull().default(false),
  isConfigured: boolean("is_configured").notNull().default(false),
  config: text("config"), // JSON string for non-sensitive config
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============= ONLINE ORDERS (PUBLIC E-COMMERCE) =============
export const onlineOrders = pgTable("online_orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderNumber: text("order_number").notNull().unique(),
  orderDate: date("order_date").notNull(),
  channel: text("channel").notNull().default("website"), // 'website', 'whatsapp'
  status: text("status").notNull().default("pending"), // 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'
  paymentStatus: text("payment_status").notNull().default("pending"), // 'pending', 'paid', 'failed', 'refunded'
  
  // Customer info
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  
  // Shipping address
  shippingAddress: text("shipping_address").notNull(),
  shippingCity: text("shipping_city").notNull(),
  shippingState: text("shipping_state").notNull(),
  shippingPincode: text("shipping_pincode").notNull(),
  
  // Amounts
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 10, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 10, scale: 2 }).notNull(),
  shippingAmount: decimal("shipping_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  grandTotal: decimal("grand_total", { precision: 12, scale: 2 }).notNull(),
  
  // Payment tracking
  paymentProviderId: integer("payment_provider_id").references(() => paymentProviders.id),
  paymentOrderId: text("payment_order_id"), // Provider's order ID
  paymentTransactionId: text("payment_transaction_id"), // Provider's transaction ID
  
  // Shipping tracking
  shippingProviderId: integer("shipping_provider_id").references(() => shippingProviders.id),
  trackingNumber: text("tracking_number"),
  shippingLabel: text("shipping_label"), // URL or reference
  
  // WhatsApp specific
  whatsappChatId: text("whatsapp_chat_id"),
  
  // Notes
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const onlineOrdersRelations = relations(onlineOrders, ({ one, many }) => ({
  paymentProvider: one(paymentProviders, { fields: [onlineOrders.paymentProviderId], references: [paymentProviders.id] }),
  shippingProvider: one(shippingProviders, { fields: [onlineOrders.shippingProviderId], references: [shippingProviders.id] }),
  items: many(onlineOrderItems),
}));

export const onlineOrderItems = pgTable("online_order_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  onlineOrderId: integer("online_order_id").notNull().references(() => onlineOrders.id),
  productId: integer("product_id").notNull().references(() => products.id),
  skuCode: text("sku_code"),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
  gstPercent: decimal("gst_percent", { precision: 5, scale: 2 }).notNull(),
  taxableAmount: decimal("taxable_amount", { precision: 12, scale: 2 }).notNull(),
  cgstAmount: decimal("cgst_amount", { precision: 10, scale: 2 }).notNull(),
  sgstAmount: decimal("sgst_amount", { precision: 10, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
});

export const onlineOrderItemsRelations = relations(onlineOrderItems, ({ one }) => ({
  onlineOrder: one(onlineOrders, { fields: [onlineOrderItems.onlineOrderId], references: [onlineOrders.id] }),
  product: one(products, { fields: [onlineOrderItems.productId], references: [products.id] }),
}));

// ============= WHATSAPP CONFIGURATION =============
export const whatsappConfig = pgTable("whatsapp_config", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  isActive: boolean("is_active").notNull().default(false),
  isConfigured: boolean("is_configured").notNull().default(false),
  phoneNumberId: text("phone_number_id"),
  businessAccountId: text("business_account_id"),
  catalogId: text("catalog_id"),
  webhookVerifyToken: text("webhook_verify_token"),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============= ROLES & USERS (RBAC) =============
export const roles = pgTable("roles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  description: text("description"),
  isSystemRole: boolean("is_system_role").notNull().default(false), // Admin, etc. can't be deleted
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Permission modules and actions matrix stored as JSON
// Each role has permissions like: { dashboard: ['view'], inventory: ['view', 'create', 'edit'], ... }
export const rolePermissions = pgTable("role_permissions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  module: text("module").notNull(), // 'dashboard', 'inventory', 'sales', etc.
  canView: boolean("can_view").notNull().default(false),
  canCreate: boolean("can_create").notNull().default(false),
  canEdit: boolean("can_edit").notNull().default(false),
  canDelete: boolean("can_delete").notNull().default(false),
});

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, { fields: [rolePermissions.roleId], references: [roles.id] }),
}));

export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  roleId: integer("role_id").notNull().references(() => roles.id),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ one }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
}));

export const rolesRelations = relations(roles, ({ many }) => ({
  permissions: many(rolePermissions),
  users: many(users),
}));

// Available modules for permission configuration
export const PERMISSION_MODULES = [
  'dashboard',
  'inventory',
  'cart',
  'sale_orders',
  'purchase_orders',
  'purchase',
  'sales',
  'invoices',
  'payments',
  'parties',
  'ledger',
  'reports',
  'catalogue',
  'online_orders',
  'integrations',
  'settings_makes',
  'settings_models',
  'settings_variants',
  'settings_categories',
  'settings_brands',
  'settings_accounts',
  'admin_users',
  'admin_roles',
] as const;

export type PermissionModule = typeof PERMISSION_MODULES[number];

// ============= INSERT SCHEMAS =============
export const insertMakeSchema = createInsertSchema(makes).omit({ id: true });
export const insertModelSchema = createInsertSchema(models).omit({ id: true });
export const insertVariantSchema = createInsertSchema(variants).omit({ id: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export const insertSubCategorySchema = createInsertSchema(subCategories).omit({ id: true });
export const insertBrandSchema = createInsertSchema(brands).omit({ id: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, stockQuantity: true });
export const insertSkuSchema = createInsertSchema(skus).omit({ id: true });
export const insertPartySchema = createInsertSchema(parties).omit({ id: true, currentBalance: true });
export const insertAccountSchema = createInsertSchema(accounts).omit({ id: true, balance: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({ id: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true });
export const insertStockAdjustmentSchema = createInsertSchema(stockAdjustments).omit({ id: true, createdAt: true });
export const insertCartItemSchema = createInsertSchema(cartItems).omit({ id: true, createdAt: true });
export const insertSaleOrderSchema = createInsertSchema(saleOrders).omit({ id: true, createdAt: true });
export const insertSaleOrderItemSchema = createInsertSchema(saleOrderItems).omit({ id: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, createdAt: true });
export const insertPurchaseOrderItemSchema = createInsertSchema(purchaseOrderItems).omit({ id: true });
export const insertPaymentProviderSchema = createInsertSchema(paymentProviders).omit({ id: true, createdAt: true });
export const insertShippingProviderSchema = createInsertSchema(shippingProviders).omit({ id: true, createdAt: true });
export const insertOnlineOrderSchema = createInsertSchema(onlineOrders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOnlineOrderItemSchema = createInsertSchema(onlineOrderItems).omit({ id: true });
export const insertWhatsappConfigSchema = createInsertSchema(whatsappConfig).omit({ id: true, createdAt: true });
export const insertRoleSchema = createInsertSchema(roles).omit({ id: true, createdAt: true });
export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({ id: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, lastLoginAt: true });

// ============= TYPES =============
export type Make = typeof makes.$inferSelect;
export type InsertMake = z.infer<typeof insertMakeSchema>;
export type Model = typeof models.$inferSelect;
export type InsertModel = z.infer<typeof insertModelSchema>;
export type Variant = typeof variants.$inferSelect;
export type InsertVariant = z.infer<typeof insertVariantSchema>;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type SubCategory = typeof subCategories.$inferSelect;
export type InsertSubCategory = z.infer<typeof insertSubCategorySchema>;
export type Brand = typeof brands.$inferSelect;
export type InsertBrand = z.infer<typeof insertBrandSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Sku = typeof skus.$inferSelect;
export type InsertSku = z.infer<typeof insertSkuSchema>;
export type Party = typeof parties.$inferSelect;
export type InsertParty = z.infer<typeof insertPartySchema>;
export type Account = typeof accounts.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type StockAdjustment = typeof stockAdjustments.$inferSelect;
export type InsertStockAdjustment = z.infer<typeof insertStockAdjustmentSchema>;
export type CartItemDB = typeof cartItems.$inferSelect;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type SaleOrder = typeof saleOrders.$inferSelect;
export type InsertSaleOrder = z.infer<typeof insertSaleOrderSchema>;
export type SaleOrderItem = typeof saleOrderItems.$inferSelect;
export type InsertSaleOrderItem = z.infer<typeof insertSaleOrderItemSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = z.infer<typeof insertPurchaseOrderItemSchema>;
export type PaymentProvider = typeof paymentProviders.$inferSelect;
export type InsertPaymentProvider = z.infer<typeof insertPaymentProviderSchema>;
export type ShippingProvider = typeof shippingProviders.$inferSelect;
export type InsertShippingProvider = z.infer<typeof insertShippingProviderSchema>;
export type OnlineOrder = typeof onlineOrders.$inferSelect;
export type InsertOnlineOrder = z.infer<typeof insertOnlineOrderSchema>;
export type OnlineOrderItem = typeof onlineOrderItems.$inferSelect;
export type InsertOnlineOrderItem = z.infer<typeof insertOnlineOrderItemSchema>;
export type WhatsappConfig = typeof whatsappConfig.$inferSelect;
export type InsertWhatsappConfig = z.infer<typeof insertWhatsappConfigSchema>;
export type Role = typeof roles.$inferSelect;
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

// ============= EXTENDED TYPES FOR FRONTEND =============
export type ProductWithRelations = Product & {
  brand?: Brand;
  category?: Category;
  subCategory?: SubCategory;
  make?: Make;
  model?: Model;
  variant?: Variant;
  skus?: Sku[];
};

export type InvoiceWithRelations = Invoice & {
  party?: Party | null;
  items?: InvoiceItem[];
};

export type ModelWithMake = Model & {
  make?: Make;
};

export type VariantWithModel = Variant & {
  model?: ModelWithMake;
};

export type SubCategoryWithCategory = SubCategory & {
  category?: Category;
};

export type CartItemWithProduct = CartItemDB & {
  product: ProductWithRelations;
};

export type SaleOrderWithItems = SaleOrder & {
  party?: Party | null;
  items?: SaleOrderItem[];
};

export type PurchaseOrderWithItems = PurchaseOrder & {
  party?: Party;
  items?: PurchaseOrderItem[];
};

export type OnlineOrderWithItems = OnlineOrder & {
  items?: OnlineOrderItem[];
  paymentProvider?: PaymentProvider | null;
  shippingProvider?: ShippingProvider | null;
};

export type RoleWithPermissions = Role & {
  permissions?: RolePermission[];
};

export type UserWithRole = Omit<User, 'passwordHash'> & {
  role?: RoleWithPermissions;
};

export type UserSession = {
  id: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  permissions: Record<PermissionModule, { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean }>;
};

// Cart types for frontend
export interface CartItem {
  productId: number;
  product: ProductWithRelations;
  skuCode?: string;
  quantity: number;
  unitPrice: string;
  gstPercent: string;
}

// Catalogue product type (excludes sensitive purchase price)
export interface CatalogueProduct {
  id: number;
  name: string;
  brandName: string;
  categoryName: string;
  subCategoryName: string;
  makeName: string;
  modelName: string;
  variantName: string;
  hsCode: string;
  gstPercent: string;
  salePrice: string;
  stockQuantity: number;
  inStock: boolean;
  imageUrls: string[] | null;
  skus: string[];
}

// Dashboard stats
export interface DashboardStats {
  salesToday: string;
  totalOutstanding: string;
  lowStockCount: number;
  totalInventoryValue: string;
}

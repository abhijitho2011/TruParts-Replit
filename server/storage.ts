import { db } from "./db";
import { eq, and, ilike, or, lte, sql, desc } from "drizzle-orm";
import {
  makes, models, variants, categories, subCategories, brands,
  products, skus, parties, accounts, invoices, invoiceItems,
  payments, stockAdjustments, cartItems, saleOrders, saleOrderItems,
  purchaseOrders, purchaseOrderItems, paymentProviders, shippingProviders,
  onlineOrders, onlineOrderItems, whatsappConfig, roles, rolePermissions, users,
  type Make, type InsertMake,
  type Model, type InsertModel,
  type Variant, type InsertVariant,
  type Category, type InsertCategory,
  type SubCategory, type InsertSubCategory,
  type Brand, type InsertBrand,
  type Product, type InsertProduct,
  type Sku, type InsertSku,
  type Party, type InsertParty,
  type Account, type InsertAccount,
  type Invoice, type InsertInvoice,
  type InvoiceItem, type InsertInvoiceItem,
  type Payment, type InsertPayment,
  type CartItemDB, type InsertCartItem,
  type SaleOrder, type InsertSaleOrder,
  type SaleOrderItem, type InsertSaleOrderItem,
  type PurchaseOrder, type InsertPurchaseOrder,
  type PurchaseOrderItem, type InsertPurchaseOrderItem,
  type PaymentProvider, type InsertPaymentProvider,
  type ShippingProvider, type InsertShippingProvider,
  type OnlineOrder, type InsertOnlineOrder,
  type OnlineOrderItem, type InsertOnlineOrderItem,
  type WhatsappConfig, type InsertWhatsappConfig,
  type Role, type InsertRole,
  type RolePermission, type InsertRolePermission,
  type User, type InsertUser,
  type ProductWithRelations,
  type ModelWithMake,
  type VariantWithModel,
  type SubCategoryWithCategory,
  type InvoiceWithRelations,
  type CartItemWithProduct,
  type SaleOrderWithItems,
  type PurchaseOrderWithItems,
  type OnlineOrderWithItems,
  type CatalogueProduct,
  type RoleWithPermissions,
  type UserWithRole,
  type UserSession,
  type PermissionModule,
  PERMISSION_MODULES,
} from "@shared/schema";

export interface IStorage {
  getMakes(): Promise<Make[]>;
  getMake(id: number): Promise<Make | undefined>;
  createMake(data: InsertMake): Promise<Make>;
  updateMake(id: number, data: Partial<InsertMake>): Promise<Make | undefined>;
  deleteMake(id: number): Promise<void>;

  getModels(makeId?: number): Promise<Model[]>;
  getModelsWithMake(): Promise<ModelWithMake[]>;
  getModel(id: number): Promise<Model | undefined>;
  createModel(data: InsertModel): Promise<Model>;
  updateModel(id: number, data: Partial<InsertModel>): Promise<Model | undefined>;
  deleteModel(id: number): Promise<void>;

  getVariants(modelId?: number): Promise<Variant[]>;
  getVariantsWithModel(): Promise<VariantWithModel[]>;
  getVariant(id: number): Promise<Variant | undefined>;
  createVariant(data: InsertVariant): Promise<Variant>;
  updateVariant(id: number, data: Partial<InsertVariant>): Promise<Variant | undefined>;
  deleteVariant(id: number): Promise<void>;

  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(data: InsertCategory): Promise<Category>;
  updateCategory(id: number, data: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<void>;

  getSubCategories(categoryId?: number): Promise<SubCategory[]>;
  getSubCategoriesWithCategory(): Promise<SubCategoryWithCategory[]>;
  getSubCategory(id: number): Promise<SubCategory | undefined>;
  createSubCategory(data: InsertSubCategory): Promise<SubCategory>;
  updateSubCategory(id: number, data: Partial<InsertSubCategory>): Promise<SubCategory | undefined>;
  deleteSubCategory(id: number): Promise<void>;

  getBrands(): Promise<Brand[]>;
  getBrand(id: number): Promise<Brand | undefined>;
  createBrand(data: InsertBrand): Promise<Brand>;
  updateBrand(id: number, data: Partial<InsertBrand>): Promise<Brand | undefined>;
  deleteBrand(id: number): Promise<void>;

  getProducts(filters?: { search?: string; makeId?: number; modelId?: number; variantId?: number; brandId?: number; categoryId?: number; subCategoryId?: number; stockStatus?: string }): Promise<ProductWithRelations[]>;
  getProduct(id: number): Promise<ProductWithRelations | undefined>;
  getLowStockProducts(): Promise<ProductWithRelations[]>;
  createProduct(data: InsertProduct & { skus: string[]; openingStock: number }): Promise<Product>;
  updateProduct(id: number, data: Partial<InsertProduct> & { skus?: string[] }): Promise<Product | undefined>;
  updateProductStock(id: number, quantity: number, reason: string): Promise<void>;

  getParties(search?: string, partyType?: string): Promise<Party[]>;
  getParty(id: number): Promise<Party | undefined>;
  createParty(data: InsertParty): Promise<Party>;
  updateParty(id: number, data: Partial<InsertParty>): Promise<Party | undefined>;
  updatePartyBalance(id: number, amount: number): Promise<void>;

  getAccounts(): Promise<Account[]>;
  getAccount(id: number): Promise<Account | undefined>;
  createAccount(data: InsertAccount): Promise<Account>;
  updateAccount(id: number, data: Partial<InsertAccount>): Promise<Account | undefined>;
  updateAccountBalance(id: number, amount: number): Promise<void>;

  getInvoices(filters?: { partyId?: number; status?: string; transactionType?: string }): Promise<InvoiceWithRelations[]>;
  getRecentInvoices(limit?: number): Promise<Invoice[]>;
  getInvoice(id: number): Promise<InvoiceWithRelations | undefined>;
  createInvoice(data: InsertInvoice, items: Omit<InsertInvoiceItem, 'invoiceId'>[]): Promise<Invoice>;
  updateInvoiceStatus(id: number, status: string, receivedAmount: string, balanceAmount: string): Promise<void>;
  getNextInvoiceNumber(financialYear: string, transactionType?: string): Promise<string>;

  createPayment(data: InsertPayment): Promise<Payment>;
  getPayments(partyId?: number, accountId?: number): Promise<Payment[]>;
  createStandalonePayment(data: { partyId: number; amount: string; paymentMode: string; accountId: number; transactionType: string; notes?: string; paymentDate: string; invoiceId?: number | null }): Promise<Payment>;
  deletePayment(id: number): Promise<void>;
  deleteInvoice(id: number): Promise<void>;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice | undefined>;

  getDashboardStats(): Promise<{
    salesToday: string;
    totalOutstanding: string;
    lowStockCount: number;
    totalInventoryValue: string;
  }>;

  // Cart operations
  getCartItems(): Promise<CartItemWithProduct[]>;
  addToCart(productId: number, quantity: number, skuCode?: string): Promise<CartItemDB>;
  updateCartItem(id: number, quantity: number): Promise<CartItemDB | undefined>;
  removeFromCart(id: number): Promise<void>;
  clearCart(): Promise<void>;

  // Sale Order operations
  getSaleOrders(): Promise<SaleOrderWithItems[]>;
  getSaleOrder(id: number): Promise<SaleOrderWithItems | undefined>;
  createSaleOrder(data: InsertSaleOrder, items: Omit<InsertSaleOrderItem, 'saleOrderId'>[]): Promise<SaleOrder>;
  updateSaleOrderStatus(id: number, status: string): Promise<SaleOrder | undefined>;
  deleteSaleOrder(id: number): Promise<void>;
  getNextSaleOrderNumber(): Promise<string>;
  convertSaleOrderToInvoice(id: number, paymentMode: string, accountId: number | null): Promise<Invoice>;

  // Purchase Order operations
  getPurchaseOrders(): Promise<PurchaseOrderWithItems[]>;
  getPurchaseOrder(id: number): Promise<PurchaseOrderWithItems | undefined>;
  createPurchaseOrder(data: InsertPurchaseOrder, items: Omit<InsertPurchaseOrderItem, 'purchaseOrderId'>[]): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: number, status: string): Promise<PurchaseOrder | undefined>;
  deletePurchaseOrder(id: number): Promise<void>;
  getNextPurchaseOrderNumber(): Promise<string>;

  // Public Catalogue operations
  getCatalogueProducts(filters?: { search?: string; makeId?: number; modelId?: number; categoryId?: number }): Promise<CatalogueProduct[]>;
  getCatalogueProduct(id: number): Promise<CatalogueProduct | undefined>;

  // Payment Provider operations
  getPaymentProviders(): Promise<PaymentProvider[]>;
  getPaymentProvider(id: number): Promise<PaymentProvider | undefined>;
  createPaymentProvider(data: InsertPaymentProvider): Promise<PaymentProvider>;
  updatePaymentProvider(id: number, data: Partial<InsertPaymentProvider>): Promise<PaymentProvider | undefined>;
  deletePaymentProvider(id: number): Promise<void>;
  getActivePaymentProvider(): Promise<PaymentProvider | undefined>;

  // Shipping Provider operations
  getShippingProviders(): Promise<ShippingProvider[]>;
  getShippingProvider(id: number): Promise<ShippingProvider | undefined>;
  createShippingProvider(data: InsertShippingProvider): Promise<ShippingProvider>;
  deleteShippingProvider(id: number): Promise<void>;
  updateShippingProvider(id: number, data: Partial<InsertShippingProvider>): Promise<ShippingProvider | undefined>;
  getActiveShippingProvider(): Promise<ShippingProvider | undefined>;

  // Online Order operations
  getOnlineOrders(): Promise<OnlineOrderWithItems[]>;
  getOnlineOrder(id: number): Promise<OnlineOrderWithItems | undefined>;
  createOnlineOrder(data: InsertOnlineOrder, items: Omit<InsertOnlineOrderItem, 'onlineOrderId'>[]): Promise<OnlineOrder>;
  updateOnlineOrderStatus(id: number, status: string): Promise<OnlineOrder | undefined>;
  updateOnlineOrderPaymentStatus(id: number, paymentStatus: string, transactionId?: string): Promise<OnlineOrder | undefined>;
  updateOnlineOrderShipping(id: number, trackingNumber: string, shippingLabel?: string): Promise<OnlineOrder | undefined>;
  getNextOnlineOrderNumber(): Promise<string>;

  // WhatsApp Config operations
  getWhatsappConfig(): Promise<WhatsappConfig | undefined>;
  updateWhatsappConfig(data: Partial<InsertWhatsappConfig>): Promise<WhatsappConfig>;

  // Role operations
  getRoles(): Promise<RoleWithPermissions[]>;
  getRole(id: number): Promise<RoleWithPermissions | undefined>;
  createRole(data: InsertRole, permissions: Omit<InsertRolePermission, 'roleId'>[]): Promise<Role>;
  updateRole(id: number, data: Partial<InsertRole>, permissions?: Omit<InsertRolePermission, 'roleId'>[]): Promise<Role | undefined>;
  deleteRole(id: number): Promise<void>;

  // User operations
  getUsers(): Promise<UserWithRole[]>;
  getUser(id: number): Promise<UserWithRole | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(data: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  updateUserLastLogin(id: number): Promise<void>;

  // Auth helpers
  getUserSession(userId: number): Promise<UserSession | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getMakes(): Promise<Make[]> {
    return db.select().from(makes).orderBy(makes.name);
  }

  async getMake(id: number): Promise<Make | undefined> {
    const [make] = await db.select().from(makes).where(eq(makes.id, id));
    return make;
  }

  async createMake(data: InsertMake): Promise<Make> {
    const [make] = await db.insert(makes).values(data).returning();
    return make;
  }

  async updateMake(id: number, data: Partial<InsertMake>): Promise<Make | undefined> {
    const [make] = await db.update(makes).set(data).where(eq(makes.id, id)).returning();
    return make;
  }

  async deleteMake(id: number): Promise<void> {
    await db.delete(makes).where(eq(makes.id, id));
  }

  async getModels(makeId?: number): Promise<Model[]> {
    if (makeId) {
      return db.select().from(models).where(eq(models.makeId, makeId)).orderBy(models.name);
    }
    return db.select().from(models).orderBy(models.name);
  }

  async getModelsWithMake(): Promise<ModelWithMake[]> {
    const result = await db.query.models.findMany({
      with: { make: true },
      orderBy: (models, { asc }) => [asc(models.name)],
    });
    return result;
  }

  async getModel(id: number): Promise<Model | undefined> {
    const [model] = await db.select().from(models).where(eq(models.id, id));
    return model;
  }

  async createModel(data: InsertModel): Promise<Model> {
    const [model] = await db.insert(models).values(data).returning();
    return model;
  }

  async updateModel(id: number, data: Partial<InsertModel>): Promise<Model | undefined> {
    const [model] = await db.update(models).set(data).where(eq(models.id, id)).returning();
    return model;
  }

  async deleteModel(id: number): Promise<void> {
    await db.delete(models).where(eq(models.id, id));
  }

  async getVariants(modelId?: number): Promise<Variant[]> {
    if (modelId) {
      return db.select().from(variants).where(eq(variants.modelId, modelId)).orderBy(variants.name);
    }
    return db.select().from(variants).orderBy(variants.name);
  }

  async getVariantsWithModel(): Promise<VariantWithModel[]> {
    const result = await db.query.variants.findMany({
      with: { model: { with: { make: true } } },
      orderBy: (variants, { asc }) => [asc(variants.name)],
    });
    return result;
  }

  async getVariant(id: number): Promise<Variant | undefined> {
    const [variant] = await db.select().from(variants).where(eq(variants.id, id));
    return variant;
  }

  async createVariant(data: InsertVariant): Promise<Variant> {
    const [variant] = await db.insert(variants).values(data).returning();
    return variant;
  }

  async updateVariant(id: number, data: Partial<InsertVariant>): Promise<Variant | undefined> {
    const [variant] = await db.update(variants).set(data).where(eq(variants.id, id)).returning();
    return variant;
  }

  async deleteVariant(id: number): Promise<void> {
    await db.delete(variants).where(eq(variants.id, id));
  }

  async getCategories(): Promise<Category[]> {
    return db.select().from(categories).orderBy(categories.name);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(data: InsertCategory): Promise<Category> {
    const [category] = await db.insert(categories).values(data).returning();
    return category;
  }

  async updateCategory(id: number, data: Partial<InsertCategory>): Promise<Category | undefined> {
    const [category] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return category;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  async getSubCategories(categoryId?: number): Promise<SubCategory[]> {
    if (categoryId) {
      return db.select().from(subCategories).where(eq(subCategories.categoryId, categoryId)).orderBy(subCategories.name);
    }
    return db.select().from(subCategories).orderBy(subCategories.name);
  }

  async getSubCategoriesWithCategory(): Promise<SubCategoryWithCategory[]> {
    const result = await db.query.subCategories.findMany({
      with: { category: true },
      orderBy: (subCategories, { asc }) => [asc(subCategories.name)],
    });
    return result;
  }

  async getSubCategory(id: number): Promise<SubCategory | undefined> {
    const [subCategory] = await db.select().from(subCategories).where(eq(subCategories.id, id));
    return subCategory;
  }

  async createSubCategory(data: InsertSubCategory): Promise<SubCategory> {
    const [subCategory] = await db.insert(subCategories).values(data).returning();
    return subCategory;
  }

  async updateSubCategory(id: number, data: Partial<InsertSubCategory>): Promise<SubCategory | undefined> {
    const [subCategory] = await db.update(subCategories).set(data).where(eq(subCategories.id, id)).returning();
    return subCategory;
  }

  async deleteSubCategory(id: number): Promise<void> {
    await db.delete(subCategories).where(eq(subCategories.id, id));
  }

  async getBrands(): Promise<Brand[]> {
    return db.select().from(brands).orderBy(brands.name);
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.id, id));
    return brand;
  }

  async createBrand(data: InsertBrand): Promise<Brand> {
    const [brand] = await db.insert(brands).values(data).returning();
    return brand;
  }

  async updateBrand(id: number, data: Partial<InsertBrand>): Promise<Brand | undefined> {
    const [brand] = await db.update(brands).set(data).where(eq(brands.id, id)).returning();
    return brand;
  }

  async deleteBrand(id: number): Promise<void> {
    await db.delete(brands).where(eq(brands.id, id));
  }

  async getProducts(filters?: { search?: string; makeId?: number; modelId?: number; variantId?: number; brandId?: number; categoryId?: number; subCategoryId?: number; stockStatus?: string }): Promise<ProductWithRelations[]> {
    let result = await db.query.products.findMany({
      with: {
        brand: true,
        category: true,
        subCategory: true,
        make: true,
        model: true,
        variant: true,
        skus: true,
      },
      orderBy: (products, { asc }) => [asc(products.name)],
    });

    if (filters) {
      if (filters.search) {
        const search = filters.search.toLowerCase();
        result = result.filter((p) => 
          p.name.toLowerCase().includes(search) ||
          p.skus?.some((s) => s.code.toLowerCase().includes(search))
        );
      }
      if (filters.makeId) {
        result = result.filter((p) => p.makeId === Number(filters.makeId));
      }
      if (filters.modelId) {
        result = result.filter((p) => p.modelId === Number(filters.modelId));
      }
      if (filters.variantId) {
        result = result.filter((p) => p.variantId === Number(filters.variantId));
      }
      if (filters.brandId) {
        result = result.filter((p) => p.brandId === Number(filters.brandId));
      }
      if (filters.categoryId) {
        result = result.filter((p) => p.categoryId === Number(filters.categoryId));
      }
      if (filters.subCategoryId) {
        result = result.filter((p) => p.subCategoryId === Number(filters.subCategoryId));
      }
      if (filters.stockStatus) {
        result = result.filter((p) => {
          if (filters.stockStatus === "out") return p.stockQuantity <= 0;
          if (filters.stockStatus === "low") return p.stockQuantity > 0 && p.stockQuantity <= p.reorderLevel;
          if (filters.stockStatus === "in") return p.stockQuantity > p.reorderLevel;
          return true;
        });
      }
    }

    return result;
  }

  async getProduct(id: number): Promise<ProductWithRelations | undefined> {
    const result = await db.query.products.findFirst({
      where: eq(products.id, id),
      with: {
        brand: true,
        category: true,
        subCategory: true,
        make: true,
        model: true,
        variant: true,
        skus: true,
      },
    });
    return result;
  }

  async getLowStockProducts(): Promise<ProductWithRelations[]> {
    const result = await db.query.products.findMany({
      where: lte(products.stockQuantity, products.reorderLevel),
      with: {
        brand: true,
        category: true,
        subCategory: true,
        make: true,
        model: true,
        variant: true,
        skus: true,
      },
      orderBy: (products, { asc }) => [asc(products.stockQuantity)],
      limit: 10,
    });
    return result;
  }

  async createProduct(data: InsertProduct & { skus: string[]; openingStock: number }): Promise<Product> {
    const { skus: skuCodes, openingStock, ...productData } = data;
    
    const [product] = await db.insert(products).values({
      ...productData,
      stockQuantity: openingStock,
    }).returning();

    for (const code of skuCodes) {
      await db.insert(skus).values({
        code,
        productId: product.id,
      });
    }

    return product;
  }

  async updateProduct(id: number, data: Partial<InsertProduct> & { skus?: string[] }): Promise<Product | undefined> {
    const { skus: skuCodes, ...productData } = data;

    const [product] = await db.update(products)
      .set(productData)
      .where(eq(products.id, id))
      .returning();

    if (skuCodes) {
      await db.delete(skus).where(eq(skus.productId, id));
      for (const code of skuCodes) {
        await db.insert(skus).values({
          code,
          productId: id,
        });
      }
    }

    return product;
  }

  async updateProductStock(id: number, quantity: number, reason: string): Promise<void> {
    const product = await this.getProduct(id);
    if (!product) return;

    await db.insert(stockAdjustments).values({
      productId: id,
      previousQuantity: product.stockQuantity,
      newQuantity: quantity,
      reason,
    });

    await db.update(products)
      .set({ stockQuantity: quantity })
      .where(eq(products.id, id));
  }

  async getParties(search?: string, partyType?: string): Promise<Party[]> {
    let result = await db.select().from(parties).orderBy(parties.name);
    if (partyType) {
      result = result.filter((p) => p.partyType === partyType);
    }
    if (search) {
      const s = search.toLowerCase();
      result = result.filter((p) => 
        p.name.toLowerCase().includes(s) ||
        p.gstin?.toLowerCase().includes(s) ||
        p.phone?.toLowerCase().includes(s)
      );
    }
    return result;
  }

  async getParty(id: number): Promise<Party | undefined> {
    const [party] = await db.select().from(parties).where(eq(parties.id, id));
    return party;
  }

  async createParty(data: InsertParty): Promise<Party> {
    const [party] = await db.insert(parties).values({
      ...data,
      currentBalance: data.openingBalance || "0",
    }).returning();
    return party;
  }

  async updateParty(id: number, data: Partial<InsertParty>): Promise<Party | undefined> {
    const [party] = await db.update(parties).set(data).where(eq(parties.id, id)).returning();
    return party;
  }

  async updatePartyBalance(id: number, amount: number): Promise<void> {
    await db.update(parties)
      .set({ currentBalance: sql`${parties.currentBalance}::numeric + ${amount}` })
      .where(eq(parties.id, id));
  }

  async getAccounts(): Promise<Account[]> {
    return db.select().from(accounts).orderBy(accounts.name);
  }

  async getAccount(id: number): Promise<Account | undefined> {
    const [account] = await db.select().from(accounts).where(eq(accounts.id, id));
    return account;
  }

  async createAccount(data: InsertAccount): Promise<Account> {
    if (data.isDefault) {
      await db.update(accounts)
        .set({ isDefault: false })
        .where(eq(accounts.type, data.type));
    }
    const [account] = await db.insert(accounts).values(data).returning();
    return account;
  }

  async updateAccount(id: number, data: Partial<InsertAccount>): Promise<Account | undefined> {
    if (data.isDefault) {
      const existing = await this.getAccount(id);
      if (existing) {
        await db.update(accounts)
          .set({ isDefault: false })
          .where(eq(accounts.type, existing.type));
      }
    }
    const [account] = await db.update(accounts).set(data).where(eq(accounts.id, id)).returning();
    return account;
  }

  async updateAccountBalance(id: number, amount: number): Promise<void> {
    await db.update(accounts)
      .set({ balance: sql`${accounts.balance}::numeric + ${amount}` })
      .where(eq(accounts.id, id));
  }

  async getInvoices(filters?: { partyId?: number; status?: string; transactionType?: string }): Promise<InvoiceWithRelations[]> {
    let result = await db.query.invoices.findMany({
      with: {
        party: true,
        items: true,
      },
      orderBy: (invoices, { desc }) => [desc(invoices.createdAt)],
    });

    if (filters) {
      if (filters.partyId) {
        result = result.filter((i) => i.partyId === Number(filters.partyId));
      }
      if (filters.status) {
        result = result.filter((i) => i.status === filters.status);
      }
      if (filters.transactionType) {
        result = result.filter((i) => i.transactionType === filters.transactionType);
      }
    }

    return result;
  }

  async getRecentInvoices(limit = 10): Promise<Invoice[]> {
    return db.select().from(invoices)
      .orderBy(sql`${invoices.createdAt} DESC`)
      .limit(limit);
  }

  async getInvoice(id: number): Promise<InvoiceWithRelations | undefined> {
    const result = await db.query.invoices.findFirst({
      where: eq(invoices.id, id),
      with: {
        party: true,
        items: true,
      },
    });
    return result;
  }

  async createInvoice(data: InsertInvoice, items: Omit<InsertInvoiceItem, 'invoiceId'>[]): Promise<Invoice> {
    const [invoice] = await db.insert(invoices).values(data).returning();
    const isPurchase = data.transactionType === 'purchase';

    for (const item of items) {
      await db.insert(invoiceItems).values({
        ...item,
        invoiceId: invoice.id,
      });

      const product = await this.getProduct(item.productId);
      if (product) {
        if (isPurchase) {
          await this.updateProductStock(
            item.productId,
            product.stockQuantity + item.quantity,
            `Purchased via Invoice ${invoice.invoiceNumber}`
          );
        } else {
          await this.updateProductStock(
            item.productId,
            product.stockQuantity - item.quantity,
            `Sold via Invoice ${invoice.invoiceNumber}`
          );
        }
      }
    }

    if (isPurchase) {
      if (data.accountId && parseFloat(data.receivedAmount) > 0) {
        await this.updateAccountBalance(data.accountId, -parseFloat(data.receivedAmount));
      }
      if (data.partyId && parseFloat(data.balanceAmount) > 0) {
        await this.updatePartyBalance(data.partyId, -parseFloat(data.balanceAmount));
      }
    } else {
      if (data.accountId && parseFloat(data.receivedAmount) > 0) {
        await this.updateAccountBalance(data.accountId, parseFloat(data.receivedAmount));
      }
      if (data.partyId && parseFloat(data.balanceAmount) > 0) {
        await this.updatePartyBalance(data.partyId, parseFloat(data.balanceAmount));
      }
    }

    return invoice;
  }

  async updateInvoiceStatus(id: number, status: string, receivedAmount: string, balanceAmount: string): Promise<void> {
    await db.update(invoices)
      .set({ status, receivedAmount, balanceAmount })
      .where(eq(invoices.id, id));
  }

  async getNextInvoiceNumber(financialYear: string, transactionType: string = 'sale'): Promise<string> {
    const prefix = transactionType === 'purchase' ? 'PUR' : 'INV';
    const [result] = await db.select({ count: sql<number>`COUNT(*)` })
      .from(invoices)
      .where(and(
        eq(invoices.financialYear, financialYear),
        eq(invoices.transactionType, transactionType)
      ));
    
    const count = (result?.count || 0) + 1;
    return `${prefix}/${financialYear}/${count.toString().padStart(5, "0")}`;
  }

  async createPayment(data: InsertPayment): Promise<Payment> {
    const [payment] = await db.insert(payments).values(data).returning();

    if (data.accountId) {
      await this.updateAccountBalance(data.accountId, parseFloat(data.amount));
    }

    await this.updatePartyBalance(data.partyId, -parseFloat(data.amount));

    if (data.invoiceId) {
      const invoice = await this.getInvoice(data.invoiceId);
      if (invoice) {
        const newReceived = parseFloat(invoice.receivedAmount) + parseFloat(data.amount);
        const newBalance = parseFloat(invoice.totalAmount) - newReceived;
        const status = newBalance <= 0 ? "paid" : "partial";
        await this.updateInvoiceStatus(
          data.invoiceId,
          status,
          newReceived.toString(),
          Math.max(0, newBalance).toString()
        );
      }
    }

    return payment;
  }

  async getPayments(partyId?: number, accountId?: number): Promise<Payment[]> {
    let conditions = [];
    if (partyId) {
      conditions.push(eq(payments.partyId, partyId));
    }
    if (accountId) {
      conditions.push(eq(payments.accountId, accountId));
    }
    
    if (conditions.length > 0) {
      return db.select().from(payments).where(and(...conditions)).orderBy(desc(payments.paymentDate));
    }
    return db.select().from(payments).orderBy(desc(payments.paymentDate));
  }

  async createStandalonePayment(data: { partyId: number; amount: string; paymentMode: string; accountId: number; transactionType: string; notes?: string; paymentDate: string; invoiceId?: number | null }): Promise<Payment> {
    const [payment] = await db.insert(payments).values({
      partyId: data.partyId,
      amount: data.amount,
      paymentMode: data.paymentMode,
      accountId: data.accountId,
      transactionType: data.transactionType,
      notes: data.notes || null,
      paymentDate: data.paymentDate,
      invoiceId: data.invoiceId || null,
    }).returning();

    const isReceipt = data.transactionType === "receipt";
    const paymentAmount = parseFloat(data.amount);
    
    if (isReceipt) {
      await this.updateAccountBalance(data.accountId, paymentAmount);
      await this.updatePartyBalance(data.partyId, -paymentAmount);
    } else {
      await this.updateAccountBalance(data.accountId, -paymentAmount);
      await this.updatePartyBalance(data.partyId, paymentAmount);
    }

    // If linked to an invoice, update the invoice balance
    if (data.invoiceId) {
      const [invoice] = await db.select().from(invoices).where(eq(invoices.id, data.invoiceId));
      if (invoice) {
        const currentReceived = parseFloat(invoice.receivedAmount);
        const currentBalance = parseFloat(invoice.balanceAmount);
        const newReceived = currentReceived + paymentAmount;
        const newBalance = Math.max(0, currentBalance - paymentAmount);
        
        let newStatus = invoice.status;
        if (newBalance <= 0) {
          newStatus = "paid";
        } else if (newReceived > 0) {
          newStatus = "partial";
        }

        await db.update(invoices).set({
          receivedAmount: newReceived.toFixed(2),
          balanceAmount: newBalance.toFixed(2),
          status: newStatus,
        }).where(eq(invoices.id, data.invoiceId));
      }
    }

    return payment;
  }

  async deletePayment(id: number): Promise<void> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    if (!payment) return;

    const isReceipt = payment.transactionType === "receipt";
    
    // Reverse the balance changes
    if (isReceipt) {
      if (payment.accountId) {
        await this.updateAccountBalance(payment.accountId, -parseFloat(payment.amount));
      }
      await this.updatePartyBalance(payment.partyId, parseFloat(payment.amount));
    } else {
      if (payment.accountId) {
        await this.updateAccountBalance(payment.accountId, parseFloat(payment.amount));
      }
      await this.updatePartyBalance(payment.partyId, -parseFloat(payment.amount));
    }

    // Reverse invoice status if linked
    if (payment.invoiceId) {
      const invoice = await this.getInvoice(payment.invoiceId);
      if (invoice) {
        const newReceived = parseFloat(invoice.receivedAmount) - parseFloat(payment.amount);
        const newBalance = parseFloat(invoice.totalAmount) - newReceived;
        const status = newBalance <= 0 ? "paid" : newReceived > 0 ? "partial" : "pending";
        await this.updateInvoiceStatus(
          payment.invoiceId,
          status,
          Math.max(0, newReceived).toString(),
          newBalance.toString()
        );
      }
    }

    await db.delete(payments).where(eq(payments.id, id));
  }

  async deleteInvoice(id: number): Promise<void> {
    const invoice = await this.getInvoice(id);
    if (!invoice) return;

    const isPurchase = invoice.transactionType === "purchase";

    for (const item of invoice.items || []) {
      const product = await this.getProduct(item.productId);
      if (product) {
        if (isPurchase) {
          await this.updateProductStock(
            item.productId,
            product.stockQuantity - item.quantity,
            `Reversed: Invoice ${invoice.invoiceNumber} deleted`
          );
        } else {
          await this.updateProductStock(
            item.productId,
            product.stockQuantity + item.quantity,
            `Reversed: Invoice ${invoice.invoiceNumber} deleted`
          );
        }
      }
    }

    if (isPurchase) {
      if (invoice.accountId && parseFloat(invoice.receivedAmount) > 0) {
        await this.updateAccountBalance(invoice.accountId, parseFloat(invoice.receivedAmount));
      }
      if (invoice.partyId && parseFloat(invoice.balanceAmount) > 0) {
        await this.updatePartyBalance(invoice.partyId, parseFloat(invoice.balanceAmount));
      }
    } else {
      if (invoice.accountId && parseFloat(invoice.receivedAmount) > 0) {
        await this.updateAccountBalance(invoice.accountId, -parseFloat(invoice.receivedAmount));
      }
      if (invoice.partyId && parseFloat(invoice.balanceAmount) > 0) {
        await this.updatePartyBalance(invoice.partyId, -parseFloat(invoice.balanceAmount));
      }
    }

    await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    await db.delete(invoices).where(eq(invoices.id, id));
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice | undefined> {
    const [invoice] = await db.update(invoices).set(data).where(eq(invoices.id, id)).returning();
    return invoice;
  }

  async getDashboardStats(): Promise<{
    salesToday: string;
    totalOutstanding: string;
    lowStockCount: number;
    totalInventoryValue: string;
  }> {
    const today = new Date().toISOString().split("T")[0];
    
    const [salesTodayResult] = await db.select({
      total: sql<string>`COALESCE(SUM(${invoices.totalAmount}::numeric), 0)`,
    }).from(invoices).where(eq(invoices.invoiceDate, today));

    const [outstandingResult] = await db.select({
      total: sql<string>`COALESCE(SUM(${parties.currentBalance}::numeric), 0)`,
    }).from(parties).where(sql`${parties.currentBalance}::numeric > 0`);

    const [lowStockResult] = await db.select({
      count: sql<number>`COUNT(*)`,
    }).from(products).where(lte(products.stockQuantity, products.reorderLevel));

    const [inventoryResult] = await db.select({
      total: sql<string>`COALESCE(SUM(${products.stockQuantity} * ${products.purchasePrice}::numeric), 0)`,
    }).from(products);

    return {
      salesToday: salesTodayResult?.total || "0",
      totalOutstanding: outstandingResult?.total || "0",
      lowStockCount: lowStockResult?.count || 0,
      totalInventoryValue: inventoryResult?.total || "0",
    };
  }

  // ============= CART OPERATIONS =============
  async getCartItems(): Promise<CartItemWithProduct[]> {
    const items = await db.select().from(cartItems).orderBy(desc(cartItems.createdAt));
    const result: CartItemWithProduct[] = [];
    
    for (const item of items) {
      const product = await this.getProduct(item.productId);
      if (product) {
        result.push({
          ...item,
          product,
        });
      }
    }
    
    return result;
  }

  async addToCart(productId: number, quantity: number, skuCode?: string): Promise<CartItemDB> {
    // Check if item already exists in cart
    const [existing] = await db.select().from(cartItems)
      .where(and(
        eq(cartItems.productId, productId),
        skuCode ? eq(cartItems.skuCode, skuCode) : sql`${cartItems.skuCode} IS NULL`
      ));
    
    if (existing) {
      // Update quantity
      const [updated] = await db.update(cartItems)
        .set({ quantity: existing.quantity + quantity })
        .where(eq(cartItems.id, existing.id))
        .returning();
      return updated;
    }
    
    // Create new cart item
    const [item] = await db.insert(cartItems)
      .values({ productId, quantity, skuCode })
      .returning();
    return item;
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItemDB | undefined> {
    const [item] = await db.update(cartItems)
      .set({ quantity })
      .where(eq(cartItems.id, id))
      .returning();
    return item;
  }

  async removeFromCart(id: number): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(): Promise<void> {
    await db.delete(cartItems);
  }

  // ============= SALE ORDER OPERATIONS =============
  async getSaleOrders(): Promise<SaleOrderWithItems[]> {
    const orders = await db.select().from(saleOrders).orderBy(desc(saleOrders.createdAt));
    const result: SaleOrderWithItems[] = [];
    
    for (const order of orders) {
      const items = await db.select().from(saleOrderItems)
        .where(eq(saleOrderItems.saleOrderId, order.id));
      const party = order.partyId 
        ? await this.getParty(order.partyId)
        : null;
      
      result.push({
        ...order,
        party,
        items,
      });
    }
    
    return result;
  }

  async getSaleOrder(id: number): Promise<SaleOrderWithItems | undefined> {
    const [order] = await db.select().from(saleOrders).where(eq(saleOrders.id, id));
    if (!order) return undefined;
    
    const items = await db.select().from(saleOrderItems)
      .where(eq(saleOrderItems.saleOrderId, id));
    const party = order.partyId 
      ? await this.getParty(order.partyId)
      : null;
    
    return {
      ...order,
      party,
      items,
    };
  }

  async createSaleOrder(data: InsertSaleOrder, items: Omit<InsertSaleOrderItem, 'saleOrderId'>[]): Promise<SaleOrder> {
    const [order] = await db.insert(saleOrders).values(data).returning();
    
    for (const item of items) {
      await db.insert(saleOrderItems).values({
        ...item,
        saleOrderId: order.id,
      });
    }
    
    return order;
  }

  async updateSaleOrderStatus(id: number, status: string): Promise<SaleOrder | undefined> {
    const [order] = await db.update(saleOrders)
      .set({ status })
      .where(eq(saleOrders.id, id))
      .returning();
    return order;
  }

  async deleteSaleOrder(id: number): Promise<void> {
    await db.delete(saleOrderItems).where(eq(saleOrderItems.saleOrderId, id));
    await db.delete(saleOrders).where(eq(saleOrders.id, id));
  }

  async getNextSaleOrderNumber(): Promise<string> {
    const [result] = await db.select({
      count: sql<number>`COUNT(*)`,
    }).from(saleOrders);
    
    const count = (result?.count || 0) + 1;
    return `SO-${String(count).padStart(5, '0')}`;
  }

  async convertSaleOrderToInvoice(id: number, paymentMode: string, accountId: number | null): Promise<Invoice> {
    const saleOrder = await this.getSaleOrder(id);
    if (!saleOrder) {
      throw new Error("Sale order not found");
    }
    if (saleOrder.status === "invoiced") {
      throw new Error("Sale order has already been converted to invoice");
    }
    if (saleOrder.status === "cancelled") {
      throw new Error("Cannot convert cancelled sale order");
    }

    const today = new Date().toISOString().split("T")[0];
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    const financialYear = month >= 4 ? `${year}-${(year + 1).toString().slice(-2)}` : `${year - 1}-${year.toString().slice(-2)}`;
    
    const invoiceNumber = await this.getNextInvoiceNumber(financialYear, "sale");
    const isCashSale = !saleOrder.partyId;
    
    const invoiceData: InsertInvoice = {
      transactionType: "sale",
      invoiceNumber,
      invoiceDate: today,
      partyId: saleOrder.partyId,
      partyName: saleOrder.partyName,
      isCashSale,
      subtotal: saleOrder.subtotal,
      cgstAmount: saleOrder.cgstAmount,
      sgstAmount: saleOrder.sgstAmount,
      totalAmount: saleOrder.totalAmount,
      discountMode: "cash",
      discountValue: "0.00",
      discountAmount: "0.00",
      roundOffAmount: "0.00",
      grandTotal: saleOrder.totalAmount,
      receivedAmount: saleOrder.totalAmount,
      balanceAmount: "0.00",
      paymentMode,
      accountId,
      status: "paid",
      financialYear,
    };

    const invoiceItems = saleOrder.items.map(item => ({
      productId: item.productId,
      skuCode: item.skuCode,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      gstPercent: item.gstPercent,
      taxableAmount: item.taxableAmount,
      cgstAmount: item.cgstAmount,
      sgstAmount: item.sgstAmount,
      totalAmount: item.totalAmount,
    }));

    const invoice = await this.createInvoice(invoiceData, invoiceItems);
    
    await this.updateSaleOrderStatus(id, "invoiced");
    
    return invoice;
  }

  // ============= PURCHASE ORDER OPERATIONS =============
  async getPurchaseOrders(): Promise<PurchaseOrderWithItems[]> {
    const orders = await db.select().from(purchaseOrders).orderBy(desc(purchaseOrders.createdAt));
    const result: PurchaseOrderWithItems[] = [];
    
    for (const order of orders) {
      const items = await db.select().from(purchaseOrderItems)
        .where(eq(purchaseOrderItems.purchaseOrderId, order.id));
      const party = await this.getParty(order.partyId);
      
      result.push({
        ...order,
        party,
        items,
      });
    }
    
    return result;
  }

  async getPurchaseOrder(id: number): Promise<PurchaseOrderWithItems | undefined> {
    const [order] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id));
    if (!order) return undefined;
    
    const items = await db.select().from(purchaseOrderItems)
      .where(eq(purchaseOrderItems.purchaseOrderId, id));
    const party = await this.getParty(order.partyId);
    
    return {
      ...order,
      party,
      items,
    };
  }

  async createPurchaseOrder(data: InsertPurchaseOrder, items: Omit<InsertPurchaseOrderItem, 'purchaseOrderId'>[]): Promise<PurchaseOrder> {
    const [order] = await db.insert(purchaseOrders).values(data).returning();
    
    for (const item of items) {
      await db.insert(purchaseOrderItems).values({
        ...item,
        purchaseOrderId: order.id,
      });
    }
    
    return order;
  }

  async updatePurchaseOrderStatus(id: number, status: string): Promise<PurchaseOrder | undefined> {
    const [order] = await db.update(purchaseOrders)
      .set({ status })
      .where(eq(purchaseOrders.id, id))
      .returning();
    return order;
  }

  async deletePurchaseOrder(id: number): Promise<void> {
    await db.delete(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, id));
    await db.delete(purchaseOrders).where(eq(purchaseOrders.id, id));
  }

  async getNextPurchaseOrderNumber(): Promise<string> {
    const [result] = await db.select({
      count: sql<number>`COUNT(*)`,
    }).from(purchaseOrders);
    
    const count = (result?.count || 0) + 1;
    return `PO-${String(count).padStart(5, '0')}`;
  }

  // ============= PUBLIC CATALOGUE =============
  async getCatalogueProducts(filters?: { search?: string; makeId?: number; modelId?: number; categoryId?: number }): Promise<CatalogueProduct[]> {
    const allProducts = await db.query.products.findMany({
      where: filters?.search ? ilike(products.name, `%${filters.search}%`) : undefined,
      with: { brand: true, category: true, subCategory: true, make: true, model: true, variant: true, skus: true },
    });

    return allProducts
      .filter(p => p.isActive && p.stockQuantity > 0)
      .filter(p => !filters?.makeId || p.makeId === filters.makeId)
      .filter(p => !filters?.modelId || p.modelId === filters.modelId)
      .filter(p => !filters?.categoryId || p.categoryId === filters.categoryId)
      .map(p => ({
        id: p.id,
        name: p.name,
        brandName: p.brand?.name || '',
        categoryName: p.category?.name || '',
        subCategoryName: p.subCategory?.name || '',
        makeName: p.make?.name || '',
        modelName: p.model?.name || '',
        variantName: p.variant?.name || '',
        hsCode: p.hsCode,
        gstPercent: p.gstPercent,
        salePrice: p.salePrice,
        stockQuantity: p.stockQuantity,
        inStock: p.stockQuantity > 0,
        imageUrls: p.imageUrls,
        skus: p.skus?.map(s => s.code) || [],
      }));
  }

  async getCatalogueProduct(id: number): Promise<CatalogueProduct | undefined> {
    const p = await db.query.products.findFirst({
      where: eq(products.id, id),
      with: { brand: true, category: true, subCategory: true, make: true, model: true, variant: true, skus: true },
    });
    if (!p || !p.isActive) return undefined;
    
    return {
      id: p.id,
      name: p.name,
      brandName: p.brand?.name || '',
      categoryName: p.category?.name || '',
      subCategoryName: p.subCategory?.name || '',
      makeName: p.make?.name || '',
      modelName: p.model?.name || '',
      variantName: p.variant?.name || '',
      hsCode: p.hsCode,
      gstPercent: p.gstPercent,
      salePrice: p.salePrice,
      stockQuantity: p.stockQuantity,
      inStock: p.stockQuantity > 0,
      imageUrls: p.imageUrls,
      skus: p.skus?.map(s => s.code) || [],
    };
  }

  // ============= PAYMENT PROVIDERS =============
  async getPaymentProviders(): Promise<PaymentProvider[]> {
    return db.select().from(paymentProviders).orderBy(paymentProviders.displayName);
  }

  async getPaymentProvider(id: number): Promise<PaymentProvider | undefined> {
    const [provider] = await db.select().from(paymentProviders).where(eq(paymentProviders.id, id));
    return provider;
  }

  async createPaymentProvider(data: InsertPaymentProvider): Promise<PaymentProvider> {
    const [provider] = await db.insert(paymentProviders).values(data).returning();
    return provider;
  }

  async updatePaymentProvider(id: number, data: Partial<InsertPaymentProvider>): Promise<PaymentProvider | undefined> {
    const [provider] = await db.update(paymentProviders).set(data).where(eq(paymentProviders.id, id)).returning();
    return provider;
  }

  async deletePaymentProvider(id: number): Promise<void> {
    await db.delete(paymentProviders).where(eq(paymentProviders.id, id));
  }

  async getActivePaymentProvider(): Promise<PaymentProvider | undefined> {
    const [provider] = await db.select().from(paymentProviders).where(and(eq(paymentProviders.isActive, true), eq(paymentProviders.isConfigured, true)));
    return provider;
  }

  // ============= SHIPPING PROVIDERS =============
  async getShippingProviders(): Promise<ShippingProvider[]> {
    return db.select().from(shippingProviders).orderBy(shippingProviders.displayName);
  }

  async getShippingProvider(id: number): Promise<ShippingProvider | undefined> {
    const [provider] = await db.select().from(shippingProviders).where(eq(shippingProviders.id, id));
    return provider;
  }

  async createShippingProvider(data: InsertShippingProvider): Promise<ShippingProvider> {
    const [provider] = await db.insert(shippingProviders).values(data).returning();
    return provider;
  }

  async updateShippingProvider(id: number, data: Partial<InsertShippingProvider>): Promise<ShippingProvider | undefined> {
    const [provider] = await db.update(shippingProviders).set(data).where(eq(shippingProviders.id, id)).returning();
    return provider;
  }

  async deleteShippingProvider(id: number): Promise<void> {
    await db.delete(shippingProviders).where(eq(shippingProviders.id, id));
  }

  async getActiveShippingProvider(): Promise<ShippingProvider | undefined> {
    const [provider] = await db.select().from(shippingProviders).where(and(eq(shippingProviders.isActive, true), eq(shippingProviders.isConfigured, true)));
    return provider;
  }

  // ============= ONLINE ORDERS =============
  async getOnlineOrders(): Promise<OnlineOrderWithItems[]> {
    const orders = await db.select().from(onlineOrders).orderBy(desc(onlineOrders.createdAt));
    const result: OnlineOrderWithItems[] = [];
    
    for (const order of orders) {
      const items = await db.select().from(onlineOrderItems).where(eq(onlineOrderItems.onlineOrderId, order.id));
      const paymentProvider = order.paymentProviderId ? await this.getPaymentProvider(order.paymentProviderId) : null;
      const shippingProvider = order.shippingProviderId ? await this.getShippingProvider(order.shippingProviderId) : null;
      
      result.push({
        ...order,
        items,
        paymentProvider,
        shippingProvider,
      });
    }
    
    return result;
  }

  async getOnlineOrder(id: number): Promise<OnlineOrderWithItems | undefined> {
    const [order] = await db.select().from(onlineOrders).where(eq(onlineOrders.id, id));
    if (!order) return undefined;
    
    const items = await db.select().from(onlineOrderItems).where(eq(onlineOrderItems.onlineOrderId, id));
    const paymentProvider = order.paymentProviderId ? await this.getPaymentProvider(order.paymentProviderId) : null;
    const shippingProvider = order.shippingProviderId ? await this.getShippingProvider(order.shippingProviderId) : null;
    
    return {
      ...order,
      items,
      paymentProvider,
      shippingProvider,
    };
  }

  async createOnlineOrder(data: InsertOnlineOrder, items: Omit<InsertOnlineOrderItem, 'onlineOrderId'>[]): Promise<OnlineOrder> {
    const [order] = await db.insert(onlineOrders).values(data).returning();
    
    for (const item of items) {
      await db.insert(onlineOrderItems).values({
        ...item,
        onlineOrderId: order.id,
      });
    }
    
    return order;
  }

  async updateOnlineOrderStatus(id: number, status: string): Promise<OnlineOrder | undefined> {
    const [order] = await db.update(onlineOrders)
      .set({ status, updatedAt: new Date() })
      .where(eq(onlineOrders.id, id))
      .returning();
    return order;
  }

  async updateOnlineOrderPaymentStatus(id: number, paymentStatus: string, transactionId?: string): Promise<OnlineOrder | undefined> {
    const [order] = await db.update(onlineOrders)
      .set({ paymentStatus, paymentTransactionId: transactionId || null, updatedAt: new Date() })
      .where(eq(onlineOrders.id, id))
      .returning();
    return order;
  }

  async updateOnlineOrderShipping(id: number, trackingNumber: string, shippingLabel?: string): Promise<OnlineOrder | undefined> {
    const [order] = await db.update(onlineOrders)
      .set({ trackingNumber, shippingLabel: shippingLabel || null, status: 'shipped', updatedAt: new Date() })
      .where(eq(onlineOrders.id, id))
      .returning();
    return order;
  }

  async getNextOnlineOrderNumber(): Promise<string> {
    const [result] = await db.select({
      count: sql<number>`COUNT(*)`,
    }).from(onlineOrders);
    
    const count = (result?.count || 0) + 1;
    return `WEB-${String(count).padStart(5, '0')}`;
  }

  // ============= WHATSAPP CONFIG =============
  async getWhatsappConfig(): Promise<WhatsappConfig | undefined> {
    const [config] = await db.select().from(whatsappConfig).limit(1);
    return config;
  }

  async updateWhatsappConfig(data: Partial<InsertWhatsappConfig>): Promise<WhatsappConfig> {
    const existing = await this.getWhatsappConfig();
    if (existing) {
      const [config] = await db.update(whatsappConfig).set(data).where(eq(whatsappConfig.id, existing.id)).returning();
      return config;
    } else {
      const [config] = await db.insert(whatsappConfig).values(data as InsertWhatsappConfig).returning();
      return config;
    }
  }

  // ============= ROLES =============
  async getRoles(): Promise<RoleWithPermissions[]> {
    const allRoles = await db.select().from(roles).orderBy(roles.name);
    const result: RoleWithPermissions[] = [];
    
    for (const role of allRoles) {
      const perms = await db.select().from(rolePermissions).where(eq(rolePermissions.roleId, role.id));
      result.push({ ...role, permissions: perms });
    }
    
    return result;
  }

  async getRole(id: number): Promise<RoleWithPermissions | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.id, id));
    if (!role) return undefined;
    
    const perms = await db.select().from(rolePermissions).where(eq(rolePermissions.roleId, id));
    return { ...role, permissions: perms };
  }

  async createRole(data: InsertRole, permissions: Omit<InsertRolePermission, 'roleId'>[]): Promise<Role> {
    const [role] = await db.insert(roles).values(data).returning();
    
    for (const perm of permissions) {
      await db.insert(rolePermissions).values({ ...perm, roleId: role.id });
    }
    
    return role;
  }

  async updateRole(id: number, data: Partial<InsertRole>, permissions?: Omit<InsertRolePermission, 'roleId'>[]): Promise<Role | undefined> {
    const [role] = await db.update(roles).set(data).where(eq(roles.id, id)).returning();
    if (!role) return undefined;
    
    if (permissions) {
      await db.delete(rolePermissions).where(eq(rolePermissions.roleId, id));
      for (const perm of permissions) {
        await db.insert(rolePermissions).values({ ...perm, roleId: id });
      }
    }
    
    return role;
  }

  async deleteRole(id: number): Promise<void> {
    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, id));
    await db.delete(roles).where(eq(roles.id, id));
  }

  // ============= USERS =============
  async getUsers(): Promise<UserWithRole[]> {
    const allUsers = await db.select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
      roleId: users.roleId,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    }).from(users).orderBy(users.fullName);
    
    const result: UserWithRole[] = [];
    for (const user of allUsers) {
      const role = await this.getRole(user.roleId);
      result.push({ ...user, role });
    }
    
    return result;
  }

  async getUser(id: number): Promise<UserWithRole | undefined> {
    const [user] = await db.select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
      roleId: users.roleId,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    }).from(users).where(eq(users.id, id));
    if (!user) return undefined;
    
    const role = await this.getRole(user.roleId);
    return { ...user, role };
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(data: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async updateUserLastLogin(id: number): Promise<void> {
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, id));
  }

  async getUserSession(userId: number): Promise<UserSession | undefined> {
    const user = await this.getUser(userId);
    if (!user || !user.role) return undefined;
    
    const permissions: Record<PermissionModule, { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean }> = {} as any;
    
    for (const mod of PERMISSION_MODULES) {
      const perm = user.role.permissions?.find(p => p.module === mod);
      permissions[mod] = {
        canView: perm?.canView || false,
        canCreate: perm?.canCreate || false,
        canEdit: perm?.canEdit || false,
        canDelete: perm?.canDelete || false,
      };
    }
    
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      roleId: user.roleId,
      roleName: user.role.name,
      permissions,
    };
  }
}

export const storage = new DatabaseStorage();

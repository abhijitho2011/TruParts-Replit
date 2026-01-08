import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import * as XLSX from "xlsx";
import bcrypt from "bcrypt";
import {
  insertMakeSchema,
  insertModelSchema,
  insertVariantSchema,
  insertCategorySchema,
  insertSubCategorySchema,
  insertBrandSchema,
  insertProductSchema,
  insertPartySchema,
  insertAccountSchema,
  insertInvoiceSchema,
  insertInvoiceItemSchema,
  insertPaymentSchema,
  insertRoleSchema,
  insertUserSchema,
  PERMISSION_MODULES,
  type PermissionModule,
  type UserSession,
} from "@shared/schema";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";

// Auth middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  next();
}

// Permission check middleware factory
function requirePermission(module: PermissionModule, action: 'canView' | 'canCreate' | 'canEdit' | 'canDelete') {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const perm = req.session.user.permissions[module];
    if (!perm || !perm[action]) {
      return res.status(403).json({ error: "Permission denied" });
    }
    next();
  };
}

function getCurrentFinancialYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  if (month >= 3) {
    return `${year}-${(year + 1).toString().slice(-2)}`;
  } else {
    return `${year - 1}-${year.toString().slice(-2)}`;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  registerObjectStorageRoutes(app);

  app.get("/api/makes", requirePermission('settings_makes', 'canView'), async (_req, res) => {
    try {
      const makes = await storage.getMakes();
      res.json(makes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch makes" });
    }
  });

  app.post("/api/makes", requirePermission('settings_makes', 'canCreate'), async (req, res) => {
    try {
      const data = insertMakeSchema.parse(req.body);
      const make = await storage.createMake(data);
      res.status(201).json(make);
    } catch (error) {
      console.error("Error creating make:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create make", details: String(error) });
      }
    }
  });

  app.patch("/api/makes/:id", requirePermission('settings_makes', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertMakeSchema.partial().parse(req.body);
      const make = await storage.updateMake(id, data);
      if (!make) {
        return res.status(404).json({ error: "Make not found" });
      }
      res.json(make);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update make" });
      }
    }
  });

  app.delete("/api/makes/:id", requirePermission('settings_makes', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMake(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete make. It may be in use by products." });
    }
  });

  app.get("/api/models", requirePermission('settings_models', 'canView'), async (req, res) => {
    try {
      const makeId = req.query.makeId ? parseInt(req.query.makeId as string) : undefined;
      const models = await storage.getModels(makeId);
      res.json(models);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch models" });
    }
  });

  app.get("/api/models/all", requirePermission('settings_models', 'canView'), async (_req, res) => {
    try {
      const models = await storage.getModelsWithMake();
      res.json(models);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch models" });
    }
  });

  app.post("/api/models", requirePermission('settings_models', 'canCreate'), async (req, res) => {
    try {
      const data = insertModelSchema.parse(req.body);
      const model = await storage.createModel(data);
      res.status(201).json(model);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create model" });
      }
    }
  });

  app.patch("/api/models/:id", requirePermission('settings_models', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertModelSchema.partial().parse(req.body);
      const model = await storage.updateModel(id, data);
      if (!model) {
        return res.status(404).json({ error: "Model not found" });
      }
      res.json(model);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update model" });
      }
    }
  });

  app.delete("/api/models/:id", requirePermission('settings_models', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteModel(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete model. It may be in use by products." });
    }
  });

  app.get("/api/variants", requirePermission('settings_variants', 'canView'), async (req, res) => {
    try {
      const modelId = req.query.modelId ? parseInt(req.query.modelId as string) : undefined;
      const variants = await storage.getVariants(modelId);
      res.json(variants);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch variants" });
    }
  });

  app.get("/api/variants/all", requirePermission('settings_variants', 'canView'), async (_req, res) => {
    try {
      const variants = await storage.getVariantsWithModel();
      res.json(variants);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch variants" });
    }
  });

  app.post("/api/variants", requirePermission('settings_variants', 'canCreate'), async (req, res) => {
    try {
      const data = insertVariantSchema.parse(req.body);
      const variant = await storage.createVariant(data);
      res.status(201).json(variant);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create variant" });
      }
    }
  });

  app.patch("/api/variants/:id", requirePermission('settings_variants', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertVariantSchema.partial().parse(req.body);
      const variant = await storage.updateVariant(id, data);
      if (!variant) {
        return res.status(404).json({ error: "Variant not found" });
      }
      res.json(variant);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update variant" });
      }
    }
  });

  app.delete("/api/variants/:id", requirePermission('settings_variants', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteVariant(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete variant. It may be in use by products." });
    }
  });

  app.get("/api/categories", requirePermission('settings_categories', 'canView'), async (_req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/categories", requirePermission('settings_categories', 'canCreate'), async (req, res) => {
    try {
      const data = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(data);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create category" });
      }
    }
  });

  app.patch("/api/categories/:id", requirePermission('settings_categories', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertCategorySchema.partial().parse(req.body);
      const category = await storage.updateCategory(id, data);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update category" });
      }
    }
  });

  app.delete("/api/categories/:id", requirePermission('settings_categories', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCategory(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete category. It may be in use by products or sub-categories." });
    }
  });

  app.get("/api/sub-categories", requirePermission('settings_categories', 'canView'), async (req, res) => {
    try {
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
      const subCategories = await storage.getSubCategories(categoryId);
      res.json(subCategories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sub-categories" });
    }
  });

  app.get("/api/sub-categories/all", requirePermission('settings_categories', 'canView'), async (_req, res) => {
    try {
      const subCategories = await storage.getSubCategoriesWithCategory();
      res.json(subCategories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sub-categories" });
    }
  });

  app.post("/api/sub-categories", requirePermission('settings_categories', 'canCreate'), async (req, res) => {
    try {
      const data = insertSubCategorySchema.parse(req.body);
      const subCategory = await storage.createSubCategory(data);
      res.status(201).json(subCategory);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create sub-category" });
      }
    }
  });

  app.patch("/api/sub-categories/:id", requirePermission('settings_categories', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertSubCategorySchema.partial().parse(req.body);
      const subCategory = await storage.updateSubCategory(id, data);
      if (!subCategory) {
        return res.status(404).json({ error: "Sub-category not found" });
      }
      res.json(subCategory);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update sub-category" });
      }
    }
  });

  app.delete("/api/sub-categories/:id", requirePermission('settings_categories', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSubCategory(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete sub-category. It may be in use by products." });
    }
  });

  app.get("/api/brands", requirePermission('settings_brands', 'canView'), async (_req, res) => {
    try {
      const brands = await storage.getBrands();
      res.json(brands);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch brands" });
    }
  });

  app.post("/api/brands", requirePermission('settings_brands', 'canCreate'), async (req, res) => {
    try {
      const data = insertBrandSchema.parse(req.body);
      const brand = await storage.createBrand(data);
      res.status(201).json(brand);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create brand" });
      }
    }
  });

  app.patch("/api/brands/:id", requirePermission('settings_brands', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertBrandSchema.partial().parse(req.body);
      const brand = await storage.updateBrand(id, data);
      if (!brand) {
        return res.status(404).json({ error: "Brand not found" });
      }
      res.json(brand);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update brand" });
      }
    }
  });

  app.delete("/api/brands/:id", requirePermission('settings_brands', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteBrand(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete brand. It may be in use by products." });
    }
  });

  app.get("/api/products", requirePermission('inventory', 'canView'), async (req, res) => {
    try {
      const filters = {
        search: req.query.search as string | undefined,
        makeId: req.query.makeId ? parseInt(req.query.makeId as string) : undefined,
        brandId: req.query.brandId ? parseInt(req.query.brandId as string) : undefined,
        categoryId: req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined,
        stockStatus: req.query.stockStatus as string | undefined,
      };
      const products = await storage.getProducts(filters);
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/low-stock", requirePermission('inventory', 'canView'), async (_req, res) => {
    try {
      const products = await storage.getLowStockProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch low stock products" });
    }
  });

  // Export inventory to Excel - must be before :id route
  app.get("/api/products/export-excel", requirePermission('inventory', 'canView'), async (_req, res) => {
    try {
      const products = await storage.getProducts({});
      const data = products.map(p => ({
        "Name": p.name,
        "SKUs": p.skus?.map(s => s.code).join(", ") || "",
        "Brand": p.brand?.name || "",
        "Category": p.category?.name || "",
        "Sub Category": p.subCategory?.name || "",
        "Make": p.make?.name || "",
        "Model": p.model?.name || "",
        "Variant": p.variant?.name || "",
        "Purchase Price": p.purchasePrice,
        "Sale Price": p.salePrice,
        "GST %": p.gstPercent,
        "Stock Quantity": p.stockQuantity,
        "Reorder Level": p.reorderLevel,
        "Length (cm)": p.lengthCm || "",
        "Width (cm)": p.widthCm || "",
        "Height (cm)": p.heightCm || "",
        "Storage Rack": p.storageRack || "",
        "Active": p.isActive ? "Yes" : "No",
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Inventory");
      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      res.setHeader("Content-Disposition", "attachment; filename=inventory.xlsx");
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting inventory:", error);
      res.status(500).json({ error: "Failed to export inventory" });
    }
  });

  // Download sample inventory upload format - must be before :id route
  app.get("/api/products/sample-excel", requirePermission('inventory', 'canView'), async (_req, res) => {
    try {
      const makes = await storage.getMakes();
      const models = await storage.getModels();
      const variants = await storage.getVariants();
      const categories = await storage.getCategories();
      const subCategories = await storage.getSubCategories();
      const brands = await storage.getBrands();

      // Sample data row - SKUs can be comma-separated for multiple SKUs
      const sampleData = [{
        "Name": "Sample Product",
        "SKUs": "SKU001, SKU002, SKU003",
        "Brand": brands[0]?.name || "Brand Name",
        "Category": categories[0]?.name || "Category Name",
        "Sub Category": subCategories[0]?.name || "Sub Category Name",
        "Make": makes[0]?.name || "Make Name",
        "Model": models[0]?.name || "Model Name",
        "Variant": variants[0]?.name || "Variant Name",
        "Purchase Price": "100.00",
        "Sale Price": "150.00",
        "GST %": "18",
        "Stock Quantity": "10",
        "Reorder Level": "5",
        "Length (cm)": "25.5",
        "Width (cm)": "15.0",
        "Height (cm)": "10.0",
        "Storage Rack": "A1-R2",
      }];

      // Reference data sheets
      const makesData = makes.map(m => ({ "ID": m.id, "Name": m.name }));
      const modelsData = models.map(m => ({ "ID": m.id, "Name": m.name, "Make ID": m.makeId }));
      const variantsData = variants.map(v => ({ "ID": v.id, "Name": v.name, "Model ID": v.modelId }));
      const categoriesData = categories.map(c => ({ "ID": c.id, "Name": c.name }));
      const subCategoriesData = subCategories.map(s => ({ "ID": s.id, "Name": s.name, "Category ID": s.categoryId }));
      const brandsData = brands.map(b => ({ "ID": b.id, "Name": b.name }));

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sampleData), "Upload Template");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(makesData), "Makes");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(modelsData), "Models");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(variantsData), "Variants");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(categoriesData), "Categories");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(subCategoriesData), "Sub Categories");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(brandsData), "Brands");

      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      res.setHeader("Content-Disposition", "attachment; filename=inventory-upload-template.xlsx");
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.send(buffer);
    } catch (error) {
      console.error("Error creating sample Excel:", error);
      res.status(500).json({ error: "Failed to create sample Excel" });
    }
  });

  app.get("/api/products/:id", requirePermission('inventory', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/products", requirePermission('inventory', 'canCreate'), async (req, res) => {
    try {
      const productSchema = insertProductSchema.extend({
        skus: z.array(z.string()).min(1, "At least one SKU is required"),
        openingStock: z.number().min(0).default(0),
      });
      const data = productSchema.parse(req.body);
      const product = await storage.createProduct(data);
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create product" });
      }
    }
  });

  app.patch("/api/products/:id", requirePermission('inventory', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertProductSchema.partial().extend({
        skus: z.array(z.string()).optional(),
      }).parse(req.body);
      const product = await storage.updateProduct(id, data);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update product" });
      }
    }
  });

  // Bulk import inventory from Excel - with validation
  // Supports both "SKU" (single) and "SKUs" (comma-separated multiple)
  const importRowSchema = z.object({
    "Name": z.string().min(1, "Name is required"),
    "SKU": z.string().optional(),
    "SKUs": z.string().optional(),
    "Brand": z.string().min(1, "Brand is required"),
    "Category": z.string().min(1, "Category is required"),
    "Sub Category": z.string().optional(),
    "Make": z.string().min(1, "Make is required"),
    "Model": z.string().min(1, "Model is required"),
    "Variant": z.string().min(1, "Variant is required"),
    "Purchase Price": z.union([z.string(), z.number()]).transform(v => String(v || "0")),
    "Sale Price": z.union([z.string(), z.number()]).transform(v => String(v || "0")),
    "GST %": z.union([z.string(), z.number()]).optional().transform(v => String(v || "18")),
    "Stock Quantity": z.union([z.string(), z.number()]).optional().transform(v => parseInt(String(v)) || 0),
    "Reorder Level": z.union([z.string(), z.number()]).optional().transform(v => parseInt(String(v)) || 5),
    "Length (cm)": z.union([z.string(), z.number()]).optional().transform(v => v ? String(v) : null),
    "Width (cm)": z.union([z.string(), z.number()]).optional().transform(v => v ? String(v) : null),
    "Height (cm)": z.union([z.string(), z.number()]).optional().transform(v => v ? String(v) : null),
    "Storage Rack": z.string().optional().transform(v => v?.trim() || null),
  });

  app.post("/api/products/import-excel", requirePermission('inventory', 'canCreate'), async (req, res) => {
    try {
      const { data } = req.body;
      if (!Array.isArray(data)) {
        return res.status(400).json({ error: "Invalid data format - expected array" });
      }
      if (data.length === 0) {
        return res.status(400).json({ error: "No data provided" });
      }
      if (data.length > 500) {
        return res.status(400).json({ error: "Maximum 500 rows allowed per import" });
      }

      // Fetch fresh reference data
      const makes = await storage.getMakes();
      const models = await storage.getModels();
      const variants = await storage.getVariants();
      const categories = await storage.getCategories();
      const subCategories = await storage.getSubCategories();
      const brands = await storage.getBrands();

      const results = { success: 0, failed: 0, errors: [] as string[] };

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const rowNum = i + 2; // Excel row number (header is row 1)
        
        try {
          // Validate row structure
          const parsed = importRowSchema.safeParse(row);
          if (!parsed.success) {
            results.failed++;
            const errorMessages = parsed.error.errors.map(e => e.message).join(", ");
            results.errors.push(`Row ${rowNum}: ${errorMessages}`);
            continue;
          }
          const validRow = parsed.data;

          // Find references (case-insensitive)
          const make = makes.find(m => m.name.toLowerCase() === validRow["Make"].toLowerCase());
          const model = models.find(m => m.name.toLowerCase() === validRow["Model"].toLowerCase());
          const variant = variants.find(v => v.name.toLowerCase() === validRow["Variant"].toLowerCase());
          const category = categories.find(c => c.name.toLowerCase() === validRow["Category"].toLowerCase());
          const subCategory = validRow["Sub Category"] 
            ? subCategories.find(s => s.name.toLowerCase() === validRow["Sub Category"]!.toLowerCase())
            : undefined;
          const brand = brands.find(b => b.name.toLowerCase() === validRow["Brand"].toLowerCase());

          const missing = [];
          if (!make) missing.push("Make");
          if (!model) missing.push("Model");
          if (!variant) missing.push("Variant");
          if (!category) missing.push("Category");
          if (!brand) missing.push("Brand");

          if (missing.length > 0) {
            results.failed++;
            results.errors.push(`Row ${rowNum} "${validRow["Name"]}": Not found: ${missing.join(", ")}`);
            continue;
          }

          // Parse SKUs - support both "SKU" (single) and "SKUs" (comma-separated)
          const skuString = validRow["SKUs"] || validRow["SKU"] || "";
          const skuList = skuString
            .split(/[,;]/)
            .map((s: string) => s.trim())
            .filter((s: string) => s.length > 0);
          
          if (skuList.length === 0) {
            results.failed++;
            results.errors.push(`Row ${rowNum} "${validRow["Name"]}": At least one SKU is required`);
            continue;
          }

          // Clean up dimension fields - only include if they have valid values
          const productData: any = {
            name: validRow["Name"],
            brandId: brand!.id,
            categoryId: category!.id,
            subCategoryId: subCategory?.id,
            makeId: make!.id,
            modelId: model!.id,
            variantId: variant!.id,
            gstPercent: validRow["GST %"],
            purchasePrice: validRow["Purchase Price"],
            salePrice: validRow["Sale Price"],
            stockQuantity: validRow["Stock Quantity"],
            reorderLevel: validRow["Reorder Level"],
            skus: skuList,
            openingStock: validRow["Stock Quantity"],
          };
          
          // Only add dimension fields if they have valid non-null values
          if (validRow["Length (cm)"]) productData.lengthCm = validRow["Length (cm)"];
          if (validRow["Width (cm)"]) productData.widthCm = validRow["Width (cm)"];
          if (validRow["Height (cm)"]) productData.heightCm = validRow["Height (cm)"];
          if (validRow["Storage Rack"]) productData.storageRack = validRow["Storage Rack"];

          await storage.createProduct(productData);
          results.success++;
        } catch (err) {
          results.failed++;
          const name = row["Name"] || "Unknown";
          results.errors.push(`Row ${rowNum} "${name}": ${String(err)}`);
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error importing inventory:", error);
      res.status(500).json({ error: "Failed to import inventory" });
    }
  });

  app.get("/api/parties", requirePermission('parties', 'canView'), async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const partyType = req.query.partyType as string | undefined;
      const parties = await storage.getParties(search, partyType);
      res.json(parties);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch parties" });
    }
  });

  app.get("/api/parties/:id", requirePermission('parties', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const party = await storage.getParty(id);
      if (!party) {
        return res.status(404).json({ error: "Party not found" });
      }
      res.json(party);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch party" });
    }
  });

  app.post("/api/parties", requirePermission('parties', 'canCreate'), async (req, res) => {
    try {
      const data = insertPartySchema.parse(req.body);
      const party = await storage.createParty(data);
      res.status(201).json(party);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create party" });
      }
    }
  });

  app.patch("/api/parties/:id", requirePermission('parties', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertPartySchema.partial().parse(req.body);
      const party = await storage.updateParty(id, data);
      if (!party) {
        return res.status(404).json({ error: "Party not found" });
      }
      res.json(party);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update party" });
      }
    }
  });

  // Export parties to Excel
  app.get("/api/parties/export-excel", requirePermission('parties', 'canView'), async (_req, res) => {
    try {
      const parties = await storage.getParties();
      const data = parties.map(p => ({
        "Name": p.name,
        "Type": p.partyType,
        "GSTIN": p.gstin || "",
        "Phone": p.phone || "",
        "Address": p.address || "",
        "Latitude": p.latitude || "",
        "Longitude": p.longitude || "",
        "Credit Limit": p.creditLimit,
        "Opening Balance": p.openingBalance,
        "Current Balance": p.currentBalance,
        "Active": p.isActive ? "Yes" : "No",
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Parties");
      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      res.setHeader("Content-Disposition", "attachment; filename=parties.xlsx");
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting parties:", error);
      res.status(500).json({ error: "Failed to export parties" });
    }
  });

  app.get("/api/accounts", requirePermission('settings_accounts', 'canView'), async (_req, res) => {
    try {
      const accounts = await storage.getAccounts();
      res.json(accounts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });

  app.post("/api/accounts", requirePermission('settings_accounts', 'canCreate'), async (req, res) => {
    try {
      const data = insertAccountSchema.parse(req.body);
      const account = await storage.createAccount(data);
      res.status(201).json(account);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create account" });
      }
    }
  });

  app.patch("/api/accounts/:id", requirePermission('settings_accounts', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertAccountSchema.partial().parse(req.body);
      const account = await storage.updateAccount(id, data);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      res.json(account);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update account" });
      }
    }
  });

  app.get("/api/invoices", requirePermission('invoices', 'canView'), async (req, res) => {
    try {
      const filters = {
        partyId: req.query.partyId ? parseInt(req.query.partyId as string) : undefined,
        status: req.query.status as string | undefined,
        transactionType: req.query.transactionType as string | undefined,
      };
      const invoices = await storage.getInvoices(filters);
      res.json(invoices);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoices" });
    }
  });

  app.get("/api/invoices/recent", requirePermission('invoices', 'canView'), async (_req, res) => {
    try {
      const invoices = await storage.getRecentInvoices(10);
      res.json(invoices);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch recent invoices" });
    }
  });

  app.get("/api/invoices/:id", requirePermission('invoices', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const invoice = await storage.getInvoice(id);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoice" });
    }
  });

  app.post("/api/invoices", requirePermission('invoices', 'canCreate'), async (req, res) => {
    try {
      const invoiceItemSchema = z.object({
        productId: z.number(),
        skuCode: z.string().nullable().optional(),
        productName: z.string(),
        quantity: z.number(),
        unitPrice: z.union([z.string(), z.number()]),
        gstPercent: z.union([z.string(), z.number()]),
        taxableAmount: z.union([z.string(), z.number()]),
        cgstAmount: z.union([z.string(), z.number()]),
        sgstAmount: z.union([z.string(), z.number()]),
        totalAmount: z.union([z.string(), z.number()]),
      });
      const requestSchema = z.object({
        items: z.array(invoiceItemSchema),
        saleOrderId: z.number().nullable().optional(),
      });
      
      // Use a modified schema that doesn't require invoiceNumber (auto-generated)
      const invoiceRequestSchema = insertInvoiceSchema.omit({ invoiceNumber: true }).extend({
        invoiceNumber: z.string().optional(),
      });
      const invoiceData = invoiceRequestSchema.parse(req.body) as any;
      const { items, saleOrderId } = requestSchema.parse(req.body);
      
      const financialYear = invoiceData.financialYear || getCurrentFinancialYear();
      const transactionType = invoiceData.transactionType || 'sale';
      const invoiceNumber = await storage.getNextInvoiceNumber(financialYear, transactionType);
      
      const status = parseFloat(invoiceData.balanceAmount) <= 0 ? "paid" : 
                     parseFloat(invoiceData.receivedAmount) > 0 ? "partial" : "pending";
      
      const invoice = await storage.createInvoice(
        { 
          ...invoiceData, 
          invoiceNumber, 
          financialYear,
          transactionType,
          status,
        },
        items
      );
      
      // Mark sale order as invoiced if provided
      if (saleOrderId) {
        await storage.updateSaleOrderStatus(saleOrderId, "invoiced");
      }
      
      res.status(201).json(invoice);
    } catch (error) {
      console.error("Invoice creation error:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create invoice" });
      }
    }
  });

  app.get("/api/payments", requirePermission('payments', 'canView'), async (req, res) => {
    try {
      const partyId = req.query.partyId ? parseInt(req.query.partyId as string) : undefined;
      const accountId = req.query.accountId ? parseInt(req.query.accountId as string) : undefined;
      const payments = await storage.getPayments(partyId, accountId);
      res.json(payments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payments" });
    }
  });

  app.post("/api/payments", requirePermission('payments', 'canCreate'), async (req, res) => {
    try {
      const data = insertPaymentSchema.parse(req.body);
      const payment = await storage.createPayment(data);
      res.status(201).json(payment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create payment" });
      }
    }
  });

  app.post("/api/payments/standalone", requirePermission('payments', 'canCreate'), async (req, res) => {
    try {
      const schema = z.object({
        partyId: z.number(),
        amount: z.string(),
        paymentMode: z.string(),
        accountId: z.number(),
        transactionType: z.string(),
        notes: z.string().optional(),
        paymentDate: z.string(),
        invoiceId: z.number().nullable().optional(),
      });
      const data = schema.parse(req.body);
      const payment = await storage.createStandalonePayment(data);
      res.status(201).json(payment);
    } catch (error) {
      console.error("Standalone payment error:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create payment" });
      }
    }
  });

  app.delete("/api/invoices/:id", requirePermission('invoices', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteInvoice(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Invoice deletion error:", error);
      res.status(500).json({ error: "Failed to delete invoice" });
    }
  });

  app.patch("/api/invoices/:id", requirePermission('invoices', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const invoice = await storage.updateInvoice(id, req.body);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.json(invoice);
    } catch (error) {
      console.error("Invoice update error:", error);
      res.status(500).json({ error: "Failed to update invoice" });
    }
  });

  app.delete("/api/payments/:id", requirePermission('payments', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePayment(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Payment deletion error:", error);
      res.status(500).json({ error: "Failed to delete payment" });
    }
  });

  app.get("/api/dashboard/stats", requirePermission('dashboard', 'canView'), async (_req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
  });

  // ============= PUBLIC CATALOGUE API =============
  // Public endpoint for sharing product catalogue with clients and external apps
  // Excludes sensitive purchase price information
  app.get("/api/catalogue/products", requirePermission('catalogue', 'canView'), async (req, res) => {
    try {
      const { search, makeId, modelId, variantId, brandId, categoryId, subCategoryId, inStock } = req.query;
      
      const products = await storage.getProducts({
        search: search as string,
        makeId: makeId ? parseInt(makeId as string) : undefined,
        modelId: modelId ? parseInt(modelId as string) : undefined,
        variantId: variantId ? parseInt(variantId as string) : undefined,
        brandId: brandId ? parseInt(brandId as string) : undefined,
        categoryId: categoryId ? parseInt(categoryId as string) : undefined,
        subCategoryId: subCategoryId ? parseInt(subCategoryId as string) : undefined,
        stockStatus: inStock === "true" ? "inStock" : undefined,
      });

      // Transform to catalogue format (exclude purchase price)
      const catalogueProducts = products
        .filter(p => p.isActive)
        .map(p => ({
          id: p.id,
          name: p.name,
          brandName: p.brand?.name || "",
          categoryName: p.category?.name || "",
          subCategoryName: p.subCategory?.name || "",
          makeName: p.make?.name || "",
          modelName: p.model?.name || "",
          variantName: p.variant?.name || "",
          hsCode: p.hsCode,
          gstPercent: p.gstPercent,
          salePrice: p.salePrice,
          stockQuantity: p.stockQuantity,
          inStock: p.stockQuantity > 0,
          imageUrls: p.imageUrls,
          skus: p.skus?.map(s => s.code) || [],
        }));

      res.json({
        success: true,
        count: catalogueProducts.length,
        products: catalogueProducts,
      });
    } catch (error) {
      console.error("Catalogue API error:", error);
      res.status(500).json({ error: "Failed to fetch catalogue" });
    }
  });

  // Get single product for catalogue (public, no purchase price)
  app.get("/api/catalogue/products/:id", requirePermission('catalogue', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const p = await storage.getProduct(id);
      
      if (!p || !p.isActive) {
        return res.status(404).json({ error: "Product not found" });
      }

      const catalogueProduct = {
        id: p.id,
        name: p.name,
        brandName: p.brand?.name || "",
        categoryName: p.category?.name || "",
        subCategoryName: p.subCategory?.name || "",
        makeName: p.make?.name || "",
        modelName: p.model?.name || "",
        variantName: p.variant?.name || "",
        hsCode: p.hsCode,
        gstPercent: p.gstPercent,
        salePrice: p.salePrice,
        stockQuantity: p.stockQuantity,
        inStock: p.stockQuantity > 0,
        imageUrls: p.imageUrls,
        skus: p.skus?.map(s => s.code) || [],
      };

      res.json(catalogueProduct);
    } catch (error) {
      console.error("Catalogue product error:", error);
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  // ============= CART ROUTES =============
  app.get("/api/cart", requirePermission('cart', 'canView'), async (_req, res) => {
    try {
      const items = await storage.getCartItems();
      res.json(items);
    } catch (error) {
      console.error("Cart fetch error:", error);
      res.status(500).json({ error: "Failed to fetch cart" });
    }
  });

  app.post("/api/cart", requirePermission('cart', 'canCreate'), async (req, res) => {
    try {
      const { productId, quantity, skuCode } = req.body;
      if (!productId || !quantity) {
        return res.status(400).json({ error: "productId and quantity are required" });
      }
      const item = await storage.addToCart(productId, quantity, skuCode);
      res.status(201).json(item);
    } catch (error) {
      console.error("Cart add error:", error);
      res.status(500).json({ error: "Failed to add to cart" });
    }
  });

  app.patch("/api/cart/:id", requirePermission('cart', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { quantity } = req.body;
      if (quantity === undefined || quantity < 1) {
        return res.status(400).json({ error: "Valid quantity is required" });
      }
      const item = await storage.updateCartItem(id, quantity);
      if (!item) {
        return res.status(404).json({ error: "Cart item not found" });
      }
      res.json(item);
    } catch (error) {
      console.error("Cart update error:", error);
      res.status(500).json({ error: "Failed to update cart item" });
    }
  });

  app.delete("/api/cart/:id", requirePermission('cart', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.removeFromCart(id);
      res.status(204).send();
    } catch (error) {
      console.error("Cart delete error:", error);
      res.status(500).json({ error: "Failed to remove from cart" });
    }
  });

  app.delete("/api/cart", requirePermission('cart', 'canDelete'), async (_req, res) => {
    try {
      await storage.clearCart();
      res.status(204).send();
    } catch (error) {
      console.error("Cart clear error:", error);
      res.status(500).json({ error: "Failed to clear cart" });
    }
  });

  // ============= SALE ORDER ROUTES =============
  app.get("/api/sale-orders", requirePermission('sale_orders', 'canView'), async (_req, res) => {
    try {
      const orders = await storage.getSaleOrders();
      res.json(orders);
    } catch (error) {
      console.error("Sale orders fetch error:", error);
      res.status(500).json({ error: "Failed to fetch sale orders" });
    }
  });

  app.get("/api/sale-orders/next-number", requirePermission('sale_orders', 'canView'), async (_req, res) => {
    try {
      const number = await storage.getNextSaleOrderNumber();
      res.json({ orderNumber: number });
    } catch (error) {
      res.status(500).json({ error: "Failed to get next order number" });
    }
  });

  app.get("/api/sale-orders/:id", requirePermission('sale_orders', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getSaleOrder(id);
      if (!order) {
        return res.status(404).json({ error: "Sale order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Sale order fetch error:", error);
      res.status(500).json({ error: "Failed to fetch sale order" });
    }
  });

  app.post("/api/sale-orders", requirePermission('sale_orders', 'canCreate'), async (req, res) => {
    try {
      const { order, items } = req.body;
      if (!order || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Order and items are required" });
      }
      
      // Generate order number server-side
      const orderNumber = await storage.getNextSaleOrderNumber();
      const orderWithNumber = { ...order, orderNumber };
      
      const created = await storage.createSaleOrder(orderWithNumber, items);
      
      // Clear cart after creating sale order
      await storage.clearCart();
      
      res.status(201).json(created);
    } catch (error) {
      console.error("Sale order create error:", error);
      res.status(500).json({ error: "Failed to create sale order" });
    }
  });

  app.patch("/api/sale-orders/:id/status", requirePermission('sale_orders', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: "Status is required" });
      }
      const order = await storage.updateSaleOrderStatus(id, status);
      if (!order) {
        return res.status(404).json({ error: "Sale order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Sale order status update error:", error);
      res.status(500).json({ error: "Failed to update sale order status" });
    }
  });

  app.delete("/api/sale-orders/:id", requirePermission('sale_orders', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSaleOrder(id);
      res.status(204).send();
    } catch (error) {
      console.error("Sale order delete error:", error);
      res.status(500).json({ error: "Failed to delete sale order" });
    }
  });

  app.post("/api/sale-orders/:id/convert-to-invoice", requirePermission('sale_orders', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { paymentMode, accountId } = req.body;
      
      if (!paymentMode) {
        return res.status(400).json({ error: "Payment mode is required" });
      }
      
      const invoice = await storage.convertSaleOrderToInvoice(id, paymentMode, accountId || null);
      res.status(201).json(invoice);
    } catch (error: any) {
      console.error("Sale order conversion error:", error);
      if (error.message?.includes("not found") || error.message?.includes("already been") || error.message?.includes("Cannot convert")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: "Failed to convert sale order to invoice" });
    }
  });

  // ============= PURCHASE ORDER ROUTES =============
  app.get("/api/purchase-orders", requirePermission('purchase_orders', 'canView'), async (_req, res) => {
    try {
      const orders = await storage.getPurchaseOrders();
      res.json(orders);
    } catch (error) {
      console.error("Purchase orders fetch error:", error);
      res.status(500).json({ error: "Failed to fetch purchase orders" });
    }
  });

  app.get("/api/purchase-orders/next-number", requirePermission('purchase_orders', 'canView'), async (_req, res) => {
    try {
      const number = await storage.getNextPurchaseOrderNumber();
      res.json({ orderNumber: number });
    } catch (error) {
      res.status(500).json({ error: "Failed to get next order number" });
    }
  });

  app.get("/api/purchase-orders/:id", requirePermission('purchase_orders', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getPurchaseOrder(id);
      if (!order) {
        return res.status(404).json({ error: "Purchase order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Purchase order fetch error:", error);
      res.status(500).json({ error: "Failed to fetch purchase order" });
    }
  });

  app.post("/api/purchase-orders", requirePermission('purchase_orders', 'canCreate'), async (req, res) => {
    try {
      const { order, items } = req.body;
      if (!order || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Order and items are required" });
      }
      
      // Generate order number server-side
      const orderNumber = await storage.getNextPurchaseOrderNumber();
      const orderWithNumber = { ...order, orderNumber };
      
      const created = await storage.createPurchaseOrder(orderWithNumber, items);
      res.status(201).json(created);
    } catch (error) {
      console.error("Purchase order create error:", error);
      res.status(500).json({ error: "Failed to create purchase order" });
    }
  });

  app.patch("/api/purchase-orders/:id/status", requirePermission('purchase_orders', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: "Status is required" });
      }
      const order = await storage.updatePurchaseOrderStatus(id, status);
      if (!order) {
        return res.status(404).json({ error: "Purchase order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Purchase order status update error:", error);
      res.status(500).json({ error: "Failed to update purchase order status" });
    }
  });

  app.delete("/api/purchase-orders/:id", requirePermission('purchase_orders', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePurchaseOrder(id);
      res.status(204).send();
    } catch (error) {
      console.error("Purchase order delete error:", error);
      res.status(500).json({ error: "Failed to delete purchase order" });
    }
  });

  // ============= PUBLIC CATALOGUE API (NO AUTH) =============
  app.get("/public/catalogue", async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const makeId = req.query.makeId ? parseInt(req.query.makeId as string) : undefined;
      const modelId = req.query.modelId ? parseInt(req.query.modelId as string) : undefined;
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
      
      const products = await storage.getCatalogueProducts({ search, makeId, modelId, categoryId });
      res.json(products);
    } catch (error) {
      console.error("Catalogue fetch error:", error);
      res.status(500).json({ error: "Failed to fetch catalogue" });
    }
  });

  app.get("/public/catalogue/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getCatalogueProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Catalogue product fetch error:", error);
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.get("/public/makes", async (req, res) => {
    try {
      const makes = await storage.getMakes();
      res.json(makes.filter(m => m.isActive));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch makes" });
    }
  });

  app.get("/public/models", async (req, res) => {
    try {
      const makeId = req.query.makeId ? parseInt(req.query.makeId as string) : undefined;
      const models = await storage.getModels(makeId);
      res.json(models.filter(m => m.isActive));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch models" });
    }
  });

  app.get("/public/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories.filter(c => c.isActive));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // ============= ONLINE ORDERS API =============
  app.get("/api/online-orders", requirePermission('online_orders', 'canView'), async (req, res) => {
    try {
      const orders = await storage.getOnlineOrders();
      res.json(orders);
    } catch (error) {
      console.error("Online orders fetch error:", error);
      res.status(500).json({ error: "Failed to fetch online orders" });
    }
  });

  app.get("/api/online-orders/:id", requirePermission('online_orders', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getOnlineOrder(id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Online order fetch error:", error);
      res.status(500).json({ error: "Failed to fetch order" });
    }
  });

  app.post("/public/online-orders", async (req, res) => {
    try {
      const { items, ...orderData } = req.body;
      const orderNumber = await storage.getNextOnlineOrderNumber();
      const order = await storage.createOnlineOrder(
        { ...orderData, orderNumber, orderDate: new Date().toISOString().split('T')[0] },
        items
      );
      res.status(201).json(order);
    } catch (error) {
      console.error("Online order create error:", error);
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  app.patch("/api/online-orders/:id/status", requirePermission('online_orders', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      const order = await storage.updateOnlineOrderStatus(id, status);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Online order status update error:", error);
      res.status(500).json({ error: "Failed to update order status" });
    }
  });

  app.patch("/api/online-orders/:id/payment", requirePermission('online_orders', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { paymentStatus, transactionId } = req.body;
      const order = await storage.updateOnlineOrderPaymentStatus(id, paymentStatus, transactionId);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Online order payment update error:", error);
      res.status(500).json({ error: "Failed to update payment status" });
    }
  });

  app.patch("/api/online-orders/:id/shipping", requirePermission('online_orders', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { trackingNumber, shippingLabel } = req.body;
      const order = await storage.updateOnlineOrderShipping(id, trackingNumber, shippingLabel);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Online order shipping update error:", error);
      res.status(500).json({ error: "Failed to update shipping" });
    }
  });

  // ============= PAYMENT PROVIDERS API =============
  app.get("/api/payment-providers", requirePermission('integrations', 'canView'), async (req, res) => {
    try {
      const providers = await storage.getPaymentProviders();
      res.json(providers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payment providers" });
    }
  });

  app.post("/api/payment-providers", requirePermission('integrations', 'canCreate'), async (req, res) => {
    try {
      const provider = await storage.createPaymentProvider(req.body);
      res.status(201).json(provider);
    } catch (error) {
      res.status(500).json({ error: "Failed to create payment provider" });
    }
  });

  app.patch("/api/payment-providers/:id", requirePermission('integrations', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const provider = await storage.updatePaymentProvider(id, req.body);
      if (!provider) {
        return res.status(404).json({ error: "Provider not found" });
      }
      res.json(provider);
    } catch (error) {
      res.status(500).json({ error: "Failed to update payment provider" });
    }
  });

  app.delete("/api/payment-providers/:id", requirePermission('integrations', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePaymentProvider(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete payment provider" });
    }
  });

  // ============= SHIPPING PROVIDERS API =============
  app.get("/api/shipping-providers", requirePermission('integrations', 'canView'), async (req, res) => {
    try {
      const providers = await storage.getShippingProviders();
      res.json(providers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch shipping providers" });
    }
  });

  app.post("/api/shipping-providers", requirePermission('integrations', 'canCreate'), async (req, res) => {
    try {
      const provider = await storage.createShippingProvider(req.body);
      res.status(201).json(provider);
    } catch (error) {
      res.status(500).json({ error: "Failed to create shipping provider" });
    }
  });

  app.patch("/api/shipping-providers/:id", requirePermission('integrations', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const provider = await storage.updateShippingProvider(id, req.body);
      if (!provider) {
        return res.status(404).json({ error: "Provider not found" });
      }
      res.json(provider);
    } catch (error) {
      res.status(500).json({ error: "Failed to update shipping provider" });
    }
  });

  app.delete("/api/shipping-providers/:id", requirePermission('integrations', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteShippingProvider(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete shipping provider" });
    }
  });

  // ============= WHATSAPP CONFIG API =============
  app.get("/api/whatsapp-config", requirePermission('integrations', 'canView'), async (req, res) => {
    try {
      const config = await storage.getWhatsappConfig();
      res.json(config || { isActive: false, isConfigured: false });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch WhatsApp config" });
    }
  });

  app.patch("/api/whatsapp-config", requirePermission('integrations', 'canEdit'), async (req, res) => {
    try {
      const config = await storage.updateWhatsappConfig(req.body);
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: "Failed to update WhatsApp config" });
    }
  });

  // ============= PAYMENT GATEWAY WEBHOOKS (Infrastructure) =============
  app.post("/webhooks/razorpay", async (req, res) => {
    try {
      // TODO: Verify Razorpay signature and process payment
      console.log("Razorpay webhook received:", req.body);
      res.json({ status: "received" });
    } catch (error) {
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  app.post("/webhooks/payu", async (req, res) => {
    try {
      // TODO: Verify PayU signature and process payment
      console.log("PayU webhook received:", req.body);
      res.json({ status: "received" });
    } catch (error) {
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  app.post("/webhooks/paytm", async (req, res) => {
    try {
      // TODO: Verify Paytm signature and process payment
      console.log("Paytm webhook received:", req.body);
      res.json({ status: "received" });
    } catch (error) {
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // ============= SHIPPING GATEWAY WEBHOOKS (Infrastructure) =============
  app.post("/webhooks/shiprocket", async (req, res) => {
    try {
      // TODO: Process Shiprocket status update
      console.log("Shiprocket webhook received:", req.body);
      res.json({ status: "received" });
    } catch (error) {
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  app.post("/webhooks/delhivery", async (req, res) => {
    try {
      // TODO: Process Delhivery status update
      console.log("Delhivery webhook received:", req.body);
      res.json({ status: "received" });
    } catch (error) {
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // ============= WHATSAPP WEBHOOK (Infrastructure) =============
  app.get("/webhooks/whatsapp", async (req, res) => {
    // Verification endpoint for WhatsApp Business API
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    
    const config = await storage.getWhatsappConfig();
    if (mode === 'subscribe' && token === config?.webhookVerifyToken) {
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  });

  app.post("/webhooks/whatsapp", async (req, res) => {
    try {
      // TODO: Process WhatsApp messages and create orders
      console.log("WhatsApp webhook received:", JSON.stringify(req.body, null, 2));
      res.sendStatus(200);
    } catch (error) {
      console.error("WhatsApp webhook error:", error);
      res.sendStatus(500);
    }
  });

  // ============= AUTHENTICATION API =============
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user || !user.isActive) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const session = await storage.getUserSession(user.id);
      if (!session) {
        return res.status(500).json({ error: "Failed to load user session" });
      }

      await storage.updateUserLastLogin(user.id);
      req.session.userId = user.id;
      req.session.user = session;

      res.json({ user: session });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/session", async (req, res) => {
    if (!req.session.userId) {
      return res.json({ user: null });
    }

    const session = await storage.getUserSession(req.session.userId);
    if (!session) {
      return res.json({ user: null });
    }

    req.session.user = session;
    res.json({ user: session });
  });

  // ============= ADMIN: ROLES API =============
  app.get("/api/admin/roles", requirePermission('admin_roles', 'canView'), async (_req, res) => {
    try {
      const roles = await storage.getRoles();
      res.json(roles);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch roles" });
    }
  });

  app.get("/api/admin/roles/:id", requirePermission('admin_roles', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const role = await storage.getRole(id);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }
      res.json(role);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch role" });
    }
  });

  app.post("/api/admin/roles", requirePermission('admin_roles', 'canCreate'), async (req, res) => {
    try {
      const { permissions, ...roleData } = req.body;
      const data = insertRoleSchema.parse(roleData);
      const role = await storage.createRole(data, permissions || []);
      res.status(201).json(role);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create role" });
      }
    }
  });

  app.patch("/api/admin/roles/:id", requirePermission('admin_roles', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { permissions, ...roleData } = req.body;
      const role = await storage.updateRole(id, roleData, permissions);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }
      res.json(role);
    } catch (error) {
      res.status(500).json({ error: "Failed to update role" });
    }
  });

  app.delete("/api/admin/roles/:id", requirePermission('admin_roles', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const role = await storage.getRole(id);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }
      if (role.isSystemRole) {
        return res.status(400).json({ error: "Cannot delete system role" });
      }
      await storage.deleteRole(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete role" });
    }
  });

  // ============= ADMIN: USERS API =============
  app.get("/api/admin/users", requirePermission('admin_users', 'canView'), async (_req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/admin/users/:id", requirePermission('admin_users', 'canView'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/admin/users", requirePermission('admin_users', 'canCreate'), async (req, res) => {
    try {
      const { password, ...userData } = req.body;
      if (!password) {
        return res.status(400).json({ error: "Password required" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const data = insertUserSchema.parse({ ...userData, passwordHash });
      const user = await storage.createUser(data);

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        console.error("Error creating user:", error);
        res.status(500).json({ error: "Failed to create user" });
      }
    }
  });

  app.patch("/api/admin/users/:id", requirePermission('admin_users', 'canEdit'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { password, ...userData } = req.body;

      let updateData: any = { ...userData };
      if (password) {
        updateData.passwordHash = await bcrypt.hash(password, 10);
      }

      const user = await storage.updateUser(id, updateData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.delete("/api/admin/users/:id", requirePermission('admin_users', 'canDelete'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteUser(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // ============= PERMISSION MODULES LIST =============
  app.get("/api/admin/permission-modules", requireAuth, (_req, res) => {
    res.json(PERMISSION_MODULES);
  });

  return httpServer;
}

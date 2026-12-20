/* eslint-disable @typescript-eslint/no-explicit-any */
// Data layer for the storefront and admin screens.
// Keeps the method names and response shapes of the original Express API
// (`{ data }`, `_id`, camelCase fields) so the ported screens work unchanged,
// but reads and writes Lovable Cloud directly. Access is enforced by row rules
// and database functions, never by this file.
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { contactMessageSchema } from "@/lib/contact.schema";
import { submitContactMessage } from "@/lib/contact.functions";
import { resolveAssetUrl } from "@/lib/legacy-assets";

export { resolveAssetUrl };

type Row = Record<string, any>;
type Params = Record<string, unknown>;

const HEX24 = /^[0-9a-fA-F]{24}$/;
const PAGE = 1000;
const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function fail(error: { message?: string; code?: string } | null | undefined, fallback = "Request failed."): never {
  if (error?.code === "23505") throw new ApiError("A record with this value already exists.", 409);
  if (error?.code === "42501") {
    throw new ApiError("Authentication required. Please sign in to the admin panel.", 401);
  }
  throw new ApiError(error?.message || fallback);
}

export function slugify(value: unknown): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function effectivePrice(p: { isOnSale: boolean; salePrice: number | null; price: number }): number {
  if (p.isOnSale && typeof p.salePrice === "number" && p.salePrice > 0 && p.salePrice < p.price) {
    return p.salePrice;
  }
  return p.price;
}

function mapCategory(row: Row) {
  const counts = Array.isArray(row["products"]) ? row["products"] : [];
  return {
    _id: row["id"],
    name: row["name"],
    slug: row["slug"],
    description: row["description"] ?? "",
    image: row["image"] ?? "",
    order: row["sort_order"] ?? 0,
    isActive: row["is_active"],
    productCount: Number(counts[0]?.count ?? 0),
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  };
}

function mapProduct(row: Row) {
  const cat = row["category"];
  const base = {
    _id: row["id"],
    id: row["id"],
    name: row["name"],
    slug: row["slug"],
    sku: row["sku"] ?? "",
    description: row["description"],
    price: Number(row["price"]),
    salePrice: row["sale_price"] === null || row["sale_price"] === undefined ? null : Number(row["sale_price"]),
    images: (row["images"] ?? []) as string[],
    category: cat
      ? { _id: cat.id, name: cat.name, slug: cat.slug }
      : row["category_name"]
        ? { _id: row["category_id"], name: row["category_name"] }
        : row["category_id"],
    stock: row["stock"],
    lowStockThreshold: row["low_stock_threshold"],
    sizes: (row["sizes"] ?? []) as string[],
    colors: (row["colors"] ?? []) as string[],
    material: row["material"] ?? "",
    isFeatured: row["is_featured"],
    isOnSale: row["is_on_sale"],
    isNewArrival: row["is_new_arrival"],
    isPopular: row["is_popular"],
    isActive: row["is_active"],
    salesCount: row["sales_count"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  };
  return { ...base, effectivePrice: effectivePrice(base) };
}

function mapOrder(row: Row) {
  return {
    _id: row["id"],
    orderRef: row["order_ref"],
    customer: row["customer"] ?? {},
    items: row["items"] ?? [],
    subtotal: Number(row["subtotal"]),
    deliveryFee: Number(row["delivery_fee"]),
    total: Number(row["total"]),
    status: row["status"],
    statusHistory: row["status_history"] ?? [],
    isSeen: row["is_seen"],
    archived: row["archived"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  };
}

function mapMessage(row: Row) {
  return {
    _id: row["id"],
    name: row["name"],
    phone: row["phone"],
    email: row["email"] ?? "",
    subject: row["subject"],
    message: row["message"],
    isRead: row["is_read"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  };
}

type PageResult = PromiseLike<{ data: Row[] | null; error: { message?: string; code?: string } | null }>;

/** Reads every matching row, page by page (the Data API caps each response). */
async function fetchAll(page: (from: number, to: number) => PageResult): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) fail(error);
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length === 0 || batch.length < PAGE) break;
  }
  return rows;
}

function parseBool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const n = value.toLowerCase().trim();
    if (["true", "1", "yes", "on"].includes(n)) return true;
    if (["false", "0", "no", "off"].includes(n)) return false;
  }
  return fallback;
}

function parseList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
      } catch {
        // fall through to comma split
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/** Text fields of a form (first value per key); `undefined` when the key is absent. */
function formFields(fd: FormData): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  fd.forEach((value, key) => {
    if (typeof value === "string" && out[key] === undefined) out[key] = value;
  });
  return out;
}

function formFiles(fd: FormData, key: string): File[] {
  return fd.getAll(key).filter((v): v is File => v instanceof File && v.size > 0);
}

async function uploadImage(file: File): Promise<string> {
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new ApiError("Only image files (JPG, PNG, WEBP, AVIF) are allowed.");
  if (file.size > 6 * 1024 * 1024) throw new ApiError("Each image must be 6 MB or smaller.");
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const name = `${Date.now()}-${token}.${ext}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(name, file, { contentType: file.type, cacheControl: "604800" });
  if (error) throw new ApiError(error.message || "Image upload failed.");
  return `/api/public/images/${name}`;
}

async function uploadImages(files: File[]): Promise<string[]> {
  if (files.length > 8) throw new ApiError("You can upload up to 8 images at once.");
  const urls: string[] = [];
  for (const file of files) urls.push(await uploadImage(file));
  return urls;
}

const PRODUCT_SELECT = "*, category:categories(id, name, slug)";

async function slugTaken(table: "products" | "categories", slug: string, exceptId?: string) {
  let q = supabase.from(table).select("id").eq("slug", slug).limit(1);
  if (exceptId) q = q.neq("id", exceptId);
  const { data, error } = await q;
  if (error) fail(error);
  return (data ?? []).length > 0;
}

async function categoryExists(id: string) {
  if (!id) return false;
  const { data, error } = await supabase.from("categories").select("id").eq("id", id).maybeSingle();
  if (error) fail(error);
  return Boolean(data);
}

async function loadProduct(id: string) {
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle();
  if (error) fail(error);
  if (!data) throw new ApiError("Product not found.", 404);
  return mapProduct(data);
}

function saleError(): never {
  throw new ApiError("Sale price must be greater than 0 and lower than the regular price.");
}

const SETTINGS_FIELDS = [
  "storeName",
  "tagline",
  "phone",
  "whatsapp",
  "email",
  "defaultWilaya",
  "deliveryNote",
  "addresses",
  "socialLinks",
  "deliveryFeeHome",
  "deliveryFeeOffice",
  "freeDeliveryThreshold",
  "announcementText",
  "communes",
  "heroBanners",
  "promoBanner",
] as const;
const SETTINGS_NUMERIC = ["deliveryFeeHome", "deliveryFeeOffice", "freeDeliveryThreshold"];

async function readSettings(): Promise<Row> {
  const { data, error } = await supabase.from("settings").select("data").eq("key", "primary").maybeSingle();
  if (error) fail(error);
  const value = data?.data;
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {};
}

export const api = {
  // ---------- Public storefront ----------
  getSettings: async () => ({ success: true, data: { key: "primary", ...(await readSettings()) } }),

  getCategories: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*, products(count)")
      .eq("is_active", true)
      .eq("products.is_active", true)
      .order("sort_order")
      .order("name");
    if (error) fail(error);
    return { success: true, data: (data ?? []).map(mapCategory) };
  },

  getProducts: async (params: Params = {}) => {
    const str = (k: string) => {
      const v = params[k];
      return v === undefined || v === null ? "" : String(v);
    };
    const pageNum = Math.max(1, parseInt(str("page") || "1", 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(str("limit") || "24", 10) || 24));
    const empty = {
      success: true,
      data: [] as ReturnType<typeof mapProduct>[],
      pagination: { page: 1, limit: limitNum, total: 0, totalPages: 0 },
    };

    let q = supabase.from("products").select(PRODUCT_SELECT, { count: "exact" }).eq("is_active", true);

    const category = str("category");
    if (category && category !== "all") {
      if (HEX24.test(category)) {
        q = q.eq("category_id", category.toLowerCase());
      } else {
        const { data: cat, error } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", category.toLowerCase())
          .maybeSingle();
        if (error) fail(error);
        if (!cat) return empty;
        q = q.eq("category_id", cat.id);
      }
    }

    // Characters that would break the filter syntax are dropped from the search text.
    const search = str("search")
      .trim()
      .replace(/[,()%*\\"]/g, " ")
      .trim();
    if (search) {
      const like = `%${search}%`;
      q = q.or(
        `name.ilike."${like}",description.ilike."${like}",material.ilike."${like}",sku.ilike."${like}"`,
      );
    }
    if (str("featured") === "true") q = q.eq("is_featured", true);
    if (str("sale") === "true") q = q.eq("is_on_sale", true);
    if (str("newArrival") === "true") q = q.eq("is_new_arrival", true);
    if (str("popular") === "true") q = q.eq("is_popular", true);
    if (str("inStock") === "true") q = q.gt("stock", 0);
    if (str("minPrice") !== "" && !Number.isNaN(Number(str("minPrice")))) q = q.gte("price", Number(str("minPrice")));
    if (str("maxPrice") !== "" && !Number.isNaN(Number(str("maxPrice")))) q = q.lte("price", Number(str("maxPrice")));

    switch (str("sort") || "newest") {
      case "price_asc":
        q = q.order("price", { ascending: true }).order("created_at", { ascending: false });
        break;
      case "price_desc":
        q = q.order("price", { ascending: false }).order("created_at", { ascending: false });
        break;
      case "popular":
        q = q
          .order("is_popular", { ascending: false })
          .order("sales_count", { ascending: false })
          .order("created_at", { ascending: false });
        break;
      case "oldest":
        q = q.order("created_at", { ascending: true });
        break;
      default:
        q = q.order("created_at", { ascending: false });
    }
    q = q.order("id");

    const from = (pageNum - 1) * limitNum;
    const { data, error, count } = await q.range(from, from + limitNum - 1);
    if (error) fail(error);
    const total = count ?? 0;
    return {
      success: true,
      data: (data ?? []).map(mapProduct),
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    };
  },

  getProduct: async (idOrSlug: string) => {
    const param = String(idOrSlug || "");
    let row: Row | null = null;
    if (HEX24.test(param)) {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("id", param.toLowerCase())
        .eq("is_active", true)
        .maybeSingle();
      if (error) fail(error);
      row = data;
    }
    if (!row) {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("slug", param.toLowerCase())
        .eq("is_active", true)
        .maybeSingle();
      if (error) fail(error);
      row = data;
    }
    if (!row) throw new ApiError("Product not found.", 404);

    const { data: related, error: relErr } = await supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("category_id", row["category_id"])
      .eq("is_active", true)
      .neq("id", row["id"])
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .limit(4);
    if (relErr) fail(relErr);
    return { success: true, data: mapProduct(row), related: (related ?? []).map(mapProduct) };
  },

  createOrder: async (payload: { customer: Row; items: Row[] }) => {
    const { data, error } = await supabase.rpc("place_order", {
      p_customer: payload?.customer ?? {},
      p_items: payload?.items ?? [],
    });
    if (error) fail(error, "We could not place your order. Please try again.");
    return {
      success: true,
      message: "Your order has been successfully submitted.",
      data: mapOrder(data as Row),
    };
  },

  trackOrder: async (ref: string) => {
    const { data, error } = await supabase.rpc("get_order_by_ref", { p_ref: String(ref || "") });
    if (error) fail(error);
    if (!data) throw new ApiError("Order reference not found.", 404);
    return { success: true, data: mapOrder(data as Row) };
  },

  submitContact: async (form: Row) => {
    const parsed = contactMessageSchema.safeParse(form);
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message || "Validation failed.");
    const res = await submitContactMessage({ data: parsed.data });
    if (!res.ok) throw new ApiError("We could not send your message. Please try again.", 500);
    return {
      success: true,
      message: "Thank you for reaching out. Our Jijel store team will contact you shortly.",
      data: { id: res.id },
    };
  },

  // ---------- Admin account ----------
  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    if (!data?.currentPassword) throw new ApiError("Current password is required.");
    if (!data?.newPassword || data.newPassword.length < 8) {
      throw new ApiError("New password must be at least 8 characters.");
    }
    const { data: userData } = await supabase.auth.getUser();
    const email = userData.user?.email;
    if (!email) throw new ApiError("Your session has expired. Please sign in again.", 401);
    const { error: checkErr } = await supabase.auth.signInWithPassword({
      email,
      password: data.currentPassword,
    });
    if (checkErr) throw new ApiError("Current password is incorrect.");
    const { error } = await supabase.auth.updateUser({ password: data.newPassword });
    if (error) throw new ApiError(error.message);
    return { success: true, message: "Password updated successfully." };
  },

  // ---------- Admin dashboard ----------
  getDashboardStats: async () => {
    const { data, error } = await supabase.rpc("admin_dashboard_stats");
    if (error) fail(error);
    const stats = (data ?? {}) as Row;
    return {
      success: true,
      data: {
        ...stats,
        lowStockProducts: ((stats["lowStockProducts"] ?? []) as Row[]).map(mapProduct),
        recentOrders: ((stats["recentOrders"] ?? []) as Row[]).map(mapOrder),
      },
    };
  },

  // ---------- Admin products ----------
  getAdminProducts: async (params: Params = {}) => {
    const category = params["category"] ? String(params["category"]) : "";
    const status = params["status"] ? String(params["status"]) : "";
    const stock = params["stock"] ? String(params["stock"]) : "";
    const search = params["search"] ? String(params["search"]).trim().toLowerCase() : "";

    const rows = await fetchAll((from, to) => {
      let q = supabase.from("products").select(PRODUCT_SELECT);
      if (category && category !== "all") q = q.eq("category_id", category);
      if (status === "active") q = q.eq("is_active", true);
      if (status === "inactive") q = q.eq("is_active", false);
      if (status === "sale") q = q.eq("is_on_sale", true);
      if (status === "featured") q = q.eq("is_featured", true);
      if (stock === "out") q = q.eq("stock", 0);
      return q.order("created_at", { ascending: false }).order("id").range(from, to);
    });

    let products = rows.map(mapProduct);
    if (stock === "low") {
      products = products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);
    }
    if (search) {
      products = products.filter((p) =>
        [p.name, p.sku, p.description].some((v) => String(v || "").toLowerCase().includes(search)),
      );
    }
    return { success: true, data: products };
  },

  createProduct: async (fd: FormData) => {
    const f = formFields(fd);
    const name = (f["name"] ?? "").trim();
    const description = (f["description"] ?? "").trim();
    if (!name) throw new ApiError("Product name is required.");
    if (!description) throw new ApiError("Product description is required.");
    const price = Number(f["price"]);
    if (f["price"] === undefined || f["price"] === "" || Number.isNaN(price) || price < 0) {
      throw new ApiError("Provide a valid price in DA.");
    }
    const categoryId = f["category"] ?? "";
    if (!(await categoryExists(categoryId))) throw new ApiError("Select a valid category.");

    const salePrice = f["salePrice"] !== undefined && f["salePrice"] !== "" ? Number(f["salePrice"]) : null;
    const onSale = parseBool(f["isOnSale"], false);
    if (onSale && (salePrice === null || Number.isNaN(salePrice) || salePrice <= 0 || salePrice >= price)) {
      saleError();
    }

    let slug = slugify(name);
    if (await slugTaken("products", slug)) slug = `${slug}-${Date.now().toString().slice(-5)}`;

    const uploaded = await uploadImages(formFiles(fd, "images"));
    const images = [...parseList(f["existingImages"]), ...uploaded];

    const { data, error } = await supabase
      .from("products")
      .insert({
        name,
        slug,
        sku: (f["sku"] ?? "").trim(),
        description,
        price,
        sale_price: onSale ? salePrice : null,
        images,
        category_id: categoryId,
        stock: Math.max(0, parseInt(f["stock"] ?? "0", 10) || 0),
        low_stock_threshold: Math.max(0, parseInt(f["lowStockThreshold"] ?? "5", 10) || 5),
        sizes: parseList(f["sizes"]),
        colors: parseList(f["colors"]),
        material: (f["material"] ?? "").trim(),
        is_featured: parseBool(f["isFeatured"], false),
        is_on_sale: onSale,
        is_new_arrival: parseBool(f["isNewArrival"], true),
        is_popular: parseBool(f["isPopular"], false),
        is_active: parseBool(f["isActive"], true),
      })
      .select("id")
      .single();
    if (error) fail(error);
    return { success: true, data: await loadProduct(data.id) };
  },

  updateProduct: async (id: string, fd: FormData) => {
    const { data: current, error: curErr } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    if (curErr) fail(curErr);
    if (!current) throw new ApiError("Product not found.", 404);

    const f = formFields(fd);
    const patch: TablesUpdate<"products"> = {};

    const nextName = (f["name"] ?? "").trim();
    if (nextName) {
      if (nextName !== current.name) {
        let slug = slugify(nextName);
        if (await slugTaken("products", slug, id)) slug = `${slug}-${Date.now().toString().slice(-5)}`;
        patch["slug"] = slug;
      }
      patch["name"] = nextName;
    }
    if (f["sku"] !== undefined) patch["sku"] = f["sku"].trim();
    if (f["description"] !== undefined && f["description"].trim()) patch["description"] = f["description"].trim();

    let price = Number(current.price);
    if (f["price"] !== undefined) {
      price = Number(f["price"]);
      if (f["price"] === "" || Number.isNaN(price) || price < 0) throw new ApiError("Provide a valid price in DA.");
      patch["price"] = price;
    }
    if (f["category"] !== undefined) {
      if (!(await categoryExists(f["category"]))) throw new ApiError("Select a valid category.");
      patch["category_id"] = f["category"];
    }
    if (f["stock"] !== undefined) patch["stock"] = Math.max(0, parseInt(f["stock"], 10) || 0);
    if (f["lowStockThreshold"] !== undefined) {
      patch["low_stock_threshold"] = Math.max(0, parseInt(f["lowStockThreshold"], 10) || 5);
    }
    if (f["sizes"] !== undefined) patch["sizes"] = parseList(f["sizes"]);
    if (f["colors"] !== undefined) patch["colors"] = parseList(f["colors"]);
    if (f["material"] !== undefined) patch["material"] = f["material"].trim();
    if (f["isFeatured"] !== undefined) patch["is_featured"] = parseBool(f["isFeatured"], current.is_featured);
    if (f["isNewArrival"] !== undefined) patch["is_new_arrival"] = parseBool(f["isNewArrival"], current.is_new_arrival);
    if (f["isPopular"] !== undefined) patch["is_popular"] = parseBool(f["isPopular"], current.is_popular);
    if (f["isActive"] !== undefined) patch["is_active"] = parseBool(f["isActive"], current.is_active);

    const nextOnSale = f["isOnSale"] !== undefined ? parseBool(f["isOnSale"], current.is_on_sale) : current.is_on_sale;
    const currentSale = current.sale_price === null ? null : Number(current.sale_price);
    const nextSalePrice = f["salePrice"] !== undefined ? (f["salePrice"] === "" ? null : Number(f["salePrice"])) : currentSale;
    if (nextOnSale) {
      if (nextSalePrice === null || Number.isNaN(nextSalePrice) || nextSalePrice <= 0 || nextSalePrice >= price) {
        saleError();
      }
      patch["is_on_sale"] = true;
      patch["sale_price"] = nextSalePrice;
    } else {
      patch["is_on_sale"] = false;
      patch["sale_price"] = null;
    }

    const uploaded = await uploadImages(formFiles(fd, "images"));
    if (f["existingImages"] !== undefined) {
      patch["images"] = [...parseList(f["existingImages"]), ...uploaded];
    } else if (uploaded.length > 0) {
      patch["images"] = [...(current.images ?? []), ...uploaded];
    }

    const { error } = await supabase.from("products").update(patch).eq("id", id);
    if (error) fail(error);
    return { success: true, data: await loadProduct(id) };
  },

  deleteProduct: async (id: string) => {
    const { data, error } = await supabase.from("products").delete().eq("id", id).select("id");
    if (error) fail(error);
    if (!data || data.length === 0) throw new ApiError("Product not found.", 404);
    return { success: true, message: "Product deleted successfully." };
  },

  // ---------- Admin categories ----------
  getAdminCategories: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*, products(count)")
      .order("sort_order")
      .order("name");
    if (error) fail(error);
    return { success: true, data: (data ?? []).map(mapCategory) };
  },

  createCategory: async (fd: FormData) => {
    const f = formFields(fd);
    const name = (f["name"] ?? "").trim();
    if (name.length < 2 || name.length > 60) throw new ApiError("Category name must be at least 2 characters.");
    const description = (f["description"] ?? "").trim();
    if (description.length > 300) throw new ApiError("Description must be 300 characters or fewer.");
    let slug = slugify(name);
    if (await slugTaken("categories", slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    const file = formFiles(fd, "image")[0];
    const image = file ? await uploadImage(file) : (f["image"] ?? "").trim();
    const { data, error } = await supabase
      .from("categories")
      .insert({
        name,
        slug,
        description,
        image,
        sort_order: Math.max(0, parseInt(f["order"] ?? "0", 10) || 0),
        is_active: parseBool(f["isActive"], true),
      })
      .select("*")
      .single();
    if (error) fail(error);
    return { success: true, data: mapCategory(data) };
  },

  updateCategory: async (id: string, fd: FormData) => {
    const { data: current, error: curErr } = await supabase.from("categories").select("*").eq("id", id).maybeSingle();
    if (curErr) fail(curErr);
    if (!current) throw new ApiError("Category not found.", 404);
    const f = formFields(fd);
    const name = (f["name"] ?? current.name).trim();
    if (name.length < 2 || name.length > 60) throw new ApiError("Category name must be at least 2 characters.");
    const description = (f["description"] ?? current.description).trim();
    if (description.length > 300) throw new ApiError("Description must be 300 characters or fewer.");
    const patch: TablesUpdate<"categories"> = {
      name,
      description,
      sort_order: f["order"] !== undefined ? Math.max(0, parseInt(f["order"], 10) || 0) : current.sort_order,
      is_active: f["isActive"] !== undefined ? parseBool(f["isActive"], current.is_active) : current.is_active,
    };
    if (name !== current.name) {
      let slug = slugify(name);
      if (await slugTaken("categories", slug, id)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
      patch["slug"] = slug;
    }
    const file = formFiles(fd, "image")[0];
    if (file) patch["image"] = await uploadImage(file);
    else if (f["image"] !== undefined) patch["image"] = f["image"].trim();

    const { data, error } = await supabase.from("categories").update(patch).eq("id", id).select("*").single();
    if (error) fail(error);
    return { success: true, data: mapCategory(data) };
  },

  deleteCategory: async (id: string) => {
    const { data: cat, error: catErr } = await supabase.from("categories").select("id, name").eq("id", id).maybeSingle();
    if (catErr) fail(catErr);
    if (!cat) throw new ApiError("Category not found.", 404);
    const { count, error: cntErr } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);
    if (cntErr) fail(cntErr);
    if ((count ?? 0) > 0) {
      throw new ApiError(
        `Cannot delete "${cat.name}" while ${count} product(s) belong to it. Reassign those products first.`,
      );
    }
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) fail(error);
    return { success: true, message: "Category deleted." };
  },

  // ---------- Admin orders ----------
  getAdminOrders: async (params: Params = {}) => {
    const status = params["status"] ? String(params["status"]) : "";
    const archived = params["archived"] === undefined ? "false" : String(params["archived"]);
    const search = params["search"] ? String(params["search"]).trim().toLowerCase() : "";
    const start = params["startDate"] ? new Date(String(params["startDate"])) : null;
    const end = params["endDate"] ? new Date(String(params["endDate"])) : null;
    if (end && !Number.isNaN(end.getTime())) end.setHours(23, 59, 59, 999);

    const rows = await fetchAll((from, to) => {
      let q = supabase.from("orders").select("*");
      if (archived === "true") q = q.eq("archived", true);
      else if (archived !== "all") q = q.eq("archived", false);
      if (status && status !== "all") q = q.eq("status", status);
      if (start && !Number.isNaN(start.getTime())) q = q.gte("created_at", start.toISOString());
      if (end && !Number.isNaN(end.getTime())) q = q.lte("created_at", end.toISOString());
      return q.order("created_at", { ascending: false }).order("id").range(from, to);
    });

    let orders = rows.map(mapOrder);
    if (search) {
      orders = orders.filter((o) => {
        const c = o.customer as Row;
        const hay = [o.orderRef, c["fullName"], c["phone"], c["commune"], ...(o.items as Row[]).map((i) => i["name"])];
        return hay.some((v) => String(v || "").toLowerCase().includes(search));
      });
    }

    const { count, error } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("is_seen", false)
      .eq("status", "Pending")
      .eq("archived", false);
    if (error) fail(error);
    return { success: true, data: orders, meta: { unseenCount: count ?? 0 } };
  },

  getAdminOrder: async (id: string) => {
    const { data, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
    if (error) fail(error);
    if (!data) throw new ApiError("Order not found.", 404);
    if (!data.is_seen) {
      const { error: seenErr } = await supabase.from("orders").update({ is_seen: true }).eq("id", id);
      if (seenErr) fail(seenErr);
      data.is_seen = true;
    }
    return { success: true, data: mapOrder(data) };
  },

  updateOrderStatus: async (id: string, status: string, note = "") => {
    const { data, error } = await supabase.rpc("admin_update_order_status", {
      p_id: id,
      p_status: status,
      p_note: note || "",
    });
    if (error) fail(error);
    return { success: true, data: mapOrder(data as Row) };
  },

  archiveOrder: async (id: string, archived: boolean) => {
    const { data, error } = await supabase
      .from("orders")
      .update({ archived: Boolean(archived), is_seen: true })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) fail(error);
    if (!data) throw new ApiError("Order not found.", 404);
    return { success: true, data: mapOrder(data) };
  },

  deleteOrder: async (id: string) => {
    const { data, error } = await supabase.from("orders").delete().eq("id", id).select("id");
    if (error) fail(error);
    if (!data || data.length === 0) throw new ApiError("Order not found.", 404);
    return { success: true, message: "Order permanently deleted." };
  },

  markAllOrdersSeen: async () => {
    const { error } = await supabase.from("orders").update({ is_seen: true }).eq("is_seen", false);
    if (error) fail(error);
    return { success: true, message: "All notifications marked as read." };
  },

  // ---------- Admin settings & messages ----------
  updateSettings: async (body: Row) => {
    const next: Row = { ...(await readSettings()) };
    for (const field of SETTINGS_FIELDS) {
      if (body?.[field] === undefined) continue;
      next[field] = SETTINGS_NUMERIC.includes(field) ? Math.max(0, Number(body[field]) || 0) : body[field];
    }
    const { data, error } = await supabase
      .from("settings")
      .upsert({ key: "primary", data: next }, { onConflict: "key" })
      .select("data")
      .single();
    if (error) fail(error);
    return {
      success: true,
      message: "Store settings updated successfully.",
      data: { key: "primary", ...(data.data as Row) },
    };
  },

  uploadBannerImage: async (fd: FormData) => {
    const file = formFiles(fd, "image")[0];
    if (!file) throw new ApiError("No image file provided.");
    return { success: true, url: await uploadImage(file) };
  },

  getContactMessages: async () => {
    const rows = await fetchAll((from, to) =>
      supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );
    return { success: true, data: rows.map(mapMessage) };
  },

  markMessageRead: async (id: string) => {
    const { data, error } = await supabase
      .from("contact_messages")
      .update({ is_read: true })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) fail(error);
    if (!data) throw new ApiError("Message not found.", 404);
    return { success: true, data: mapMessage(data) };
  },
};

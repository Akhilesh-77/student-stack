import "server-only";
import fs from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getLocalDb } from "@/lib/local-db";
import { hashPassword, verifyPassword } from "@/lib/password";
import type {
  AppNotification,
  AppRole,
  AvailabilityStatus,
  Category,
  Conversation,
  ExchangeRequest,
  Listing,
  ListingImage,
  Message,
  PlatformImpactMetrics,
  Profile,
  PublicProfile,
  Report,
  ReportStatus,
  Review,
} from "@/types/database";
import type { ExchangeType, ItemCondition } from "@/lib/utils";

export function isSupabaseBackendActive(): boolean {
  return Boolean(createAdminClient());
}

// ============================================================================
// AUTHENTICATION & PROFILES
// ============================================================================

export async function verifyDemoCredentials(
  identifier: string,
  password: string
): Promise<{
  userId?: string;
  error?: string;
}> {
  const clean = identifier.trim().toLowerCase();
  const admin = createAdminClient();

  if (admin) {
    // Verify against Supabase demo_credentials via pgcrypto or stored hash
    const { data: cred } = await admin
      .from("demo_credentials")
      .select("user_id, email, password_hash")
      .or(`email.eq.${clean},username.eq.${clean}`)
      .maybeSingle();

    if (!cred) {
      return {
        error:
          "Account not found. Public registration is disabled — use one of the predefined demo accounts.",
      };
    }

    // Support both scrypt ("salt:hex") and pgcrypto bcrypt via RPC if present
    let valid = false;
    if (cred.password_hash.includes(":")) {
      valid = verifyPassword(password, cred.password_hash);
    } else {
      const { data: ok } = await admin.rpc("verify_demo_password", {
        p_identifier: clean,
        p_password: password,
      });
      valid = Boolean(ok);
    }

    if (!valid) {
      return { error: "Invalid email/username or password." };
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("is_suspended")
      .eq("id", cred.user_id)
      .maybeSingle();

    if (profile?.is_suspended) {
      return { error: "This demo account is currently suspended by Admin." };
    }

    return { userId: cred.user_id };
  }

  // Local SQLite backend
  const db = getLocalDb();
  const cred = db
    .prepare(
      "select user_id, password_hash from demo_credentials where lower(email) = ? or lower(username) = ?"
    )
    .get(clean, clean) as { user_id: string; password_hash: string } | undefined;

  if (!cred) {
    return {
      error:
        "Account not found. Public registration is disabled — use one of the predefined demo accounts.",
    };
  }

  if (!verifyPassword(password, cred.password_hash)) {
    return { error: "Invalid email/username or password." };
  }

  const profile = db
    .prepare("select is_suspended from profiles where id = ?")
    .get(cred.user_id) as { is_suspended: number } | undefined;

  if (profile?.is_suspended) {
    return {
      error: "This demonstration account has been suspended by an administrator.",
    };
  }

  return { userId: cred.user_id };
}

export async function getAuthContextByUserId(userId: string): Promise<{
  userId: string;
  email: string;
  profile: Profile;
  roles: AppRole[];
  isAdmin: boolean;
} | null> {
  const admin = createAdminClient();
  if (admin) {
    const [{ data: profile }, { data: rolesRows }] = await Promise.all([
      admin.from("profiles").select("*").eq("id", userId).maybeSingle(),
      admin.from("user_roles").select("role").eq("user_id", userId),
    ]);
    if (!profile) return null;
    const roles = (rolesRows?.map((r) => r.role) ?? ["student"]) as AppRole[];
    return {
      userId,
      email: profile.college_email,
      profile: profile as Profile,
      roles,
      isAdmin: roles.includes("admin"),
    };
  }

  const db = getLocalDb();
  const row = db
    .prepare("select * from profiles where id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) return null;

  const roleRows = db
    .prepare("select role from user_roles where user_id = ?")
    .all(userId) as Array<{ role: AppRole }>;
  const roles = roleRows.length > 0 ? roleRows.map((r) => r.role) : (["student"] as AppRole[]);

  const profile: Profile = {
    id: String(row.id),
    full_name: String(row.full_name),
    college_email: String(row.college_email),
    avatar_url: (row.avatar_url as string | null) ?? null,
    department: (row.department as string | null) ?? null,
    academic_year: (row.academic_year as number | null) ?? null,
    semester: (row.semester as number | null) ?? null,
    contact_preference:
      (row.contact_preference as "in_app" | "email_and_in_app") ?? "in_app",
    bio: (row.bio as string | null) ?? null,
    is_onboarded: Boolean(row.is_onboarded),
    is_suspended: Boolean(row.is_suspended),
    suspension_reason: (row.suspension_reason as string | null) ?? null,
    is_demo: Boolean(row.is_demo),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };

  return {
    userId,
    email: profile.college_email,
    profile,
    roles,
    isAdmin: roles.includes("admin"),
  };
}

export async function updateDemoPassword(userId: string, newPassword: string) {
  const newHash = hashPassword(newPassword);
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("demo_credentials")
      .update({ password_hash: newHash })
      .eq("user_id", userId);
    if (error) return { error: error.message };
    return {};
  }

  const db = getLocalDb();
  db.prepare("update demo_credentials set password_hash = ? where user_id = ?").run(
    newHash,
    userId
  );
  return {};
}

// ============================================================================
// CATEGORIES
// ============================================================================

export async function listCategories(includeHidden = false): Promise<Category[]> {
  await connection();
  const admin = createAdminClient();
  if (admin) {
    let q = admin.from("categories").select("*").order("sort_order", { ascending: true });
    if (!includeHidden) q = q.eq("is_active", true);
    const { data } = await q;
    return (data ?? []) as Category[];
  }

  const db = getLocalDb();
  const rows = db
    .prepare(
      includeHidden
        ? "select * from categories order by sort_order asc"
        : "select * from categories where is_active = 1 order by sort_order asc"
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: (r.description as string | null) ?? null,
    icon_name: String(r.icon_name),
    accent_color: String(r.accent_color),
    sort_order: Number(r.sort_order),
    is_active: Boolean(r.is_active),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

// ============================================================================
// HYDRATION HELPERS (SQLITE)
// ============================================================================

function mapPublicProfile(row: Record<string, unknown> | undefined): PublicProfile | null {
  if (!row) return null;
  return {
    id: String(row.id),
    full_name: String(row.full_name),
    avatar_url: (row.avatar_url as string | null) ?? null,
    department: (row.department as string | null) ?? null,
    academic_year: (row.academic_year as number | null) ?? null,
    semester: (row.semester as number | null) ?? null,
    bio: (row.bio as string | null) ?? null,
    is_demo: Boolean(row.is_demo),
    created_at: String(row.created_at),
  };
}

function hydrateLocalListings(rows: Array<Record<string, unknown>>): Listing[] {
  if (rows.length === 0) return [];
  const db = getLocalDb();
  const catRows = db.prepare("select * from categories").all() as Array<Record<string, unknown>>;
  const catMap = new Map<string, Category>();
  for (const c of catRows) {
    catMap.set(String(c.id), {
      id: String(c.id),
      name: String(c.name),
      slug: String(c.slug),
      description: (c.description as string | null) ?? null,
      icon_name: String(c.icon_name),
      accent_color: String(c.accent_color),
      sort_order: Number(c.sort_order),
      is_active: Boolean(c.is_active),
      created_at: String(c.created_at),
      updated_at: String(c.updated_at),
    });
  }

  const profRows = db.prepare("select * from profiles").all() as Array<Record<string, unknown>>;
  const profMap = new Map<string, PublicProfile>();
  for (const p of profRows) {
    const mapped = mapPublicProfile(p);
    if (mapped) profMap.set(mapped.id, mapped);
  }

  const imgStmt = db.prepare(
    "select * from listing_images where listing_id = ? order by sort_order asc"
  );

  return rows.map((r) => {
    const imgs = (imgStmt.all(String(r.id)) as Array<Record<string, unknown>>).map(
      (i) => ({
        id: String(i.id),
        listing_id: String(i.listing_id),
        storage_path: String(i.storage_path),
        public_url: String(i.public_url),
        sort_order: Number(i.sort_order),
        created_at: String(i.created_at),
      })
    );
    return {
      id: String(r.id),
      owner_id: String(r.owner_id),
      category_id: String(r.category_id),
      subcategory: (r.subcategory as string | null) ?? null,
      title: String(r.title),
      description: String(r.description),
      exchange_type: r.exchange_type as ExchangeType,
      price: r.price !== null && r.price !== undefined ? Number(r.price) : null,
      rental_price:
        r.rental_price !== null && r.rental_price !== undefined
          ? Number(r.rental_price)
          : null,
      rental_duration: (r.rental_duration as string | null) ?? null,
      condition: r.condition as ItemCondition,
      quantity: Number(r.quantity),
      availability_status: r.availability_status as AvailabilityStatus,
      department: (r.department as string | null) ?? null,
      semester:
        r.semester !== null && r.semester !== undefined ? Number(r.semester) : null,
      preferred_location: String(r.preferred_location),
      additional_instructions: (r.additional_instructions as string | null) ?? null,
      exchange_wishlist: (r.exchange_wishlist as string | null) ?? null,
      views_count: Number(r.views_count),
      is_demo: Boolean(r.is_demo),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      category: catMap.get(String(r.category_id)) ?? null,
      owner: profMap.get(String(r.owner_id)) ?? null,
      images: imgs,
    };
  });
}

// ============================================================================
// LISTINGS, SEARCH & RECOMMENDATIONS
// ============================================================================

export interface ExploreQueryInput {
  q?: string;
  exchange_type?: ExchangeType | "";
  category?: string;
  condition?: ItemCondition | "";
  minPrice?: number;
  maxPrice?: number;
  availability?: "available" | "all";
  department?: string;
  sort?: "latest" | "oldest" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
}

export async function listExploreListings(filters: ExploreQueryInput = {}) {
  await connection();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(24, Math.max(6, filters.pageSize ?? 12));
  const admin = createAdminClient();

  if (admin) {
    let categoryId: string | null = null;
    if (filters.category) {
      const { data: cat } = await admin
        .from("categories")
        .select("id")
        .eq("slug", filters.category)
        .maybeSingle();
      if (!cat) return { listings: [] as Listing[], total: 0, page, pageSize };
      categoryId = cat.id;
    }

    let query = admin
      .from("listings")
      .select(
        "*, category:categories(id, name, slug, icon_name, accent_color), owner:profiles!listings_owner_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at), images:listing_images(*)",
        { count: "exact" }
      );

    if (filters.availability === "all") {
      query = query.in("availability_status", ["available", "reserved", "completed"]);
    } else {
      query = query.eq("availability_status", "available");
    }

    if (filters.exchange_type) query = query.eq("exchange_type", filters.exchange_type);
    if (categoryId) query = query.eq("category_id", categoryId);
    if (filters.condition) query = query.eq("condition", filters.condition);
    if (filters.department) query = query.eq("department", filters.department);
    if (typeof filters.minPrice === "number") query = query.gte("price", filters.minPrice);
    if (typeof filters.maxPrice === "number") query = query.lte("price", filters.maxPrice);
    if (filters.q?.trim()) {
      const safe = filters.q.trim().replace(/[,%()]/g, " ");
      query = query.or(
        `title.ilike.%${safe}%,description.ilike.%${safe}%,subcategory.ilike.%${safe}%,department.ilike.%${safe}%,preferred_location.ilike.%${safe}%`
      );
    }

    switch (filters.sort) {
      case "oldest":
        query = query.order("created_at", { ascending: true });
        break;
      case "price_asc":
        query = query.order("price", { ascending: true, nullsFirst: true });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false, nullsFirst: false });
        break;
      default:
        query = query.order("created_at", { ascending: false });
    }

    const from = (page - 1) * pageSize;
    const { data, count } = await query.range(from, from + pageSize - 1);
    const listings = ((data ?? []) as Listing[]).map((item) => ({
      ...item,
      images: [...(item.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    }));
    return { listings, total: count ?? listings.length, page, pageSize };
  }

  // Local SQLite filtering
  const db = getLocalDb();
  const where: string[] = [];
  const params: Array<string | number> = [];

  if (filters.availability === "all") {
    where.push("l.availability_status in ('available','reserved','completed')");
  } else {
    where.push("l.availability_status = 'available'");
  }

  if (filters.exchange_type) {
    where.push("l.exchange_type = ?");
    params.push(filters.exchange_type);
  }
  if (filters.category) {
    where.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.condition) {
    where.push("l.condition = ?");
    params.push(filters.condition);
  }
  if (filters.department) {
    where.push("l.department = ?");
    params.push(filters.department);
  }
  if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
    where.push("coalesce(l.price, l.rental_price, 0) >= ?");
    params.push(filters.minPrice);
  }
  if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
    where.push("coalesce(l.price, l.rental_price, 0) <= ?");
    params.push(filters.maxPrice);
  }
  if (filters.q?.trim()) {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    where.push(
      "(lower(l.title) like ? or lower(l.description) like ? or lower(coalesce(l.subcategory,'')) like ? or lower(coalesce(l.department,'')) like ? or lower(l.preferred_location) like ? or lower(c.name) like ?)"
    );
    params.push(like, like, like, like, like, like);
  }

  const whereSql = where.length > 0 ? `where ${where.join(" and ")}` : "";
  let orderSql = "order by l.created_at desc";
  if (filters.sort === "oldest") orderSql = "order by l.created_at asc";
  if (filters.sort === "price_asc") {
    orderSql = "order by coalesce(l.price, l.rental_price, 0) asc, l.created_at desc";
  }
  if (filters.sort === "price_desc") {
    orderSql = "order by coalesce(l.price, l.rental_price, -1) desc, l.created_at desc";
  }

  const totalRow = db
    .prepare(
      `select count(*) as cnt from listings l join categories c on c.id = l.category_id ${whereSql}`
    )
    .get(...params) as { cnt: number };

  const offset = (page - 1) * pageSize;
  const rows = db
    .prepare(
      `select l.* from listings l join categories c on c.id = l.category_id ${whereSql} ${orderSql} limit ? offset ?`
    )
    .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

  return {
    listings: hydrateLocalListings(rows),
    total: totalRow.cnt,
    page,
    pageSize,
  };
}

export async function getListingDetail(
  id: string,
  incrementViewForNonOwnerId?: string | null
): Promise<{
  listing: Listing | null;
  ownerRating: { average: number | null; count: number };
}> {
  await connection();
  const admin = createAdminClient();
  if (admin) {
    const { data } = await admin
      .from("listings")
      .select(
        "*, category:categories(*), owner:profiles!listings_owner_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at), images:listing_images(*)"
      )
      .eq("id", id)
      .maybeSingle();

    if (!data) return { listing: null, ownerRating: { average: null, count: 0 } };
    const listing = data as Listing;
    listing.images = [...(listing.images ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    );

    if (incrementViewForNonOwnerId !== listing.owner_id) {
      await admin
        .from("listings")
        .update({ views_count: (listing.views_count ?? 0) + 1 })
        .eq("id", id);
    }

    const { data: reviewRows } = await admin
      .from("reviews")
      .select("rating")
      .eq("reviewee_id", listing.owner_id);
    const ratings = (reviewRows ?? []).map((r) => Number(r.rating));
    const average =
      ratings.length > 0
        ? Number((ratings.reduce((s, r) => s + r, 0) / ratings.length).toFixed(1))
        : null;
    return { listing, ownerRating: { average, count: ratings.length } };
  }

  const db = getLocalDb();
  const row = db
    .prepare("select * from listings where id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return { listing: null, ownerRating: { average: null, count: 0 } };

  if (incrementViewForNonOwnerId !== String(row.owner_id)) {
    db.prepare("update listings set views_count = views_count + 1 where id = ?").run(
      id
    );
    row.views_count = Number(row.views_count) + 1;
  }

  const listing = hydrateLocalListings([row])[0];
  const revRow = db
    .prepare(
      "select avg(rating) as avg_rating, count(*) as cnt from reviews where reviewee_id = ?"
    )
    .get(listing.owner_id) as { avg_rating: number | null; cnt: number };

  return {
    listing,
    ownerRating: {
      average: revRow.avg_rating !== null ? Number(revRow.avg_rating.toFixed(1)) : null,
      count: revRow.cnt,
    },
  };
}

export async function listUserListings(userId: string): Promise<{
  listings: Listing[];
  requestStats: Record<string, { total: number; pending: number }>;
}> {
  const admin = createAdminClient();
  if (admin) {
    const [{ data: rows }, { data: reqRows }] = await Promise.all([
      admin
        .from("listings")
        .select("*, category:categories(*), images:listing_images(*)")
        .eq("owner_id", userId)
        .order("created_at", { ascending: false }),
      admin.from("requests").select("listing_id, status").eq("owner_id", userId),
    ]);
    const stats: Record<string, { total: number; pending: number }> = {};
    for (const r of reqRows ?? []) {
      const lid = r.listing_id as string;
      stats[lid] ??= { total: 0, pending: 0 };
      stats[lid].total += 1;
      if (r.status === "pending") stats[lid].pending += 1;
    }
    return { listings: (rows ?? []) as Listing[], requestStats: stats };
  }

  const db = getLocalDb();
  const rows = db
    .prepare("select * from listings where owner_id = ? order by created_at desc")
    .all(userId) as Array<Record<string, unknown>>;
  const reqRows = db
    .prepare("select listing_id, status from requests where owner_id = ?")
    .all(userId) as Array<{ listing_id: string; status: string }>;

  const stats: Record<string, { total: number; pending: number }> = {};
  for (const r of reqRows) {
    stats[r.listing_id] ??= { total: 0, pending: 0 };
    stats[r.listing_id].total += 1;
    if (r.status === "pending") stats[r.listing_id].pending += 1;
  }

  return { listings: hydrateLocalListings(rows), requestStats: stats };
}

export async function getHomepageSections() {
  await connection();
  const categories = await listCategories(false);
  const [recentRes, borrowRes, rentRes, donatedRes, booksRes, electronicsRes] =
    await Promise.all([
      listExploreListings({ sort: "latest", pageSize: 8 }),
      listExploreListings({ exchange_type: "BORROW", pageSize: 4 }),
      listExploreListings({ exchange_type: "RENT", pageSize: 4 }),
      listExploreListings({ exchange_type: "DONATE", pageSize: 4 }),
      listExploreListings({ category: "books-and-notes", pageSize: 4 }),
      listExploreListings({ category: "electronics", pageSize: 4 }),
    ]);

  // Popular sorted by views_count
  const admin = createAdminClient();
  let popular: Listing[] = [];
  if (admin) {
    const { data } = await admin
      .from("listings")
      .select(
        "*, category:categories(*), owner:profiles!listings_owner_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at), images:listing_images(*)"
      )
      .eq("availability_status", "available")
      .order("views_count", { ascending: false })
      .limit(4);
    popular = (data ?? []) as Listing[];
  } else {
    const db = getLocalDb();
    const rows = db
      .prepare(
        "select * from listings where availability_status = 'available' order by views_count desc limit 4"
      )
      .all() as Array<Record<string, unknown>>;
    popular = hydrateLocalListings(rows);
  }

  const metrics = await getImpactMetrics();

  return {
    categories,
    recent: recentRes.listings,
    popular,
    borrow: borrowRes.listings,
    rent: rentRes.listings,
    books: booksRes.listings,
    electronics: electronicsRes.listings,
    donated: donatedRes.listings,
    metrics,
  };
}

export async function getImpactMetrics(): Promise<PlatformImpactMetrics> {
  await connection();
  const admin = createAdminClient();
  if (admin) {
    const { data } = await admin.rpc("get_platform_impact_metrics");
    if (data) return data as PlatformImpactMetrics;
  }

  const db = getLocalDb();
  const completedExchanges = (
    db.prepare("select count(*) as cnt from requests where status = 'completed'").get() as {
      cnt: number;
    }
  ).cnt;
  const itemsReused = (
    db
      .prepare(
        "select count(distinct listing_id) as cnt from requests where status = 'completed'"
      )
      .get() as { cnt: number }
  ).cnt;
  const itemsDonated = (
    db
      .prepare(
        "select count(*) as cnt from requests where status = 'completed' and request_type = 'DONATE'"
      )
      .get() as { cnt: number }
  ).cnt;
  const itemsRentedOrBorrowed = (
    db
      .prepare(
        "select count(*) as cnt from requests where status = 'completed' and request_type in ('RENT','BORROW')"
      )
      .get() as { cnt: number }
  ).cnt;
  const electronicsRecirculated = (
    db
      .prepare(
        `select count(*) as cnt
         from requests r
         join listings l on l.id = r.listing_id
         join categories c on c.id = l.category_id
         where r.status = 'completed'
           and c.slug in ('electronics','calculators','lab-equipment','electronic-components','project-kits','computer-accessories')`
      )
      .get() as { cnt: number }
  ).cnt;
  const activeListings = (
    db
      .prepare(
        "select count(*) as cnt from listings where availability_status = 'available'"
      )
      .get() as { cnt: number }
  ).cnt;
  const verifiedStudents = (
    db.prepare("select count(*) as cnt from profiles where is_suspended = 0").get() as {
      cnt: number;
    }
  ).cnt;

  return {
    completed_exchanges: completedExchanges,
    items_reused: itemsReused,
    items_donated: itemsDonated,
    items_rented_or_borrowed: itemsRentedOrBorrowed,
    electronic_items_recirculated: electronicsRecirculated,
    active_listings: activeListings,
    verified_students: verifiedStudents,
  };
}

// ============================================================================
// LISTING MUTATIONS & IMAGE STORAGE
// ============================================================================

async function saveImageFiles(
  ownerId: string,
  listingId: string,
  files: File[],
  startOrder: number
): Promise<Array<{ storage_path: string; public_url: string; sort_order: number }>> {
  const admin = createAdminClient();
  const saved: Array<{ storage_path: string; public_url: string; sort_order: number }> = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext =
      file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const filename = `${crypto.randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    if (admin) {
      const storagePath = `${ownerId}/${listingId}/${filename}`;
      const { error } = await admin.storage
        .from("listing-images")
        .upload(storagePath, bytes, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      const { data: pub } = admin.storage
        .from("listing-images")
        .getPublicUrl(storagePath);
      saved.push({
        storage_path: storagePath,
        public_url: pub.publicUrl,
        sort_order: startOrder + i,
      });
    } else {
      const relDir = path.join("uploads", ownerId, listingId);
      const absDir = path.join(process.cwd(), "public", relDir);
      fs.mkdirSync(absDir, { recursive: true });
      fs.writeFileSync(path.join(absDir, filename), bytes);
      const publicUrl = `/${relDir.replace(/\\/g, "/")}/${filename}`;
      saved.push({
        storage_path: publicUrl,
        public_url: publicUrl,
        sort_order: startOrder + i,
      });
    }
  }

  return saved;
}

export async function createListingRecord(
  ownerId: string,
  input: {
    category_id: string;
    subcategory: string | null;
    title: string;
    description: string;
    exchange_type: ExchangeType;
    price: number | null;
    rental_price: number | null;
    rental_duration: string | null;
    condition: ItemCondition;
    quantity: number;
    department: string | null;
    semester: number | null;
    preferred_location: string;
    additional_instructions: string | null;
    exchange_wishlist: string | null;
  },
  files: File[]
): Promise<{ listingId?: string; error?: string }> {
  const listingId = crypto.randomUUID();
  const admin = createAdminClient();

  if (admin) {
    const { error } = await admin.from("listings").insert({
      id: listingId,
      owner_id: ownerId,
      ...input,
      availability_status: "available",
      is_demo: true,
    });
    if (error) return { error: error.message };

    if (files.length > 0) {
      try {
        const imgs = await saveImageFiles(ownerId, listingId, files, 0);
        await admin
          .from("listing_images")
          .insert(imgs.map((img) => ({ listing_id: listingId, ...img })));
      } catch (err) {
        await admin.from("listings").delete().eq("id", listingId);
        return { error: err instanceof Error ? err.message : "Image upload failed." };
      }
    }
    return { listingId };
  }

  const db = getLocalDb();
  const now = new Date().toISOString();
  db.prepare(`
    insert into listings (
      id, owner_id, category_id, subcategory, title, description, exchange_type,
      price, rental_price, rental_duration, condition, quantity, availability_status,
      department, semester, preferred_location, additional_instructions, exchange_wishlist,
      views_count, is_demo, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?, ?, ?, ?, 0, 0, ?, ?)
  `).run(
    listingId,
    ownerId,
    input.category_id,
    input.subcategory,
    input.title,
    input.description,
    input.exchange_type,
    input.price,
    input.rental_price,
    input.rental_duration,
    input.condition,
    input.quantity,
    input.department,
    input.semester,
    input.preferred_location,
    input.additional_instructions,
    input.exchange_wishlist,
    now,
    now
  );

  if (files.length > 0) {
    try {
      const imgs = await saveImageFiles(ownerId, listingId, files, 0);
      const stmt = db.prepare(
        "insert into listing_images (id, listing_id, storage_path, public_url, sort_order, created_at) values (?, ?, ?, ?, ?, ?)"
      );
      for (const img of imgs) {
        stmt.run(
          crypto.randomUUID(),
          listingId,
          img.storage_path,
          img.public_url,
          img.sort_order,
          now
        );
      }
    } catch (err) {
      db.prepare("delete from listings where id = ?").run(listingId);
      return { error: err instanceof Error ? err.message : "Image upload failed." };
    }
  }

  return { listingId };
}

export async function updateListingRecord(
  listingId: string,
  ownerId: string,
  input: {
    category_id: string;
    subcategory: string | null;
    title: string;
    description: string;
    exchange_type: ExchangeType;
    price: number | null;
    rental_price: number | null;
    rental_duration: string | null;
    condition: ItemCondition;
    quantity: number;
    availability_status: AvailabilityStatus;
    department: string | null;
    semester: number | null;
    preferred_location: string;
    additional_instructions: string | null;
    exchange_wishlist: string | null;
  },
  newFiles: File[],
  removeImageIds: string[]
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: existing } = await admin
      .from("listings")
      .select("id, owner_id, images:listing_images(id, storage_path, sort_order)")
      .eq("id", listingId)
      .maybeSingle();

    if (!existing || existing.owner_id !== ownerId) {
      return { error: "Unauthorized to edit this listing." };
    }

    const { error } = await admin
      .from("listings")
      .update(input)
      .eq("id", listingId)
      .eq("owner_id", ownerId);
    if (error) return { error: error.message };

    const currImgs = (existing.images ?? []) as ListingImage[];
    if (removeImageIds.length > 0) {
      const toDel = currImgs.filter((i) => removeImageIds.includes(i.id));
      if (toDel.length > 0) {
        await admin.storage
          .from("listing-images")
          .remove(toDel.map((i) => i.storage_path));
        await admin
          .from("listing_images")
          .delete()
          .in("id", toDel.map((i) => i.id));
      }
    }
    if (newFiles.length > 0) {
      const nextSort = currImgs.reduce((m, i) => Math.max(m, i.sort_order), -1) + 1;
      const imgs = await saveImageFiles(ownerId, listingId, newFiles, nextSort);
      await admin
        .from("listing_images")
        .insert(imgs.map((img) => ({ listing_id: listingId, ...img })));
    }
    return {};
  }

  const db = getLocalDb();
  const existing = db
    .prepare("select id, owner_id from listings where id = ?")
    .get(listingId) as { id: string; owner_id: string } | undefined;

  if (!existing || existing.owner_id !== ownerId) {
    return { error: "Unauthorized to edit this listing." };
  }

  const now = new Date().toISOString();
  db.prepare(`
    update listings set
      category_id = ?, subcategory = ?, title = ?, description = ?, exchange_type = ?,
      price = ?, rental_price = ?, rental_duration = ?, condition = ?, quantity = ?,
      availability_status = ?, department = ?, semester = ?, preferred_location = ?,
      additional_instructions = ?, exchange_wishlist = ?, updated_at = ?
    where id = ? and owner_id = ?
  `).run(
    input.category_id,
    input.subcategory,
    input.title,
    input.description,
    input.exchange_type,
    input.price,
    input.rental_price,
    input.rental_duration,
    input.condition,
    input.quantity,
    input.availability_status,
    input.department,
    input.semester,
    input.preferred_location,
    input.additional_instructions,
    input.exchange_wishlist,
    now,
    listingId,
    ownerId
  );

  if (removeImageIds.length > 0) {
    const placeholders = removeImageIds.map(() => "?").join(",");
    db.prepare(
      `delete from listing_images where listing_id = ? and id in (${placeholders})`
    ).run(listingId, ...removeImageIds);
  }

  if (newFiles.length > 0) {
    const maxRow = db
      .prepare("select max(sort_order) as m from listing_images where listing_id = ?")
      .get(listingId) as { m: number | null };
    const nextSort = (maxRow.m ?? -1) + 1;
    const imgs = await saveImageFiles(ownerId, listingId, newFiles, nextSort);
    const stmt = db.prepare(
      "insert into listing_images (id, listing_id, storage_path, public_url, sort_order, created_at) values (?, ?, ?, ?, ?, ?)"
    );
    for (const img of imgs) {
      stmt.run(
        crypto.randomUUID(),
        listingId,
        img.storage_path,
        img.public_url,
        img.sort_order,
        now
      );
    }
  }

  return {};
}

export async function updateListingStatusRecord(
  listingId: string,
  ownerId: string,
  status: AvailabilityStatus
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("listings")
      .update({ availability_status: status })
      .eq("id", listingId)
      .eq("owner_id", ownerId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  const info = db
    .prepare(
      "update listings set availability_status = ?, updated_at = ? where id = ? and owner_id = ?"
    )
    .run(status, new Date().toISOString(), listingId, ownerId);
  if (info.changes === 0) return { error: "Listing not found or unauthorized." };
  return {};
}

export async function deleteListingRecord(
  listingId: string,
  ownerId: string
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: existing } = await admin
      .from("listings")
      .select("id, owner_id, images:listing_images(storage_path)")
      .eq("id", listingId)
      .maybeSingle();
    if (!existing || existing.owner_id !== ownerId) {
      return { error: "Listing not found or unauthorized." };
    }
    const paths = ((existing.images ?? []) as Array<{ storage_path: string }>).map(
      (i) => i.storage_path
    );
    if (paths.length > 0) await admin.storage.from("listing-images").remove(paths);
    const { error } = await admin
      .from("listings")
      .delete()
      .eq("id", listingId)
      .eq("owner_id", ownerId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  const info = db
    .prepare("delete from listings where id = ? and owner_id = ?")
    .run(listingId, ownerId);
  if (info.changes === 0) return { error: "Listing not found or unauthorized." };
  return {};
}

// ============================================================================
// SAVED LISTINGS, SEARCH HISTORY & RECOMMENDATIONS
// ============================================================================

export async function getSavedListingIds(userId: string): Promise<string[]> {
  const admin = createAdminClient();
  if (admin) {
    const { data } = await admin
      .from("saved_listings")
      .select("listing_id")
      .eq("user_id", userId);
    return (data ?? []).map((r) => String(r.listing_id));
  }

  const db = getLocalDb();
  const rows = db
    .prepare("select listing_id from saved_listings where user_id = ?")
    .all(userId) as Array<{ listing_id: string }>;
  return rows.map((r) => r.listing_id);
}

export async function listSavedListings(userId: string): Promise<Listing[]> {
  const admin = createAdminClient();
  if (admin) {
    const { data } = await admin
      .from("saved_listings")
      .select(
        "listing:listings(*, category:categories(*), owner:profiles!listings_owner_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at), images:listing_images(*))"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? [])
      .map((r) => r.listing as unknown as Listing | null)
      .filter((l): l is Listing => Boolean(l));
  }

  const db = getLocalDb();
  const rows = db
    .prepare(
      `select l.* from saved_listings s
       join listings l on l.id = s.listing_id
       where s.user_id = ?
       order by s.created_at desc`
    )
    .all(userId) as Array<Record<string, unknown>>;
  return hydrateLocalListings(rows);
}

export async function toggleSaveListingRecord(
  userId: string,
  listingId: string
): Promise<{ saved?: boolean; error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: existing } = await admin
      .from("saved_listings")
      .select("id")
      .eq("user_id", userId)
      .eq("listing_id", listingId)
      .maybeSingle();

    if (existing) {
      await admin.from("saved_listings").delete().eq("id", existing.id);
      return { saved: false };
    }
    await admin.from("saved_listings").insert({ user_id: userId, listing_id: listingId });
    return { saved: true };
  }

  const db = getLocalDb();
  const existing = db
    .prepare("select id from saved_listings where user_id = ? and listing_id = ?")
    .get(userId, listingId) as { id: string } | undefined;

  if (existing) {
    db.prepare("delete from saved_listings where id = ?").run(existing.id);
    return { saved: false };
  }

  const now = new Date().toISOString();
  db.prepare(
    "insert into saved_listings (id, user_id, listing_id, created_at) values (?, ?, ?, ?)"
  ).run(crypto.randomUUID(), userId, listingId, now);

  const listing = db
    .prepare("select owner_id, title from listings where id = ?")
    .get(listingId) as { owner_id: string; title: string } | undefined;
  if (listing && listing.owner_id !== userId) {
    db.prepare(
      "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, 'listing_saved', ?, ?, ?, 0, ?)"
    ).run(
      crypto.randomUUID(),
      listing.owner_id,
      "Someone bookmarked your listing",
      `A student saved "${listing.title}" to their shortlist.`,
      `/listings/${listingId}`,
      now
    );
  }

  return { saved: true };
}

export async function recordSearchQuery(userId: string, queryText: string) {
  const clean = queryText.trim();
  if (clean.length < 2) return;
  const admin = createAdminClient();
  if (admin) return; // Optional lightweight search history in SQLite
  const db = getLocalDb();
  db.prepare(
    "insert into search_history (id, user_id, query, created_at) values (?, ?, ?, ?)"
  ).run(crypto.randomUUID(), userId, clean.slice(0, 120), new Date().toISOString());
}

export async function getRecommendedListings(
  userId: string,
  department: string | null,
  limit = 4
): Promise<Array<{ listing: Listing; reason: string }>> {
  const [{ listings }, savedListings] = await Promise.all([
    listExploreListings({ pageSize: 24 }),
    listSavedListings(userId),
  ]);

  const savedCatIds = new Set(savedListings.map((s) => s.category_id));
  const savedIds = new Set(savedListings.map((s) => s.id));

  let recentKeywords: string[] = [];
  if (!isSupabaseBackendActive()) {
    const db = getLocalDb();
    const searches = db
      .prepare(
        "select query from search_history where user_id = ? order by created_at desc limit 5"
      )
      .all(userId) as Array<{ query: string }>;
    recentKeywords = searches
      .flatMap((s) => s.query.toLowerCase().split(/\s+/))
      .filter((w) => w.length >= 3);
  }

  const scored = listings
    .filter((l) => l.owner_id !== userId && !savedIds.has(l.id))
    .map((l) => {
      let score = 0;
      const reasons: string[] = [];
      if (savedCatIds.has(l.category_id)) {
        score += 5;
        reasons.push(`Matches your saved ${l.category?.name ?? "category"} interest`);
      }
      if (department && l.department === department) {
        score += 4;
        reasons.push(`Popular in ${department}`);
      }
      const haystack = `${l.title} ${l.description}`.toLowerCase();
      const matchedWord = recentKeywords.find((k) => haystack.includes(k));
      if (matchedWord) {
        score += 4;
        reasons.push(`Matches your search "${matchedWord}"`);
      }
      if (l.exchange_type === "BORROW" || l.exchange_type === "DONATE") {
        score += 2;
        if (reasons.length === 0) reasons.push("Zero-cost campus sharing");
      }
      score += Math.min(3, Math.floor((l.views_count ?? 0) / 40));
      if (reasons.length === 0) reasons.push("Trending across RVCE");

      return { listing: l, score, reason: reasons[0] };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ listing, reason }) => ({ listing, reason }));
}

// ============================================================================
// REQUESTS, CONVERSATIONS, MESSAGES & REVIEWS
// ============================================================================

export async function getOrCreateConversation(
  listingId: string,
  userA: string,
  userB: string,
  requestId?: string
): Promise<string | null> {
  const admin = createAdminClient();
  if (admin) {
    const { data: userAConvs } = await admin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", userA);
    const convIds = (userAConvs ?? []).map((c) => String(c.conversation_id));
    if (convIds.length > 0) {
      const { data: shared } = await admin
        .from("conversation_participants")
        .select("conversation_id, conversations!inner(id, listing_id)")
        .eq("user_id", userB)
        .in("conversation_id", convIds);
      const match = (shared ?? []).find(
        (r) =>
          (r.conversations as unknown as { listing_id: string | null })?.listing_id ===
          listingId
      );
      if (match) return String(match.conversation_id);
    }

    const { data: created } = await admin
      .from("conversations")
      .insert({ listing_id: listingId, request_id: requestId ?? null })
      .select("id")
      .single();
    if (!created) return null;
    await admin.from("conversation_participants").insert([
      { conversation_id: created.id, user_id: userA },
      { conversation_id: created.id, user_id: userB },
    ]);
    return created.id;
  }

  const db = getLocalDb();
  const existing = db
    .prepare(
      `select c.id from conversations c
       join conversation_participants p1 on p1.conversation_id = c.id and p1.user_id = ?
       join conversation_participants p2 on p2.conversation_id = c.id and p2.user_id = ?
       where c.listing_id = ? limit 1`
    )
    .get(userA, userB, listingId) as { id: string } | undefined;

  if (existing) return existing.id;

  const convId = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    "insert into conversations (id, listing_id, request_id, last_message_at, created_at, updated_at) values (?, ?, ?, ?, ?, ?)"
  ).run(convId, listingId, requestId ?? null, now, now, now);

  db.prepare(
    "insert into conversation_participants (conversation_id, user_id, last_read_at, created_at) values (?, ?, ?, ?), (?, ?, ?, ?)"
  ).run(convId, userA, now, now, convId, userB, now, now);

  return convId;
}

export async function createRequestRecord(
  requesterId: string,
  requesterName: string,
  input: {
    listing_id: string;
    message: string;
    proposed_price: number | null;
    proposed_duration: string | null;
    expected_return_date: string | null;
  }
): Promise<{ error?: string; requestId?: string; conversationId?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: listing } = await admin
      .from("listings")
      .select("id, owner_id, title, exchange_type, availability_status")
      .eq("id", input.listing_id)
      .maybeSingle();

    if (!listing) return { error: "Listing not found." };
    if (listing.owner_id === requesterId) {
      return { error: "You cannot send a request on your own listing." };
    }
    if (listing.availability_status !== "available") {
      return { error: "This listing is currently unavailable." };
    }

    const { data: reqRow, error } = await admin
      .from("requests")
      .insert({
        listing_id: listing.id,
        requester_id: requesterId,
        owner_id: listing.owner_id,
        request_type: listing.exchange_type,
        message: input.message,
        proposed_price: input.proposed_price,
        proposed_duration: input.proposed_duration || null,
        expected_return_date: input.expected_return_date || null,
      })
      .select("id")
      .single();

    if (error || !reqRow) {
      return {
        error:
          error?.code === "23505"
            ? "You already have an active request on this listing."
            : error?.message ?? "Failed creating request.",
      };
    }

    const convId = await getOrCreateConversation(
      listing.id,
      requesterId,
      listing.owner_id,
      reqRow.id
    );
    if (convId) {
      await admin.from("messages").insert({
        conversation_id: convId,
        sender_id: requesterId,
        body: `[${listing.exchange_type} Request] ${input.message}`,
      });
    }
    await admin.from("notifications").insert({
      user_id: listing.owner_id,
      type: "request_received",
      title: `New ${listing.exchange_type.toLowerCase()} request`,
      body: `${requesterName} sent a request for "${listing.title}".`,
      link_url: "/requests/received",
    });

    return { requestId: reqRow.id, conversationId: convId ?? undefined };
  }

  const db = getLocalDb();
  const listing = db
    .prepare("select id, owner_id, title, exchange_type, availability_status from listings where id = ?")
    .get(input.listing_id) as
    | {
        id: string;
        owner_id: string;
        title: string;
        exchange_type: ExchangeType;
        availability_status: string;
      }
    | undefined;

  if (!listing) return { error: "Listing not found." };
  if (listing.owner_id === requesterId) {
    return { error: "You cannot send an exchange request on your own listing." };
  }
  if (listing.availability_status !== "available") {
    return { error: "This listing is currently unavailable for new requests." };
  }

  const dup = db
    .prepare(
      "select id from requests where listing_id = ? and requester_id = ? and status in ('pending','accepted')"
    )
    .get(listing.id, requesterId);
  if (dup) {
    return { error: "You already have an active request on this listing." };
  }

  const reqId = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    insert into requests (
      id, listing_id, requester_id, owner_id, request_type, message,
      proposed_price, proposed_duration, expected_return_date, status, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `).run(
    reqId,
    listing.id,
    requesterId,
    listing.owner_id,
    listing.exchange_type,
    input.message,
    input.proposed_price,
    input.proposed_duration || null,
    input.expected_return_date || null,
    now,
    now
  );

  const convId = await getOrCreateConversation(
    listing.id,
    requesterId,
    listing.owner_id,
    reqId
  );
  if (convId) {
    db.prepare(
      "insert into messages (id, conversation_id, sender_id, body, is_read, created_at) values (?, ?, ?, ?, 0, ?)"
    ).run(
      crypto.randomUUID(),
      convId,
      requesterId,
      `[${listing.exchange_type} Request] ${input.message}`,
      now
    );
    db.prepare("update conversations set last_message_at = ? where id = ?").run(
      now,
      convId
    );
  }

  db.prepare(
    "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, 'request_received', ?, ?, '/requests/received', 0, ?)"
  ).run(
    crypto.randomUUID(),
    listing.owner_id,
    `New ${listing.exchange_type.toLowerCase()} request`,
    `${requesterName} sent a request for "${listing.title}".`,
    now
  );

  return { requestId: reqId, conversationId: convId ?? undefined };
}

function hydrateLocalRequests(rows: Array<Record<string, unknown>>): ExchangeRequest[] {
  if (rows.length === 0) return [];
  const db = getLocalDb();
  const profRows = db.prepare("select * from profiles").all() as Array<Record<string, unknown>>;
  const profMap = new Map<string, PublicProfile>();
  for (const p of profRows) {
    const m = mapPublicProfile(p);
    if (m) profMap.set(m.id, m);
  }
  const listingStmt = db.prepare(
    "select id, title, exchange_type, price, rental_price, rental_duration, availability_status, preferred_location from listings where id = ?"
  );

  return rows.map((r) => {
    const rawListing = listingStmt.get(String(r.listing_id)) as
      | Record<string, unknown>
      | undefined;
    const listing: ExchangeRequest["listing"] = rawListing
      ? {
          id: String(rawListing.id),
          title: String(rawListing.title),
          exchange_type: rawListing.exchange_type as ExchangeType,
          price:
            rawListing.price !== null && rawListing.price !== undefined
              ? Number(rawListing.price)
              : null,
          rental_price:
            rawListing.rental_price !== null && rawListing.rental_price !== undefined
              ? Number(rawListing.rental_price)
              : null,
          rental_duration:
            (rawListing.rental_duration as string | null) ?? null,
          availability_status:
            rawListing.availability_status as AvailabilityStatus,
          preferred_location: String(rawListing.preferred_location),
        }
      : null;

    return {
      id: String(r.id),
      listing_id: String(r.listing_id),
      requester_id: String(r.requester_id),
      owner_id: String(r.owner_id),
      request_type: r.request_type as ExchangeType,
      message: String(r.message),
      proposed_price:
        r.proposed_price !== null && r.proposed_price !== undefined
          ? Number(r.proposed_price)
          : null,
      proposed_duration: (r.proposed_duration as string | null) ?? null,
      expected_return_date: (r.expected_return_date as string | null) ?? null,
      return_confirmed_by_requester: Boolean(r.return_confirmed_by_requester),
      return_confirmed_by_owner: Boolean(r.return_confirmed_by_owner),
      returned_at: (r.returned_at as string | null) ?? null,
      requester_confirmed_completion: Boolean(r.requester_confirmed_completion),
      owner_confirmed_completion: Boolean(r.owner_confirmed_completion),
      status: r.status as ExchangeRequest["status"],
      rejection_reason: (r.rejection_reason as string | null) ?? null,
      accepted_at: (r.accepted_at as string | null) ?? null,
      completed_at: (r.completed_at as string | null) ?? null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      listing,
      requester: profMap.get(String(r.requester_id)) ?? null,
      owner: profMap.get(String(r.owner_id)) ?? null,
    };
  });
}

export async function listUserRequests(
  userId: string,
  direction: "sent" | "received"
): Promise<{ requests: ExchangeRequest[]; reviewedRequestIds: string[] }> {
  const admin = createAdminClient();
  const field = direction === "sent" ? "requester_id" : "owner_id";

  if (admin) {
    const [{ data: rows }, { data: revs }] = await Promise.all([
      admin
        .from("requests")
        .select(
          `*,
           listing:listings(id, title, exchange_type, price, rental_price, rental_duration, availability_status, preferred_location),
           owner:profiles!requests_owner_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at),
           requester:profiles!requests_requester_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at)`
        )
        .eq(field, userId)
        .order("created_at", { ascending: false }),
      admin.from("reviews").select("request_id").eq("reviewer_id", userId),
    ]);
    return {
      requests: (rows ?? []) as ExchangeRequest[],
      reviewedRequestIds: (revs ?? []).map((r) => String(r.request_id)),
    };
  }

  const db = getLocalDb();
  const rows = db
    .prepare(`select * from requests where ${field} = ? order by created_at desc`)
    .all(userId) as Array<Record<string, unknown>>;
  const revs = db
    .prepare("select request_id from reviews where reviewer_id = ?")
    .all(userId) as Array<{ request_id: string }>;

  return {
    requests: hydrateLocalRequests(rows),
    reviewedRequestIds: revs.map((r) => r.request_id),
  };
}

export async function respondToRequestRecord(
  ownerId: string,
  ownerName: string,
  requestId: string,
  decision: "accepted" | "rejected",
  rejectionReason?: string
): Promise<{ error?: string; listingId?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: reqRow } = await admin
      .from("requests")
      .select("id, owner_id, requester_id, listing_id, status, listings(title)")
      .eq("id", requestId)
      .maybeSingle();
    if (!reqRow || reqRow.owner_id !== ownerId) {
      return { error: "Request not found or unauthorized." };
    }
    const { error } = await admin
      .from("requests")
      .update({ status: decision, rejection_reason: rejectionReason || null })
      .eq("id", requestId)
      .eq("owner_id", ownerId);
    if (error) return { error: error.message };

    const title =
      (reqRow.listings as unknown as { title: string } | null)?.title ?? "item";
    await admin.from("notifications").insert({
      user_id: reqRow.requester_id,
      type: decision === "accepted" ? "request_accepted" : "request_rejected",
      title:
        decision === "accepted"
          ? "Exchange request accepted!"
          : "Exchange request declined",
      body: `${ownerName} ${decision} your request for "${title}".`,
      link_url: "/requests/sent",
    });
    return { listingId: reqRow.listing_id };
  }

  const db = getLocalDb();
  const reqRow = db
    .prepare("select * from requests where id = ?")
    .get(requestId) as Record<string, unknown> | undefined;
  if (!reqRow || String(reqRow.owner_id) !== ownerId) {
    return { error: "Request not found or unauthorized." };
  }
  if (reqRow.status !== "pending") {
    return { error: `This request is already ${reqRow.status}.` };
  }

  const listing = db
    .prepare("select id, title, quantity, availability_status from listings where id = ?")
    .get(String(reqRow.listing_id)) as
    | { id: string; title: string; quantity: number; availability_status: string }
    | undefined;

  if (!listing) return { error: "Listing not found." };
  const now = new Date().toISOString();

  if (decision === "accepted") {
    const acceptedCount = (
      db
        .prepare(
          "select count(*) as cnt from requests where listing_id = ? and status = 'accepted' and id <> ?"
        )
        .get(listing.id, requestId) as { cnt: number }
    ).cnt;
    if (
      listing.availability_status !== "available" &&
      listing.availability_status !== "reserved"
    ) {
      return { error: "Cannot accept request for an unavailable listing." };
    }
    if (acceptedCount >= listing.quantity) {
      return { error: "Conflicting accepted request already exists for this item." };
    }
    db.prepare(
      "update requests set status = 'accepted', accepted_at = ?, updated_at = ? where id = ?"
    ).run(now, now, requestId);

    if (acceptedCount + 1 >= listing.quantity) {
      db.prepare("update listings set availability_status = 'reserved', updated_at = ? where id = ?").run(
        now,
        listing.id
      );
    }
  } else {
    db.prepare(
      "update requests set status = 'rejected', rejection_reason = ?, updated_at = ? where id = ?"
    ).run(rejectionReason?.trim() || null, now, requestId);
  }

  db.prepare(
    "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, ?, ?, ?, '/requests/sent', 0, ?)"
  ).run(
    crypto.randomUUID(),
    String(reqRow.requester_id),
    decision === "accepted" ? "request_accepted" : "request_rejected",
    decision === "accepted"
      ? "Exchange request accepted!"
      : "Exchange request declined",
    `${ownerName} ${decision} your request for "${listing.title}".`,
    now
  );

  return { listingId: listing.id };
}

export async function cancelRequestRecord(
  requesterId: string,
  requesterName: string,
  requestId: string
): Promise<{ error?: string; listingId?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: reqRow } = await admin
      .from("requests")
      .select("id, owner_id, requester_id, listing_id, status, listings(title)")
      .eq("id", requestId)
      .maybeSingle();
    if (!reqRow || reqRow.requester_id !== requesterId) {
      return { error: "Request not found or unauthorized." };
    }
    if (!["pending", "accepted"].includes(reqRow.status)) {
      return { error: "Only pending or accepted requests can be cancelled." };
    }
    const { error } = await admin
      .from("requests")
      .update({ status: "cancelled" })
      .eq("id", requestId);
    if (error) return { error: error.message };
    return { listingId: reqRow.listing_id };
  }

  const db = getLocalDb();
  const reqRow = db
    .prepare("select * from requests where id = ?")
    .get(requestId) as Record<string, unknown> | undefined;
  if (!reqRow || String(reqRow.requester_id) !== requesterId) {
    return { error: "Request not found or unauthorized." };
  }
  if (!["pending", "accepted"].includes(String(reqRow.status))) {
    return { error: "Only pending or accepted requests can be cancelled." };
  }

  const now = new Date().toISOString();
  db.prepare("update requests set status = 'cancelled', updated_at = ? where id = ?").run(
    now,
    requestId
  );

  if (reqRow.status === "accepted") {
    db.prepare(
      "update listings set availability_status = 'available', updated_at = ? where id = ? and availability_status = 'reserved'"
    ).run(now, String(reqRow.listing_id));
  }

  db.prepare(
    "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, 'request_cancelled', 'Request cancelled', ?, '/requests/received', 0, ?)"
  ).run(
    crypto.randomUUID(),
    String(reqRow.owner_id),
    `${requesterName} cancelled their exchange request.`,
    now
  );

  return { listingId: String(reqRow.listing_id) };
}

export async function confirmReturnRecord(
  userId: string,
  userName: string,
  requestId: string
): Promise<{ error?: string; bothReturned?: boolean }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: reqRow } = await admin
      .from("requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();
    if (!reqRow || (reqRow.owner_id !== userId && reqRow.requester_id !== userId)) {
      return { error: "Unauthorized." };
    }
    const isOwner = reqRow.owner_id === userId;
    const nextOwner = isOwner ? true : reqRow.return_confirmed_by_owner;
    const nextReq = !isOwner ? true : reqRow.return_confirmed_by_requester;
    const both = Boolean(nextOwner && nextReq);
    await admin
      .from("requests")
      .update({
        return_confirmed_by_owner: nextOwner,
        return_confirmed_by_requester: nextReq,
        returned_at: both ? new Date().toISOString() : null,
      })
      .eq("id", requestId);
    return { bothReturned: both };
  }

  const db = getLocalDb();
  const reqRow = db
    .prepare("select * from requests where id = ?")
    .get(requestId) as Record<string, unknown> | undefined;
  if (
    !reqRow ||
    (String(reqRow.owner_id) !== userId && String(reqRow.requester_id) !== userId)
  ) {
    return { error: "Request not found or unauthorized." };
  }

  const isOwner = String(reqRow.owner_id) === userId;
  const nextOwner = isOwner ? 1 : Number(reqRow.return_confirmed_by_owner);
  const nextReq = !isOwner ? 1 : Number(reqRow.return_confirmed_by_requester);
  const both = Boolean(nextOwner && nextReq);
  const now = new Date().toISOString();

  db.prepare(
    "update requests set return_confirmed_by_owner = ?, return_confirmed_by_requester = ?, returned_at = ?, updated_at = ? where id = ?"
  ).run(nextOwner, nextReq, both ? now : null, now, requestId);

  const otherId = isOwner ? String(reqRow.requester_id) : String(reqRow.owner_id);
  db.prepare(
    "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, 'return_reminder', ?, ?, ?, 0, ?)"
  ).run(
    crypto.randomUUID(),
    otherId,
    both ? "Item return confirmed" : "Return confirmation pending",
    both
      ? "Both students confirmed the rented/borrowed item was returned."
      : `${userName} confirmed item return. Please confirm on your side.`,
    isOwner ? "/requests/sent" : "/requests/received",
    now
  );

  return { bothReturned: both };
}

export async function confirmCompletionRecord(
  userId: string,
  userName: string,
  requestId: string
): Promise<{ error?: string; bothConfirmed?: boolean; listingId?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: reqRow } = await admin
      .from("requests")
      .select("*, listings(title)")
      .eq("id", requestId)
      .maybeSingle();
    if (!reqRow || (reqRow.owner_id !== userId && reqRow.requester_id !== userId)) {
      return { error: "Unauthorized." };
    }
    if (
      (reqRow.request_type === "RENT" || reqRow.request_type === "BORROW") &&
      !reqRow.returned_at
    ) {
      return {
        error: "Confirm item return from both students before completing a rental/borrow.",
      };
    }
    const isOwner = reqRow.owner_id === userId;
    const nextOwner = isOwner ? true : reqRow.owner_confirmed_completion;
    const nextReq = !isOwner ? true : reqRow.requester_confirmed_completion;
    const both = Boolean(nextOwner && nextReq);
    await admin
      .from("requests")
      .update({
        owner_confirmed_completion: nextOwner,
        requester_confirmed_completion: nextReq,
        status: both ? "completed" : "accepted",
      })
      .eq("id", requestId);
    return { bothConfirmed: both, listingId: reqRow.listing_id };
  }

  const db = getLocalDb();
  const reqRow = db
    .prepare("select * from requests where id = ?")
    .get(requestId) as Record<string, unknown> | undefined;
  if (
    !reqRow ||
    (String(reqRow.owner_id) !== userId && String(reqRow.requester_id) !== userId)
  ) {
    return { error: "Request not found or unauthorized." };
  }
  if (reqRow.status !== "accepted") {
    return { error: "Only accepted requests can be marked completed." };
  }
  if (
    (reqRow.request_type === "RENT" || reqRow.request_type === "BORROW") &&
    !reqRow.returned_at
  ) {
    return {
      error: "Both students must confirm return before completing a rental or borrow.",
    };
  }

  const isOwner = String(reqRow.owner_id) === userId;
  const nextOwner = isOwner ? 1 : Number(reqRow.owner_confirmed_completion);
  const nextReq = !isOwner ? 1 : Number(reqRow.requester_confirmed_completion);
  const both = Boolean(nextOwner && nextReq);
  const now = new Date().toISOString();

  db.prepare(
    "update requests set owner_confirmed_completion = ?, requester_confirmed_completion = ?, status = ?, completed_at = ?, updated_at = ? where id = ?"
  ).run(
    nextOwner,
    nextReq,
    both ? "completed" : "accepted",
    both ? now : null,
    now,
    requestId
  );

  if (both) {
    const listing = db
      .prepare("select exchange_type, quantity from listings where id = ?")
      .get(String(reqRow.listing_id)) as { exchange_type: string; quantity: number };
    const nextStatus =
      listing.exchange_type === "RENT" || listing.exchange_type === "BORROW"
        ? "available"
        : listing.quantity <= 1
        ? "completed"
        : "available";
    db.prepare("update listings set availability_status = ?, updated_at = ? where id = ?").run(
      nextStatus,
      now,
      String(reqRow.listing_id)
    );
  }

  const otherId = isOwner ? String(reqRow.requester_id) : String(reqRow.owner_id);
  db.prepare(
    "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, 'exchange_completed', ?, ?, ?, 0, ?)"
  ).run(
    crypto.randomUUID(),
    otherId,
    both ? "Exchange completed!" : "Confirm handover completion",
    both
      ? "Handover confirmed by both students! You can now leave a peer review."
      : `${userName} confirmed handover. Please confirm completion on your side.`,
    isOwner ? "/requests/sent" : "/requests/received",
    now
  );

  return { bothConfirmed: both, listingId: String(reqRow.listing_id) };
}

// ============================================================================
// MESSAGING
// ============================================================================

export async function listUserConversations(userId: string): Promise<{
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
  unreadTotal: number;
}> {
  const admin = createAdminClient();
  if (admin) {
    const { data: myMem } = await admin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", userId);
    const convIds = (myMem ?? []).map((m) => String(m.conversation_id));
    if (convIds.length === 0) {
      return { conversations: [], messagesByConv: {}, unreadTotal: 0 };
    }
    const [{ data: convRows }, { data: allPart }, { data: msgRows }] =
      await Promise.all([
        admin
          .from("conversations")
          .select("*, listing:listings(id, title, exchange_type, price, availability_status)")
          .in("id", convIds)
          .order("last_message_at", { ascending: false }),
        admin
          .from("conversation_participants")
          .select(
            "conversation_id, user_id, profile:profiles!conversation_participants_user_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at)"
          )
          .in("conversation_id", convIds),
        admin
          .from("messages")
          .select("*")
          .in("conversation_id", convIds)
          .order("created_at", { ascending: true }),
      ]);

    const messagesByConv: Record<string, Message[]> = {};
    for (const cid of convIds) messagesByConv[cid] = [];
    for (const m of (msgRows ?? []) as Message[]) {
      messagesByConv[m.conversation_id]?.push(m);
    }
    const peerMap = new Map<string, PublicProfile | null>();
    for (const p of allPart ?? []) {
      if (p.user_id !== userId) {
        peerMap.set(
          String(p.conversation_id),
          (p.profile as unknown as PublicProfile) ?? null
        );
      }
    }
    let unreadTotal = 0;
    const conversations: Conversation[] = (convRows ?? []).map((c) => {
      const msgs = messagesByConv[c.id as string] ?? [];
      const unread = msgs.filter((m) => m.sender_id !== userId && !m.is_read).length;
      unreadTotal += unread;
      return {
        ...(c as unknown as Conversation),
        other_participant: peerMap.get(c.id as string) ?? null,
        last_message: msgs[msgs.length - 1] ?? null,
        unread_count: unread,
      };
    });
    return { conversations, messagesByConv, unreadTotal };
  }

  const db = getLocalDb();
  const convRows = db
    .prepare(
      `select c.* from conversations c
       join conversation_participants cp on cp.conversation_id = c.id
       where cp.user_id = ?
       order by c.last_message_at desc`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const messagesByConv: Record<string, Message[]> = {};
  let unreadTotal = 0;

  const conversations: Conversation[] = convRows.map((c) => {
    const cid = String(c.id);
    const msgs = (
      db
        .prepare("select * from messages where conversation_id = ? order by created_at asc")
        .all(cid) as Array<Record<string, unknown>>
    ).map((m) => ({
      id: String(m.id),
      conversation_id: String(m.conversation_id),
      sender_id: String(m.sender_id),
      body: String(m.body),
      is_read: Boolean(m.is_read),
      created_at: String(m.created_at),
    }));
    messagesByConv[cid] = msgs;

    const unread = msgs.filter((m) => m.sender_id !== userId && !m.is_read).length;
    unreadTotal += unread;

    const peerRow = db
      .prepare(
        `select p.* from conversation_participants cp
         join profiles p on p.id = cp.user_id
         where cp.conversation_id = ? and cp.user_id <> ? limit 1`
      )
      .get(cid, userId) as Record<string, unknown> | undefined;

    const rawListingRow = c.listing_id
      ? (db
          .prepare(
            "select id, title, exchange_type, price, availability_status from listings where id = ?"
          )
          .get(String(c.listing_id)) as Record<string, unknown> | undefined)
      : undefined;

    const listingRow: Conversation["listing"] = rawListingRow
      ? {
          id: String(rawListingRow.id),
          title: String(rawListingRow.title),
          exchange_type: rawListingRow.exchange_type as ExchangeType,
          price:
            rawListingRow.price !== null && rawListingRow.price !== undefined
              ? Number(rawListingRow.price)
              : null,
          availability_status:
            rawListingRow.availability_status as AvailabilityStatus,
        }
      : null;

    return {
      id: cid,
      listing_id: (c.listing_id as string | null) ?? null,
      request_id: (c.request_id as string | null) ?? null,
      last_message_at: String(c.last_message_at),
      created_at: String(c.created_at),
      updated_at: String(c.updated_at),
      listing: listingRow,
      other_participant: mapPublicProfile(peerRow),
      last_message: msgs[msgs.length - 1] ?? null,
      unread_count: unread,
    };
  });

  return { conversations, messagesByConv, unreadTotal };
}

export async function sendMessageRecord(
  conversationId: string,
  senderId: string,
  senderName: string,
  body: string
): Promise<{ message?: Message; error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: parts } = await admin
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", conversationId);
    const ids = (parts ?? []).map((p) => String(p.user_id));
    if (!ids.includes(senderId)) return { error: "Unauthorized." };
    const { data: msg, error } = await admin
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: senderId, body })
      .select("*")
      .single();
    if (error) return { error: error.message };
    const others = ids.filter((id) => id !== senderId);
    if (others.length > 0) {
      await admin.from("notifications").insert(
        others.map((uid) => ({
          user_id: uid,
          type: "new_message",
          title: `New message from ${senderName}`,
          body: body.slice(0, 120),
          link_url: `/messages?c=${conversationId}`,
        }))
      );
    }
    return { message: msg as Message };
  }

  const db = getLocalDb();
  const parts = db
    .prepare("select user_id from conversation_participants where conversation_id = ?")
    .all(conversationId) as Array<{ user_id: string }>;
  const memberIds = parts.map((p) => p.user_id);
  if (!memberIds.includes(senderId)) {
    return { error: "You are not a participant in this conversation." };
  }

  const msgId = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    "insert into messages (id, conversation_id, sender_id, body, is_read, created_at) values (?, ?, ?, ?, 0, ?)"
  ).run(msgId, conversationId, senderId, body, now);

  db.prepare(
    "update conversations set last_message_at = ?, updated_at = ? where id = ?"
  ).run(now, now, conversationId);

  for (const uid of memberIds.filter((id) => id !== senderId)) {
    db.prepare(
      "insert into notifications (id, user_id, type, title, body, link_url, is_read, created_at) values (?, ?, 'new_message', ?, ?, ?, 0, ?)"
    ).run(
      crypto.randomUUID(),
      uid,
      `New message from ${senderName}`,
      body.slice(0, 120),
      `/messages?c=${conversationId}`,
      now
    );
  }

  return {
    message: {
      id: msgId,
      conversation_id: conversationId,
      sender_id: senderId,
      body,
      is_read: false,
      created_at: now,
    },
  };
}

export async function markConversationReadRecord(
  conversationId: string,
  userId: string
) {
  const admin = createAdminClient();
  if (admin) {
    await admin
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", userId)
      .eq("is_read", false);
    return;
  }

  const db = getLocalDb();
  db.prepare(
    "update messages set is_read = 1 where conversation_id = ? and sender_id <> ? and is_read = 0"
  ).run(conversationId, userId);
}

// ============================================================================
// NOTIFICATIONS, REVIEWS, PROFILES, REPORTS, ADMIN
// ============================================================================

export async function listNotifications(userId: string): Promise<AppNotification[]> {
  const admin = createAdminClient();
  if (admin) {
    const { data } = await admin
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    return (data ?? []) as AppNotification[];
  }

  const db = getLocalDb();
  const rows = db
    .prepare(
      "select * from notifications where user_id = ? order by created_at desc limit 50"
    )
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    user_id: String(r.user_id),
    type: r.type as AppNotification["type"],
    title: String(r.title),
    body: String(r.body),
    link_url: (r.link_url as string | null) ?? null,
    metadata: {},
    is_read: Boolean(r.is_read),
    created_at: String(r.created_at),
  }));
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const admin = createAdminClient();
  if (admin) {
    const { count } = await admin
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    return count ?? 0;
  }

  const db = getLocalDb();
  const row = db
    .prepare(
      "select count(*) as cnt from notifications where user_id = ? and is_read = 0"
    )
    .get(userId) as { cnt: number };
  return row.cnt;
}

export async function markNotificationReadRecord(userId: string, id?: string) {
  const admin = createAdminClient();
  if (admin) {
    let q = admin.from("notifications").update({ is_read: true }).eq("user_id", userId);
    if (id) q = q.eq("id", id);
    await q;
    return;
  }

  const db = getLocalDb();
  if (id) {
    db.prepare(
      "update notifications set is_read = 1 where user_id = ? and id = ?"
    ).run(userId, id);
  } else {
    db.prepare("update notifications set is_read = 1 where user_id = ?").run(
      userId
    );
  }
}

export async function submitReviewRecord(
  reviewerId: string,
  input: {
    request_id: string;
    reviewee_id: string;
    rating: number;
    comment: string | null;
  }
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { data: reqRow } = await admin
      .from("requests")
      .select("id, status, requester_id, owner_id")
      .eq("id", input.request_id)
      .maybeSingle();
    if (!reqRow || reqRow.status !== "completed") {
      return { error: "Reviews are only allowed after completion." };
    }
    const { error } = await admin.from("reviews").insert({
      ...input,
      reviewer_id: reviewerId,
    });
    if (error) {
      return {
        error:
          error.code === "23505"
            ? "You have already reviewed this exchange."
            : error.message,
      };
    }
    return {};
  }

  const db = getLocalDb();
  const reqRow = db
    .prepare("select id, status, requester_id, owner_id from requests where id = ?")
    .get(input.request_id) as
    | { id: string; status: string; requester_id: string; owner_id: string }
    | undefined;
  if (!reqRow || reqRow.status !== "completed") {
    return { error: "Reviews can only be submitted after exchange completion." };
  }
  const validPair =
    (reqRow.requester_id === reviewerId && reqRow.owner_id === input.reviewee_id) ||
    (reqRow.owner_id === reviewerId && reqRow.requester_id === input.reviewee_id);
  if (!validPair) return { error: "Not authorized to review this exchange." };

  try {
    db.prepare(
      "insert into reviews (id, request_id, reviewer_id, reviewee_id, rating, comment, created_at) values (?, ?, ?, ?, ?, ?, ?)"
    ).run(
      crypto.randomUUID(),
      input.request_id,
      reviewerId,
      input.reviewee_id,
      input.rating,
      input.comment,
      new Date().toISOString()
    );
  } catch {
    return { error: "You have already reviewed this exchange." };
  }
  return {};
}

export async function getPublicProfileData(profileId: string): Promise<{
  profile: PublicProfile | null;
  activeListings: Listing[];
  completedExchangesCount: number;
  reviews: Review[];
}> {
  await connection();
  const admin = createAdminClient();
  if (admin) {
    const [{ data: profile }, { data: listings }, { count: completed }, { data: reviews }] =
      await Promise.all([
        admin
          .from("profiles")
          .select(
            "id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at"
          )
          .eq("id", profileId)
          .eq("is_suspended", false)
          .maybeSingle(),
        admin
          .from("listings")
          .select(
            "*, category:categories(*), owner:profiles!listings_owner_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at), images:listing_images(*)"
          )
          .eq("owner_id", profileId)
          .eq("availability_status", "available")
          .order("created_at", { ascending: false }),
        admin
          .from("requests")
          .select("id", { count: "exact", head: true })
          .or(`owner_id.eq.${profileId},requester_id.eq.${profileId}`)
          .eq("status", "completed"),
        admin
          .from("reviews")
          .select(
            "*, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url, department, academic_year, semester, bio, is_demo, created_at)"
          )
          .eq("reviewee_id", profileId)
          .order("created_at", { ascending: false }),
      ]);
    return {
      profile: (profile as PublicProfile | null) ?? null,
      activeListings: (listings ?? []) as Listing[],
      completedExchangesCount: completed ?? 0,
      reviews: (reviews ?? []) as Review[],
    };
  }

  const db = getLocalDb();
  const profRow = db
    .prepare("select * from profiles where id = ? and is_suspended = 0")
    .get(profileId) as Record<string, unknown> | undefined;
  if (!profRow) {
    return {
      profile: null,
      activeListings: [],
      completedExchangesCount: 0,
      reviews: [],
    };
  }

  const listingRows = db
    .prepare(
      "select * from listings where owner_id = ? and availability_status = 'available' order by created_at desc"
    )
    .all(profileId) as Array<Record<string, unknown>>;

  const completedCount = (
    db
      .prepare(
        "select count(*) as cnt from requests where (owner_id = ? or requester_id = ?) and status = 'completed'"
      )
      .get(profileId, profileId) as { cnt: number }
  ).cnt;

  const revRows = db
    .prepare("select * from reviews where reviewee_id = ? order by created_at desc")
    .all(profileId) as Array<Record<string, unknown>>;
  const reviewerStmt = db.prepare("select * from profiles where id = ?");

  const reviews: Review[] = revRows.map((r) => ({
    id: String(r.id),
    request_id: String(r.request_id),
    reviewer_id: String(r.reviewer_id),
    reviewee_id: String(r.reviewee_id),
    rating: Number(r.rating),
    comment: (r.comment as string | null) ?? null,
    created_at: String(r.created_at),
    reviewer: mapPublicProfile(
      reviewerStmt.get(String(r.reviewer_id)) as Record<string, unknown> | undefined
    ),
  }));

  return {
    profile: mapPublicProfile(profRow),
    activeListings: hydrateLocalListings(listingRows),
    completedExchangesCount: completedCount,
    reviews,
  };
}

export async function updateProfileRecord(
  userId: string,
  input: {
    full_name: string;
    department: string;
    academic_year: number;
    semester: number;
    contact_preference: "in_app" | "email_and_in_app";
    bio: string | null;
    avatar_url?: string | null;
  },
  avatarFile?: File | null
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  let avatarUrl = input.avatar_url ?? undefined;

  if (avatarFile && avatarFile.size > 0) {
    const ext =
      avatarFile.type === "image/png"
        ? "png"
        : avatarFile.type === "image/webp"
        ? "webp"
        : "jpg";
    const filename = `${crypto.randomUUID()}.${ext}`;
    const bytes = Buffer.from(await avatarFile.arrayBuffer());

    if (admin) {
      const storagePath = `${userId}/${filename}`;
      const { error } = await admin.storage
        .from("avatars")
        .upload(storagePath, bytes, { contentType: avatarFile.type });
      if (error) return { error: error.message };
      avatarUrl = admin.storage.from("avatars").getPublicUrl(storagePath).data.publicUrl;
    } else {
      const relDir = path.join("uploads", "avatars", userId);
      const absDir = path.join(process.cwd(), "public", relDir);
      fs.mkdirSync(absDir, { recursive: true });
      fs.writeFileSync(path.join(absDir, filename), bytes);
      avatarUrl = `/${relDir.replace(/\\/g, "/")}/${filename}`;
    }
  }

  if (admin) {
    const { error } = await admin
      .from("profiles")
      .update({
        full_name: input.full_name,
        department: input.department,
        academic_year: input.academic_year,
        semester: input.semester,
        contact_preference: input.contact_preference,
        bio: input.bio,
        ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {}),
      })
      .eq("id", userId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  const now = new Date().toISOString();
  if (avatarUrl !== undefined) {
    db.prepare(
      "update profiles set full_name = ?, department = ?, academic_year = ?, semester = ?, contact_preference = ?, bio = ?, avatar_url = ?, updated_at = ? where id = ?"
    ).run(
      input.full_name,
      input.department,
      input.academic_year,
      input.semester,
      input.contact_preference,
      input.bio,
      avatarUrl,
      now,
      userId
    );
  } else {
    db.prepare(
      "update profiles set full_name = ?, department = ?, academic_year = ?, semester = ?, contact_preference = ?, bio = ?, updated_at = ? where id = ?"
    ).run(
      input.full_name,
      input.department,
      input.academic_year,
      input.semester,
      input.contact_preference,
      input.bio,
      now,
      userId
    );
  }
  return {};
}

export async function submitReportRecord(
  reporterId: string,
  input: {
    reported_listing_id: string | null;
    reported_user_id: string | null;
    reason: Report["reason"];
    details: string;
  }
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin.from("reports").insert({
      reporter_id: reporterId,
      ...input,
    });
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  const now = new Date().toISOString();
  db.prepare(
    "insert into reports (id, reporter_id, reported_listing_id, reported_user_id, reason, details, status, created_at, updated_at) values (?, ?, ?, ?, ?, ?, 'open', ?, ?)"
  ).run(
    crypto.randomUUID(),
    reporterId,
    input.reported_listing_id,
    input.reported_user_id,
    input.reason,
    input.details,
    now,
    now
  );
  return {};
}

export async function getAdminDashboardData() {
  await connection();
  const admin = createAdminClient();
  if (admin) {
    const [usersRes, listingsRes, reportsRes, requestsRes, categories] =
      await Promise.all([
        admin.from("profiles").select("*").order("created_at", { ascending: false }).limit(100),
        admin
          .from("listings")
          .select("*, owner:profiles!listings_owner_id_fkey(id, full_name), category:categories(name)")
          .order("created_at", { ascending: false })
          .limit(100),
        admin
          .from("reports")
          .select(
            "*, reporter:profiles!reports_reporter_id_fkey(id, full_name), reported_listing:listings(id, title, availability_status), reported_user:profiles!reports_reported_user_id_fkey(id, full_name)"
          )
          .order("created_at", { ascending: false })
          .limit(100),
        admin
          .from("requests")
          .select(
            "*, listing:listings(id, title), requester:profiles!requests_requester_id_fkey(id, full_name), owner:profiles!requests_owner_id_fkey(id, full_name)"
          )
          .order("created_at", { ascending: false })
          .limit(100),
        listCategories(true),
      ]);
    return {
      users: (usersRes.data ?? []) as Profile[],
      listings: (listingsRes.data ?? []) as Listing[],
      reports: (reportsRes.data ?? []) as Report[],
      requests: (requestsRes.data ?? []) as ExchangeRequest[],
      categories,
    };
  }

  const db = getLocalDb();
  const userRows = db
    .prepare("select * from profiles order by created_at desc")
    .all() as Array<Record<string, unknown>>;
  const users: Profile[] = userRows.map((row) => ({
    id: String(row.id),
    full_name: String(row.full_name),
    college_email: String(row.college_email),
    avatar_url: (row.avatar_url as string | null) ?? null,
    department: (row.department as string | null) ?? null,
    academic_year: (row.academic_year as number | null) ?? null,
    semester: (row.semester as number | null) ?? null,
    contact_preference:
      (row.contact_preference as "in_app" | "email_and_in_app") ?? "in_app",
    bio: (row.bio as string | null) ?? null,
    is_onboarded: Boolean(row.is_onboarded),
    is_suspended: Boolean(row.is_suspended),
    suspension_reason: (row.suspension_reason as string | null) ?? null,
    is_demo: Boolean(row.is_demo),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }));

  const listingRows = db
    .prepare("select * from listings order by created_at desc")
    .all() as Array<Record<string, unknown>>;
  const listings = hydrateLocalListings(listingRows);

  const reqRows = db
    .prepare("select * from requests order by created_at desc")
    .all() as Array<Record<string, unknown>>;
  const requests = hydrateLocalRequests(reqRows);

  const profMap = new Map(users.map((u) => [u.id, u]));
  const listMap = new Map(listings.map((l) => [l.id, l]));
  const reportRows = db
    .prepare("select * from reports order by created_at desc")
    .all() as Array<Record<string, unknown>>;

  const reports: Report[] = reportRows.map((r) => ({
    id: String(r.id),
    reporter_id: String(r.reporter_id),
    reported_listing_id: (r.reported_listing_id as string | null) ?? null,
    reported_user_id: (r.reported_user_id as string | null) ?? null,
    reason: r.reason as Report["reason"],
    details: String(r.details),
    status: r.status as ReportStatus,
    admin_notes: (r.admin_notes as string | null) ?? null,
    resolved_by: (r.resolved_by as string | null) ?? null,
    resolved_at: (r.resolved_at as string | null) ?? null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    reporter: profMap.get(String(r.reporter_id)) ?? null,
    reported_listing: r.reported_listing_id
      ? listMap.get(String(r.reported_listing_id)) ?? null
      : null,
    reported_user: r.reported_user_id
      ? profMap.get(String(r.reported_user_id)) ?? null
      : null,
  }));

  const categories = await listCategories(true);

  return { users, listings, reports, requests, categories };
}

export async function adminToggleUserSuspension(
  targetUserId: string,
  suspend: boolean,
  reason?: string
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("profiles")
      .update({
        is_suspended: suspend,
        suspension_reason: suspend ? reason?.trim() || "Policy violation" : null,
      })
      .eq("id", targetUserId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  db.prepare(
    "update profiles set is_suspended = ?, suspension_reason = ?, updated_at = ? where id = ?"
  ).run(
    suspend ? 1 : 0,
    suspend ? reason?.trim() || "Policy violation" : null,
    new Date().toISOString(),
    targetUserId
  );
  return {};
}

export async function adminModerateListing(
  listingId: string,
  status: AvailabilityStatus
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("listings")
      .update({ availability_status: status })
      .eq("id", listingId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  db.prepare(
    "update listings set availability_status = ?, updated_at = ? where id = ?"
  ).run(status, new Date().toISOString(), listingId);
  return {};
}

export async function adminUpdateReport(
  adminId: string,
  reportId: string,
  status: ReportStatus,
  notes?: string
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("reports")
      .update({
        status,
        admin_notes: notes?.trim() || null,
        resolved_by: adminId,
        resolved_at:
          status === "resolved" || status === "dismissed"
            ? new Date().toISOString()
            : null,
      })
      .eq("id", reportId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  const now = new Date().toISOString();
  db.prepare(
    "update reports set status = ?, admin_notes = ?, resolved_by = ?, resolved_at = ?, updated_at = ? where id = ?"
  ).run(
    status,
    notes?.trim() || null,
    adminId,
    status === "resolved" || status === "dismissed" ? now : null,
    now,
    reportId
  );
  return {};
}

export async function adminCreateCategory(input: {
  name: string;
  slug: string;
  description: string;
  icon_name: string;
  accent_color: string;
  sort_order: number;
}): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("categories")
      .insert({ ...input, is_active: true });
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  const now = new Date().toISOString();
  try {
    db.prepare(
      "insert into categories (id, name, slug, description, icon_name, accent_color, sort_order, is_active, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)"
    ).run(
      crypto.randomUUID(),
      input.name,
      input.slug,
      input.description || null,
      input.icon_name,
      input.accent_color,
      input.sort_order,
      now,
      now
    );
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Category already exists." };
  }
  return {};
}

export async function adminToggleCategory(
  categoryId: string,
  isActive: boolean
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin
      .from("categories")
      .update({ is_active: isActive })
      .eq("id", categoryId);
    return error ? { error: error.message } : {};
  }

  const db = getLocalDb();
  db.prepare(
    "update categories set is_active = ?, updated_at = ? where id = ?"
  ).run(isActive ? 1 : 0, new Date().toISOString(), categoryId);
  return {};
}

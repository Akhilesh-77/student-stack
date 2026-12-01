"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCampusUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  listingSchema,
  MAX_LISTING_IMAGE_BYTES,
  MAX_LISTING_IMAGES,
  validateImageFile,
} from "@/lib/validation";
import {
  createListingRecord,
  deleteListingRecord,
  toggleSaveListingRecord,
  updateListingRecord,
  updateListingStatusRecord,
} from "@/lib/data-store";
import type { AvailabilityStatus } from "@/types/database";

export interface ListingActionResult {
  error?: string;
  listingId?: string;
}

function parseListingFormData(formData: FormData) {
  const rawPrice = formData.get("price");
  const rawRentalPrice = formData.get("rental_price");
  const rawSemester = formData.get("semester");
  const rawDept = formData.get("department");

  return listingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category_id: formData.get("category_id"),
    subcategory: formData.get("subcategory") ?? "",
    exchange_type: formData.get("exchange_type"),
    price: rawPrice && String(rawPrice).trim() !== "" ? Number(rawPrice) : null,
    rental_price:
      rawRentalPrice && String(rawRentalPrice).trim() !== ""
        ? Number(rawRentalPrice)
        : null,
    rental_duration:
      formData.get("rental_duration") &&
      String(formData.get("rental_duration")).trim() !== ""
        ? String(formData.get("rental_duration"))
        : null,
    condition: formData.get("condition"),
    quantity: formData.get("quantity") ?? 1,
    availability_status: formData.get("availability_status") ?? "available",
    department:
      rawDept && String(rawDept).trim() !== "" ? String(rawDept) : null,
    semester:
      rawSemester && String(rawSemester).trim() !== ""
        ? Number(rawSemester)
        : null,
    preferred_location: formData.get("preferred_location"),
    additional_instructions: formData.get("additional_instructions") ?? "",
    exchange_wishlist: formData.get("exchange_wishlist") ?? "",
  });
}

export async function createListingAction(
  formData: FormData
): Promise<ListingActionResult> {
  const ctx = await requireCampusUser("/listings/new");
  const rate = checkRateLimit(`listing:create:${ctx.userId}`, 15, 60_000);
  if (!rate.allowed) {
    return {
      error: `Please wait ${rate.retryAfterSeconds}s before posting another listing.`,
    };
  }

  const parsed = parseListingFormData(formData);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please verify all listing fields.",
    };
  }

  const files = formData
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);

  if (files.length > MAX_LISTING_IMAGES) {
    return { error: `You can upload up to ${MAX_LISTING_IMAGES} images per listing.` };
  }

  for (const file of files) {
    const fileErr = validateImageFile(file, MAX_LISTING_IMAGE_BYTES);
    if (fileErr) return { error: fileErr };
  }

  const d = parsed.data;
  const res = await createListingRecord(
    ctx.userId,
    {
      category_id: d.category_id,
      subcategory: d.subcategory || null,
      title: d.title,
      description: d.description,
      exchange_type: d.exchange_type,
      price: d.exchange_type === "SELL" || d.exchange_type === "BUY" ? (d.price ?? null) : null,
      rental_price: d.exchange_type === "RENT" ? (d.rental_price ?? null) : null,
      rental_duration: d.exchange_type === "RENT" ? (d.rental_duration ?? null) : null,
      condition: d.condition,
      quantity: d.quantity,
      department: d.department ?? null,
      semester: d.semester ?? null,
      preferred_location: d.preferred_location,
      additional_instructions: d.additional_instructions || null,
      exchange_wishlist:
        d.exchange_type === "EXCHANGE" ? d.exchange_wishlist || null : null,
    },
    files
  );

  if (res.error || !res.listingId) {
    return { error: res.error ?? "Failed to create listing." };
  }

  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/my-listings");
  revalidatePath("/dashboard");
  redirect(`/listings/${res.listingId}`);
}

export async function updateListingAction(
  listingId: string,
  formData: FormData
): Promise<ListingActionResult> {
  const ctx = await requireCampusUser(`/listings/${listingId}/edit`);
  const parsed = parseListingFormData(formData);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check listing fields.",
    };
  }

  const removeIds = formData
    .getAll("remove_image_ids")
    .map((v) => String(v))
    .filter(Boolean);

  const newFiles = formData
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);

  if (newFiles.length > MAX_LISTING_IMAGES) {
    return { error: `Maximum ${MAX_LISTING_IMAGES} photos allowed.` };
  }
  for (const file of newFiles) {
    const fileErr = validateImageFile(file, MAX_LISTING_IMAGE_BYTES);
    if (fileErr) return { error: fileErr };
  }

  const d = parsed.data;
  const res = await updateListingRecord(
    listingId,
    ctx.userId,
    {
      category_id: d.category_id,
      subcategory: d.subcategory || null,
      title: d.title,
      description: d.description,
      exchange_type: d.exchange_type,
      price: d.exchange_type === "SELL" || d.exchange_type === "BUY" ? (d.price ?? null) : null,
      rental_price: d.exchange_type === "RENT" ? (d.rental_price ?? null) : null,
      rental_duration: d.exchange_type === "RENT" ? (d.rental_duration ?? null) : null,
      condition: d.condition,
      quantity: d.quantity,
      availability_status: d.availability_status,
      department: d.department ?? null,
      semester: d.semester ?? null,
      preferred_location: d.preferred_location,
      additional_instructions: d.additional_instructions || null,
      exchange_wishlist:
        d.exchange_type === "EXCHANGE" ? d.exchange_wishlist || null : null,
    },
    newFiles,
    removeIds
  );

  if (res.error) return { error: res.error };

  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/my-listings");
  revalidatePath(`/listings/${listingId}`);
  redirect(`/listings/${listingId}`);
}

export async function updateListingStatusAction(
  listingId: string,
  status: AvailabilityStatus
): Promise<{ error?: string }> {
  const ctx = await requireCampusUser("/my-listings");
  const allowed: AvailabilityStatus[] = [
    "available",
    "paused",
    "unavailable",
    "completed",
  ];
  if (!allowed.includes(status)) {
    return { error: "Invalid listing status." };
  }

  const res = await updateListingStatusRecord(listingId, ctx.userId, status);
  if (res.error) return res;

  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/my-listings");
  revalidatePath(`/listings/${listingId}`);
  return {};
}

export async function deleteListingAction(
  listingId: string
): Promise<{ error?: string }> {
  const ctx = await requireCampusUser("/my-listings");
  const res = await deleteListingRecord(listingId, ctx.userId);
  if (res.error) return res;

  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/my-listings");
  revalidatePath("/dashboard");
  return {};
}

export async function toggleSaveListingAction(
  listingId: string
): Promise<{ saved?: boolean; error?: string }> {
  const { getCurrentAuthContext } = await import("@/lib/auth");
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return { error: "Sign in with a demo account to bookmark listings." };
  }

  const res = await toggleSaveListingRecord(ctx.userId, listingId);
  revalidatePath("/saved");
  revalidatePath("/dashboard");
  return res;
}

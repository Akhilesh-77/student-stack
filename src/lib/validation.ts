import { z } from "zod";
import { DEPARTMENTS, EXCHANGE_TYPES, ITEM_CONDITIONS } from "@/lib/utils";
import { ALLOWED_COLLEGE_DOMAIN } from "@/lib/env";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_LISTING_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AVATAR_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_LISTING_IMAGES = 5;

export const collegeEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .refine(
    (email) => email.endsWith(`@${ALLOWED_COLLEGE_DOMAIN}`),
    `Only verified @${ALLOWED_COLLEGE_DOMAIN} college email addresses are permitted`
  );

export const onboardingSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be under 100 characters"),
  department: z.enum(DEPARTMENTS, {
    message: "Please select your department",
  }),
  academic_year: z.coerce
    .number()
    .int()
    .min(1, "Academic year must be between 1 and 5")
    .max(5, "Academic year must be between 1 and 5"),
  semester: z.coerce
    .number()
    .int()
    .min(1, "Semester must be between 1 and 8")
    .max(8, "Semester must be between 1 and 8"),
  contact_preference: z.enum(["in_app", "email_and_in_app"]),
  bio: z
    .string()
    .trim()
    .max(400, "Bio must be under 400 characters")
    .optional()
    .or(z.literal("")),
});

export const listingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Item title must be at least 3 characters")
      .max(140, "Item title cannot exceed 140 characters"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(4000, "Description cannot exceed 4000 characters"),
    category_id: z.string().uuid("Please choose a valid category"),
    subcategory: z
      .string()
      .trim()
      .max(60, "Subcategory must be under 60 characters")
      .optional()
      .or(z.literal("")),
    exchange_type: z.enum(EXCHANGE_TYPES),
    price: z.coerce
      .number()
      .min(0, "Price cannot be negative")
      .max(500000, "Price exceeds campus listing cap")
      .nullable()
      .optional(),
    rental_price: z.coerce
      .number()
      .min(0, "Rental price cannot be negative")
      .max(100000, "Rental price exceeds cap")
      .nullable()
      .optional(),
    rental_duration: z
      .enum(["per_day", "per_week", "per_month", "per_semester"])
      .nullable()
      .optional(),
    condition: z.enum(ITEM_CONDITIONS),
    quantity: z.coerce
      .number()
      .int()
      .min(1, "Quantity must be at least 1")
      .max(100, "Quantity cannot exceed 100"),
    availability_status: z
      .enum(["available", "paused", "unavailable", "reserved", "completed"])
      .default("available"),
    department: z.enum(DEPARTMENTS).nullable().optional(),
    semester: z.coerce.number().int().min(1).max(8).nullable().optional(),
    preferred_location: z
      .string()
      .trim()
      .min(2, "Specify a campus meetup location (e.g., Library Block)")
      .max(120, "Location must be under 120 characters"),
    additional_instructions: z
      .string()
      .trim()
      .max(1000, "Instructions must be under 1000 characters")
      .optional()
      .or(z.literal("")),
    exchange_wishlist: z
      .string()
      .trim()
      .max(300, "Exchange wishlist must be under 300 characters")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.exchange_type === "SELL" && (data.price === null || data.price === undefined || data.price <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Enter a valid selling price greater than 0",
      });
    }
    if (data.exchange_type === "RENT") {
      if (data.rental_price === null || data.rental_price === undefined || data.rental_price <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rental_price"],
          message: "Enter a valid rental price greater than 0",
        });
      }
      if (!data.rental_duration) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rental_duration"],
          message: "Select a rental duration unit",
        });
      }
    }
  });

export const createRequestSchema = z.object({
  listing_id: z.string().uuid("Invalid listing reference"),
  message: z
    .string()
    .trim()
    .min(3, "Include a short note for the student")
    .max(1500, "Message is too long"),
  proposed_price: z.coerce.number().min(0).max(500000).nullable().optional(),
  proposed_duration: z.string().trim().max(100).optional().or(z.literal("")),
  expected_return_date: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => {
      if (!val) return true;
      const parsed = Date.parse(val);
      return !Number.isNaN(parsed);
    }, "Invalid return date"),
});

export const messageSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export const reviewSchema = z.object({
  request_id: z.string().uuid(),
  reviewee_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(1000, "Feedback must be under 1000 characters")
    .optional()
    .or(z.literal("")),
});

export const reportSchema = z
  .object({
    reported_listing_id: z.string().uuid().nullable().optional(),
    reported_user_id: z.string().uuid().nullable().optional(),
    reason: z.enum([
      "prohibited_item",
      "misleading_info",
      "spam_or_scam",
      "harassment",
      "unsafe_exchange",
      "impersonation",
      "other",
    ]),
    details: z
      .string()
      .trim()
      .min(10, "Please provide at least 10 characters of context")
      .max(2000, "Details must be under 2000 characters"),
  })
  .refine(
    (data) => Boolean(data.reported_listing_id || data.reported_user_id),
    "A listing or user must be specified"
  );

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  icon_name: z.string().trim().min(1).max(40).default("Package"),
  accent_color: z.string().trim().min(1).max(40).default("electric-blue"),
  sort_order: z.coerce.number().int().min(0).max(999).default(10),
  is_active: z.boolean().default(true),
});

export function validateImageFile(
  file: File,
  maxBytes: number = MAX_LISTING_IMAGE_BYTES
): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return `${file.name}: Only JPEG, PNG, and WebP images are allowed.`;
  }
  if (file.size > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    return `${file.name}: Image must be smaller than ${mb} MB.`;
  }
  return null;
}

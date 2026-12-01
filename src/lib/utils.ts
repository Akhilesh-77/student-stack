import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const EXCHANGE_TYPES = [
  "SELL",
  "BUY",
  "RENT",
  "BORROW",
  "EXCHANGE",
  "DONATE",
] as const;

export type ExchangeType = (typeof EXCHANGE_TYPES)[number];

export const ITEM_CONDITIONS = [
  "Brand New",
  "Like New",
  "Good",
  "Fair",
  "Needs Repair",
] as const;

export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

export const DEPARTMENTS = [
  "CSE",
  "ISE",
  "ECE",
  "EEE",
  "ETE",
  "EI",
  "ME",
  "CV",
  "AE",
  "BT",
  "CH",
  "IEM",
  "AI&ML",
  "CY",
  "MCA",
  "MTech",
  "Other",
] as const;

export const RENTAL_DURATIONS = [
  { value: "per_day", label: "Per Day" },
  { value: "per_week", label: "Per Week" },
  { value: "per_month", label: "Per Month" },
  { value: "per_semester", label: "Per Semester" },
] as const;

export const EXCHANGE_TYPE_META: Record<
  ExchangeType,
  {
    label: string;
    shortLabel: string;
    actionLabel: string;
    badgeClass: string;
    tileClass: string;
    frameClass: string;
    description: string;
  }
> = {
  SELL: {
    label: "For Sale",
    shortLabel: "Sell",
    actionLabel: "Request to Buy",
    badgeClass: "bg-[#FFE500] text-[#151515] border-[#151515]",
    tileClass: "bg-[#FFE500] text-[#151515]",
    frameClass: "bg-[#FFF7AE]",
    description: "Purchase pre-owned academic gear directly from a peer.",
  },
  BUY: {
    label: "Looking to Buy",
    shortLabel: "Buy",
    actionLabel: "Offer Item",
    badgeClass: "bg-[#20C5DC] text-[#151515] border-[#151515]",
    tileClass: "bg-[#20C5DC] text-[#151515]",
    frameClass: "bg-[#CCF4FA]",
    description: "Student is actively seeking this item on campus.",
  },
  RENT: {
    label: "For Rent",
    shortLabel: "Rent",
    actionLabel: "Request to Rent",
    badgeClass: "bg-[#8954F6] text-white border-[#151515]",
    tileClass: "bg-[#8954F6] text-white",
    frameClass: "bg-[#E6DCFF]",
    description: "Short-term rental for exams, labs, or semester projects.",
  },
  BORROW: {
    label: "Free to Borrow",
    shortLabel: "Borrow",
    actionLabel: "Request to Borrow",
    badgeClass: "bg-[#36DDA5] text-[#151515] border-[#151515]",
    tileClass: "bg-[#36DDA5] text-[#151515]",
    frameClass: "bg-[#CDF9EA]",
    description: "Borrow temporarily with an agreed campus return date.",
  },
  EXCHANGE: {
    label: "Exchange / Swap",
    shortLabel: "Exchange",
    actionLabel: "Propose an Exchange",
    badgeClass: "bg-[#FF438F] text-white border-[#151515]",
    tileClass: "bg-[#FF438F] text-white",
    frameClass: "bg-[#FFD4E6]",
    description: "Trade directly for another useful academic resource.",
  },
  DONATE: {
    label: "Donate (Free)",
    shortLabel: "Donate",
    actionLabel: "Request Donation",
    badgeClass: "bg-[#FFFFFF] text-[#151515] border-[#151515]",
    tileClass: "bg-[#FAF7EF] text-[#151515]",
    frameClass: "bg-[#F3EFE2]",
    description: "Free handover to keep usable resources out of waste.",
  },
};

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Free";
  }
  if (amount === 0) return "Free";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatListingPrice(listing: {
  exchange_type: ExchangeType;
  price?: number | null;
  rental_price?: number | null;
  rental_duration?: string | null;
}): string {
  if (listing.exchange_type === "DONATE" || listing.exchange_type === "BORROW") {
    return "Free";
  }
  if (listing.exchange_type === "EXCHANGE") {
    return "Swap / Trade";
  }
  if (listing.exchange_type === "RENT") {
    const unit =
      RENTAL_DURATIONS.find((d) => d.value === listing.rental_duration)?.label ??
      "Per Week";
    return `${formatINR(listing.rental_price ?? listing.price)} / ${unit
      .replace("Per ", "")
      .toLowerCase()}`;
  }
  return listing.price ? formatINR(listing.price) : "Negotiable";
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

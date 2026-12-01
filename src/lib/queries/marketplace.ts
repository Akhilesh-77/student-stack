import "server-only";
import {
  getHomepageSections,
  getImpactMetrics,
  getListingDetail,
  getRecommendedListings,
  getSavedListingIds,
  listCategories,
  listExploreListings,
  type ExploreQueryInput,
} from "@/lib/data-store";

export type ExploreFilters = ExploreQueryInput;

export async function getActiveCategories() {
  return listCategories(false);
}

export async function getExploreListings(filters: ExploreFilters = {}) {
  return listExploreListings(filters);
}

export async function getListingById(id: string, viewerId?: string | null) {
  return getListingDetail(id, viewerId);
}

export async function getUserSavedListingIds(userId: string) {
  return getSavedListingIds(userId);
}

export async function getHomepageData() {
  return getHomepageSections();
}

export async function getPlatformImpactMetrics() {
  return getImpactMetrics();
}

export async function getSmartRecommendations(
  userId: string,
  department: string | null,
  limit = 4
) {
  return getRecommendedListings(userId, department, limit);
}

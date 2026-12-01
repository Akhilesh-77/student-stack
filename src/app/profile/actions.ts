"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCampusUser } from "@/lib/auth";
import {
  MAX_AVATAR_IMAGE_BYTES,
  onboardingSchema,
  validateImageFile,
} from "@/lib/validation";
import { updateProfileRecord } from "@/lib/data-store";

export async function updateProfileAction(
  formData: FormData
): Promise<{ error?: string; success?: string }> {
  const ctx = await requireCampusUser("/profile/edit");

  const parsed = onboardingSchema.safeParse({
    full_name: formData.get("full_name"),
    department: formData.get("department"),
    academic_year: formData.get("academic_year"),
    semester: formData.get("semester"),
    contact_preference: formData.get("contact_preference"),
    bio: formData.get("bio") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your profile fields.",
    };
  }

  const avatarFile = formData.get("avatar");
  const validAvatarFile =
    avatarFile instanceof File && avatarFile.size > 0 ? avatarFile : null;

  if (validAvatarFile) {
    const fileErr = validateImageFile(validAvatarFile, MAX_AVATAR_IMAGE_BYTES);
    if (fileErr) return { error: fileErr };
  }

  const res = await updateProfileRecord(
    ctx.userId,
    {
      full_name: parsed.data.full_name,
      department: parsed.data.department,
      academic_year: parsed.data.academic_year,
      semester: parsed.data.semester,
      contact_preference: parsed.data.contact_preference,
      bio: parsed.data.bio || null,
    },
    validAvatarFile
  );

  if (res.error) return { error: res.error };

  revalidatePath("/profile");
  revalidatePath(`/profile/${ctx.userId}`);
  revalidatePath("/", "layout");
  redirect("/profile");
}

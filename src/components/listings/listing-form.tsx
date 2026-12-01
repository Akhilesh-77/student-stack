"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEPARTMENTS,
  EXCHANGE_TYPE_META,
  EXCHANGE_TYPES,
  ITEM_CONDITIONS,
  RENTAL_DURATIONS,
  type ExchangeType,
} from "@/lib/utils";
import {
  MAX_LISTING_IMAGE_BYTES,
  MAX_LISTING_IMAGES,
  validateImageFile,
} from "@/lib/validation";
import {
  createListingAction,
  updateListingAction,
} from "@/app/listings/actions";
import type { Category, Listing } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface ListingFormProps {
  categories: Category[];
  listing?: Listing;
}

export function ListingForm({ categories, listing }: ListingFormProps) {
  const isEdit = Boolean(listing);
  const [exchangeType, setExchangeType] = useState<ExchangeType>(
    listing?.exchange_type ?? "SELL"
  );
  const [title, setTitle] = useState(listing?.title ?? "");
  const [categoryId, setCategoryId] = useState(
    listing?.category_id ?? categories[0]?.id ?? ""
  );
  const [condition, setCondition] = useState(listing?.condition ?? "Like New");
  const [department, setDepartment] = useState(listing?.department ?? "");
  const [location, setLocation] = useState(listing?.preferred_location ?? "");
  const [description, setDescription] = useState(listing?.description ?? "");
  const [aiLoading, setAiLoading] = useState(false);

  const [existingImages, setExistingImages] = useState(listing?.images ?? []);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleGenerateDescription() {
    if (title.trim().length < 2) {
      toast.error("Enter an item title first so AI can craft a description.");
      return;
    }
    setAiLoading(true);
    try {
      const catName =
        categories.find((c) => c.id === categoryId)?.name ?? "Academic Resource";
      const res = await fetch("/api/ai/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          condition,
          categoryName: catName,
          exchangeType,
          department,
          preferredLocation: location,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.description) {
        toast.error(data.error ?? "Unable to generate description.");
      } else {
        setDescription(data.description);
        toast.success("AI description generated! Feel free to customize it.");
      }
    } catch {
      toast.error("Network error while generating description.");
    } finally {
      setAiLoading(false);
    }
  }

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const incoming = Array.from(e.target.files ?? []);
    if (incoming.length === 0) return;

    const totalCount =
      existingImages.length + selectedFiles.length + incoming.length;
    if (totalCount > MAX_LISTING_IMAGES) {
      setError(`Maximum ${MAX_LISTING_IMAGES} photos allowed per listing.`);
      return;
    }

    for (const file of incoming) {
      const err = validateImageFile(file, MAX_LISTING_IMAGE_BYTES);
      if (err) {
        setError(err);
        return;
      }
    }

    setSelectedFiles((prev) => [...prev, ...incoming]);
    setPreviewUrls((prev) => [
      ...prev,
      ...incoming.map((f) => URL.createObjectURL(f)),
    ]);
  }

  function removeNewFile(index: number) {
    URL.revokeObjectURL(previewUrls[index]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  }

  function removeExistingImage(id: string) {
    setExistingImages((prev) => prev.filter((img) => img.id !== id));
    setRemovedImageIds((prev) => [...prev, id]);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.delete("images");
    selectedFiles.forEach((file) => formData.append("images", file));
    removedImageIds.forEach((id) => formData.append("remove_image_ids", id));

    startTransition(async () => {
      const res =
        isEdit && listing
          ? await updateListingAction(listing.id, formData)
          : await createListingAction(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-coral/50 bg-rose-50 p-4 text-sm text-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>1. Exchange Mode &amp; Basics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Exchange Type *</Label>
            <input type="hidden" name="exchange_type" value={exchangeType} />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {EXCHANGE_TYPES.map((type) => {
                const meta = EXCHANGE_TYPE_META[type];
                const selected = exchangeType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setExchangeType(type)}
                    className={`rounded-2xl border-2 border-[#151515] p-3.5 text-left transition-all cursor-pointer ${
                      selected
                        ? `${meta.tileClass} shadow-[4px_4px_0px_#151515]`
                        : "bg-card hover:bg-[#FAF7EF] dark:hover:bg-muted"
                    }`}
                  >
                    <p className="text-sm font-black">{meta.label}</p>
                    <p className="mt-0.5 text-[11px] font-semibold opacity-80 line-clamp-2">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="title">Item Title *</Label>
              <Input
                id="title"
                name="title"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Casio fx-991EX ClassWiz Scientific Calculator"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category_id">Category *</Label>
              <Select
                id="category_id"
                name="category_id"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subcategory">Subcategory (Optional)</Label>
              <Input
                id="subcategory"
                name="subcategory"
                maxLength={60}
                defaultValue={listing?.subcategory ?? ""}
                placeholder="e.g., Microcontroller, Digital Multimeter"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="description">Description *</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="purple"
                  disabled={aiLoading}
                  onClick={handleGenerateDescription}
                >
                  {aiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#FFE500]" />
                  )}
                  Generate Description with AI
                </Button>
              </div>
              <Textarea
                id="description"
                name="description"
                required
                minLength={10}
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe condition, included accessories, specs — or click 'Generate Description with AI' above!"
                className="min-h-[140px]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Pricing, Condition &amp; Meetup</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {(exchangeType === "SELL" || exchangeType === "BUY") && (
            <div className="space-y-2">
              <Label htmlFor="price">
                {exchangeType === "SELL" ? "Selling Price (₹) *" : "Target Budget (₹)"}
              </Label>
              <Input
                id="price"
                name="price"
                type="number"
                min={0}
                step="1"
                required={exchangeType === "SELL"}
                defaultValue={listing?.price ?? ""}
                placeholder="e.g., 450"
              />
            </div>
          )}

          {exchangeType === "RENT" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="rental_price">Rental Price (₹) *</Label>
                <Input
                  id="rental_price"
                  name="rental_price"
                  type="number"
                  min={1}
                  step="1"
                  required
                  defaultValue={listing?.rental_price ?? ""}
                  placeholder="e.g., 90"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rental_duration">Rental Duration Unit *</Label>
                <Select
                  id="rental_duration"
                  name="rental_duration"
                  required
                  defaultValue={listing?.rental_duration ?? "per_week"}
                >
                  {RENTAL_DURATIONS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </Select>
              </div>
            </>
          )}

          {exchangeType === "EXCHANGE" && (
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="exchange_wishlist">What would you like in exchange?</Label>
              <Input
                id="exchange_wishlist"
                name="exchange_wishlist"
                maxLength={300}
                defaultValue={listing?.exchange_wishlist ?? ""}
                placeholder="e.g., Arduino sensors, 4th Sem DAA textbook, or Breadboard kit"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="condition">Item Condition *</Label>
            <Select
              id="condition"
              name="condition"
              required
              value={condition}
              onChange={(e) => setCondition(e.target.value as typeof condition)}
            >
              {ITEM_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity *</Label>
            <Input
              id="quantity"
              name="quantity"
              type="number"
              min={1}
              max={100}
              required
              defaultValue={listing?.quantity ?? 1}
            />
          </div>

          {isEdit && (
            <div className="space-y-2">
              <Label htmlFor="availability_status">Availability Status</Label>
              <Select
                id="availability_status"
                name="availability_status"
                defaultValue={listing?.availability_status ?? "available"}
              >
                <option value="available">Available</option>
                <option value="paused">Paused</option>
                <option value="unavailable">Unavailable</option>
                <option value="completed">Completed / Exchanged</option>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="department">Branch / Department (Optional)</Label>
            <Select
              id="department"
              name="department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">All Branches</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="semester">Relevant Semester (Optional)</Label>
            <Select
              id="semester"
              name="semester"
              defaultValue={listing?.semester ? String(listing.semester) : ""}
            >
              <option value="">Any Semester</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="preferred_location">Preferred Campus Exchange Location *</Label>
            <Input
              id="preferred_location"
              name="preferred_location"
              required
              minLength={2}
              maxLength={120}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Main Library Foyer, ECE Block Ground Floor, Food Court"
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="additional_instructions">
              Additional Instructions (Optional)
            </Label>
            <Textarea
              id="additional_instructions"
              name="additional_instructions"
              maxLength={1000}
              defaultValue={listing?.additional_instructions ?? ""}
              placeholder="e.g., Available weekdays 1:00 PM – 2:00 PM between classes."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Photos (Up to {MAX_LISTING_IMAGES} images, max 5 MB each)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary/35 bg-muted/40 p-6 text-center hover:border-primary hover:bg-muted/70 transition-colors cursor-pointer">
            <UploadCloud className="h-8 w-8 text-primary mb-2" />
            <span className="text-sm font-bold">
              Click to upload JPEG, PNG, or WebP photos
            </span>
            <span className="mt-1 text-xs text-muted-foreground">
              Clear photos help fellow students verify condition before meeting on campus
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={handleFilesChange}
            />
          </label>

          {(existingImages.length > 0 || previewUrls.length > 0) && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {existingImages.map((img) => (
                <div
                  key={img.id}
                  className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                >
                  <Image
                    src={img.public_url}
                    alt="Listing photo"
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img.id)}
                    aria-label="Remove existing image"
                    className="absolute right-1.5 top-1.5 rounded-full bg-rose-600 p-1.5 text-white shadow-md hover:bg-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {previewUrls.map((url, idx) => (
                <div
                  key={url}
                  className="relative aspect-square overflow-hidden rounded-xl border border-primary/40 bg-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`New upload ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewFile(idx)}
                    aria-label="Remove image"
                    className="absolute right-1.5 top-1.5 rounded-full bg-rose-600 p-1.5 text-white shadow-md hover:bg-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {existingImages.length === 0 && previewUrls.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ImagePlus className="h-4 w-4" />
              <span>Photos are optional, but listings with photos get faster responses.</span>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
        <Button type="submit" size="lg" variant="yellow" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? "Save Listing Changes" : "Publish Resource Listing"}
        </Button>
      </div>
    </form>
  );
}

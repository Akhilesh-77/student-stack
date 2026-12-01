"use client";

import { useState } from "react";
import Image from "next/image";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ListingImage } from "@/types/database";

export function ListingGallery({
  images,
  title,
}: {
  images: ListingImage[];
  title: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="pop-card aspect-[4/3] w-full rounded-3xl bg-[#FFF4A3] flex flex-col items-center justify-center gap-2 text-[#151515]">
        <Package className="h-14 w-14" />
        <p className="text-sm font-extrabold">No photos provided by seller</p>
      </div>
    );
  }

  const active = images[selectedIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="pop-card relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-[#FAF7EF]">
        <Image
          src={active.public_url}
          alt={`${title} image ${selectedIndex + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover"
        />
      </div>

      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={cn(
                "relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#151515] transition-all cursor-pointer",
                idx === selectedIndex
                  ? "ring-2 ring-[#FFE500] shadow-[3px_3px_0px_#151515]"
                  : "opacity-75 hover:opacity-100"
              )}
            >
              <Image
                src={img.public_url}
                alt={`${title} thumbnail ${idx + 1}`}
                fill
                sizes="96px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

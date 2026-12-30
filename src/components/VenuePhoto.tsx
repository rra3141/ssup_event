"use client";

import React, { useState } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface VenuePhotoProps {
  src: string;
  alt: string;
  caption: string;
  expectedFilename: string;
  className?: string;
}

/**
 * Displays the authentic venue photograph from `/public/assets/`.
 * Never substitutes unrelated stock imagery if the file is awaiting upload.
 */
export function VenuePhoto({
  src,
  alt,
  caption,
  expectedFilename,
  className,
}: VenuePhotoProps) {
  const [missing, setMissing] = useState(false);

  return (
    <figure className={cn("group overflow-hidden rounded-xl border border-ivory-line bg-white shadow-card", className)}>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-navy/5">
        {!missing ? (
          <img
            src={src}
            alt={alt}
            onError={() => setMissing(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-ivory to-ivory-warm border-b border-dashed border-navy/20">
            <div className="rounded-full bg-navy/10 p-3 mb-3">
              <ImageIcon className="h-6 w-6 text-navy/60" />
            </div>
            <p className="text-sm font-semibold text-navy">{caption}</p>
            <p className="mt-1 text-xs text-navy/65 max-w-xs">
              Awaiting uploaded photograph. Place file at{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-[11px] font-mono border border-ivory-line">
                public/assets/{expectedFilename}
              </code>
            </p>
          </div>
        )}
      </div>
      <figcaption className="flex items-center justify-between px-4 py-3 text-sm font-medium text-navy bg-white border-t border-ivory-line">
        <span>{caption}</span>
        <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
      </figcaption>
    </figure>
  );
}

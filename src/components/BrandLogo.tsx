"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "light" | "dark";
}

const sizeMap = {
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-20 w-20",
  xl: "h-28 w-28 sm:h-36 sm:w-36",
};

/**
 * Renders the EXACT uploaded official SSUP logo from `/public/assets/ssup-logo.png`.
 * Never distorts, recolors, or redraws the eagle logo.
 * If the uploaded logo file has not been placed into `public/assets/` yet,
 * renders a neutral labeled slot instead of fabricating artwork.
 */
export function BrandLogo({
  className,
  size = "md",
  variant = "light",
}: BrandLogoProps) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div
        className={cn(
          sizeMap[size],
          "shrink-0 rounded-full border-2 border-dashed flex flex-col items-center justify-center text-center p-1 select-none",
          variant === "dark"
            ? "border-gold/70 bg-navy-light/50 text-gold-light"
            : "border-navy/35 bg-ivory-warm text-navy/80",
          className
        )}
        title="Place official SSUP logo at public/assets/ssup-logo.png"
      >
        <span className="font-serif font-bold text-[10px] sm:text-xs tracking-wider leading-tight">
          SSUP
        </span>
        {(size === "lg" || size === "xl") && (
          <span className="text-[8px] sm:text-[9px] leading-tight mt-0.5 opacity-80">
            Official Logo
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src="/assets/ssup-logo.png"
      alt="Official logo of Sudanese Students Union in Pakistan and its Associations (SSUP)"
      onError={() => setMissing(true)}
      className={cn(
        sizeMap[size],
        "object-contain shrink-0 select-none rounded-md",
        className
      )}
    />
  );
}

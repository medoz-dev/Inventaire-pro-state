"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

export const OFFICIAL_LOGO_URL =
  "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

interface BrandMarkProps {
  compact?: boolean;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

export default function BrandMark({
  compact = false,
  showWordmark = true,
  className,
  wordmarkClassName,
}: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <span className={cn("inline-flex items-center gap-2.5 whitespace-nowrap shrink-0", className)}>
      {!imgError ? (
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Logo Inventaire Pro"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={cn(
            "object-contain shrink-0",
            compact ? "h-6 w-6" : "h-9 w-9"
          )}
        />
      ) : (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          className={cn("shrink-0", compact ? "h-6 w-6" : "h-9 w-9")}
          fill="none"
        >
          <path
            d="M11 8H19M15 8V32M11 32H19"
            stroke="#0A192F"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M24.5 6H27.5V11L31 15.2V31.5C31 32.9 29.9 34 28.5 34H23.5C22.1 34 21 32.9 21 31.5V15.2L24.5 11V6Z"
            stroke="#C6922D"
            strokeWidth="2.2"
            fill="#F8FAFC"
          />
          <path
            d="M23.5 19.5H28.5M23.5 24H28.5M24.5 28.5H27.5"
            stroke="#0A192F"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      )}
      {showWordmark && (
        <span
          className={cn(
            "font-headline font-extrabold tracking-tight text-[#0A192F] whitespace-nowrap shrink-0",
            compact ? "text-xs" : "text-lg",
            wordmarkClassName
          )}
        >
          Inventaire Pro
        </span>
      )}
    </span>
  );
}

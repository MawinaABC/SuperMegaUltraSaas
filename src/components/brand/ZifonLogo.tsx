import React from "react";
import { cn } from "@/lib/utils";

interface ZifonLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "dark" | "light";
  showDot?: boolean;
}

export function ZifonMark({
  className,
  size = 24,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="zifonPlusGrad" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A6A2FF" />
          <stop offset="50%" stopColor="#726AF8" />
          <stop offset="100%" stopColor="#564AE6" />
        </linearGradient>
      </defs>
      <path
        d="M13.2 4.5C13.2 3.12 14.32 2 15.7 2H17.3C18.68 2 19.8 3.12 19.8 4.5V10.6C19.8 11.48 20.52 12.2 21.4 12.2H27.5C28.88 12.2 30 13.32 30 14.7V16.3C30 17.68 28.88 18.8 27.5 18.8H21.4C20.52 18.8 19.8 19.52 19.8 20.4V26.5C19.8 27.88 18.68 29 17.3 29H15.7C14.32 29 13.2 27.88 13.2 26.5V20.4C13.2 19.52 12.48 18.8 11.6 18.8H5.5C4.12 18.8 3 17.68 3 16.3V14.7C3 13.32 4.12 12.2 5.5 12.2H11.6C12.48 12.2 13.2 11.48 13.2 10.6V4.5Z"
        fill="url(#zifonPlusGrad)"
      />
    </svg>
  );
}

export function ZifonLogo({
  className,
  size = "md",
  variant = "dark",
  showDot = false,
}: ZifonLogoProps) {
  const markSize = size === "sm" ? 20 : size === "lg" ? 28 : 24;
  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-2xl"
      : "text-xl";

  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight select-none", className)}>
      <ZifonMark size={markSize} />
      <span
        className={cn(
          textSize,
          variant === "light" ? "text-[#14162b]" : "text-white"
        )}
      >
        Zifon{showDot ? "." : ""}
      </span>
    </span>
  );
}

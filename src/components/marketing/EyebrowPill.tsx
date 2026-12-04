import React from "react";
import { cn } from "@/lib/utils";

interface EyebrowPillProps {
  label: string;
  icon: React.ReactNode;
  className?: string;
}

export function EyebrowPill({ label, icon, className }: EyebrowPillProps) {
  return (
    <div
      className={cn(
        "zifon-eyebrow inline-flex items-center gap-2.5 rounded-full p-1 pr-4 text-xs font-medium text-white",
        className
      )}
    >
      <span className="flex h-6 w-8 items-center justify-center rounded-full bg-white text-[#635bff] shadow-sm">
        {icon}
      </span>
      <span className="tracking-[-0.01em]">{label}</span>
    </div>
  );
}

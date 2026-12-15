"use client";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
type V = "primary" | "secondary" | "ghost" | "danger" | "outline";
export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: V; size?: "sm" | "md" | "icon" }>(
  ({ className, variant = "secondary", size = "md", ...p }, ref) => (
    <button ref={ref} {...p} className={cn(
      "inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:opacity-45 disabled:pointer-events-none select-none",
      size === "sm" && "h-7 px-2 text-[12px]", size === "md" && "h-8 px-3 text-[13px]", size === "icon" && "h-8 w-8",
      variant === "primary" && "bg-brand-600 text-white hover:bg-brand-700 shadow-sm",
      variant === "secondary" && "bg-white border border-line text-ink hover:bg-gray-50 shadow-[0_1px_0_rgba(0,0,0,0.03)]",
      variant === "outline" && "border border-brand-600 text-brand-600 hover:bg-brand-50",
      variant === "ghost" && "text-muted hover:bg-gray-100 hover:text-ink",
      variant === "danger" && "bg-red-600 text-white hover:bg-red-700",
      className)} />
  ));
Button.displayName = "Button";

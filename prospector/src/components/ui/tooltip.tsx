"use client";
import * as T from "@radix-ui/react-tooltip";
export const TooltipProvider = T.Provider;
export function Tip({ label, children, side = "right", disabled }: { label: string; children: React.ReactNode; side?: "right" | "top" | "bottom" | "left"; disabled?: boolean }) {
  if (disabled) return <>{children}</>;
  return <T.Root delayDuration={250}><T.Trigger asChild>{children}</T.Trigger><T.Portal><T.Content side={side} sideOffset={6} className="z-[60] rounded-md bg-gray-900 px-2 py-1 text-[12px] text-white shadow animate-in">{label}</T.Content></T.Portal></T.Root>;
}

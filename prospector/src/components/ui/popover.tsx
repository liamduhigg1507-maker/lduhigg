"use client";
import * as P from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";
export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export function PopoverContent({ className, ...p }: React.ComponentProps<typeof P.Content>) {
  return <P.Portal><P.Content sideOffset={4} align="start" {...p} className={cn("z-50 rounded-lg border border-line bg-white shadow-lg animate-in", className)} /></P.Portal>;
}

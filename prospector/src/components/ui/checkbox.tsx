"use client";
import * as C from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
export function Checkbox({ checked, onCheckedChange, className, label, ...rest }: { checked: boolean | "indeterminate"; onCheckedChange: (v: boolean) => void; className?: string; label?: string } & Omit<React.ComponentProps<typeof C.Root>, "checked" | "onCheckedChange">) {
  return (
    <C.Root {...rest} aria-label={label} checked={checked} onCheckedChange={(v) => onCheckedChange(v === true)} onClick={(e) => e.stopPropagation()}
      className={cn("h-[15px] w-[15px] shrink-0 rounded-[4px] border border-gray-300 bg-white flex items-center justify-center data-[state=checked]:bg-brand-600 data-[state=checked]:border-brand-600 data-[state=indeterminate]:bg-brand-600 data-[state=indeterminate]:border-brand-600 hover:border-gray-400", className)}>
      <C.Indicator>{checked === "indeterminate" ? <Minus className="h-3 w-3 text-white" strokeWidth={3} /> : <Check className="h-3 w-3 text-white" strokeWidth={3} />}</C.Indicator>
    </C.Root>
  );
}

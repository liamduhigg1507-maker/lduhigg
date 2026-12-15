"use client";
import * as D from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";
export const Menu = D.Root;
export const MenuTrigger = D.Trigger;
export function MenuContent({ className, align = "end", ...p }: React.ComponentProps<typeof D.Content>) {
  return <D.Portal><D.Content align={align} sideOffset={4} {...p} className={cn("z-50 min-w-[180px] rounded-lg border border-line bg-white p-1 shadow-lg shadow-black/5 animate-in", className)} /></D.Portal>;
}
export function MenuItem({ className, danger, ...p }: React.ComponentProps<typeof D.Item> & { danger?: boolean }) {
  return <D.Item {...p} className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] outline-none data-[highlighted]:bg-gray-100 data-[disabled]:opacity-40 data-[disabled]:pointer-events-none", danger && "text-red-600", className)} />;
}
export function MenuCheckItem({ className, children, ...p }: React.ComponentProps<typeof D.CheckboxItem>) {
  return <D.CheckboxItem {...p} className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] outline-none data-[highlighted]:bg-gray-100", className)}>
    <span className={cn("h-3.5 w-3.5 rounded-[3px] border flex items-center justify-center text-[9px]", p.checked ? "bg-brand-600 border-brand-600 text-white" : "border-gray-300")}>{p.checked ? "✓" : ""}</span>{children}
  </D.CheckboxItem>;
}
export const MenuLabel = ({ className, ...p }: React.ComponentProps<typeof D.Label>) => <D.Label {...p} className={cn("px-2 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted", className)} />;
export const MenuSep = () => <D.Separator className="my-1 h-px bg-line" />;

"use client";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
export function Dialog({ open, onOpenChange, title, description, children, footer, className }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/30 animate-in" />
        <D.Content className={cn("fixed left-1/2 top-[18%] z-50 w-[440px] max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-xl border border-line bg-white shadow-2xl animate-in", className)}>
          <div className="flex items-start justify-between px-5 pt-4">
            <div><D.Title className="text-[15px] font-semibold">{title}</D.Title>{description && <D.Description className="mt-1 text-[13px] text-muted">{description}</D.Description>}</div>
            <D.Close className="rounded p-1 text-muted hover:bg-gray-100" aria-label="Close"><X className="h-4 w-4" /></D.Close>
          </div>
          {children && <div className="px-5 py-4">{children}</div>}
          {footer && <div className="flex justify-end gap-2 border-t border-line bg-gray-50/60 px-5 py-3 rounded-b-xl">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

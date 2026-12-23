"use client";

import * as Dialog from "@radix-ui/react-dialog";

import { Sidebar } from "@/components/shell/sidebar";

export function MobileNavigation({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay data-slot="dialog-overlay" className="cba-dialog-overlay fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-[2px] md:hidden" />
        <Dialog.Content className="cba-drawer-left fixed inset-y-0 left-0 z-50 w-[286px] max-w-[85vw] border-r border-white/10 bg-navy-950 shadow-xl focus:outline-none md:hidden">
          <Dialog.Title className="sr-only">Navigation</Dialog.Title>
          <Dialog.Description className="sr-only">
            CBA application navigation
          </Dialog.Description>
          <Sidebar
            id="mobile-navigation"
            idPrefix="mobile"
            onNavigate={() => onOpenChange(false)}
            onClose={() => onOpenChange(false)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

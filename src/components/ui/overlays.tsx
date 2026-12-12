"use client";
import { Dialog as Modal } from "@base-ui/react/dialog";
import { Popover as Pop } from "@base-ui/react/popover";
import { Tooltip as Tip } from "@base-ui/react/tooltip";
import { Menu } from "@base-ui/react/menu";
import { Tabs as Tab } from "@base-ui/react/tabs";
import { X } from "lucide-react";
import type { ReactNode, ReactElement } from "react";

type Overlay = { trigger: ReactElement; children: ReactNode; title: string };
export function Dialog({
  trigger,
  title,
  children,
  sheet = false,
  open,
  onOpenChange,
  wide,
}: Overlay & {
  sheet?: boolean;
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  wide?: boolean;
}) {
  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Trigger render={trigger} />
      <Modal.Portal>
        <Modal.Backdrop className="fixed inset-0 z-40 bg-black/35" />
        <Modal.Popup
          className={
            sheet
              ? "fixed z-50 top-0 right-0 h-dvh w-88 max-w-full overflow-auto bg-surface p-6"
              : (wide ? "w-xl " : "w-96 ") +
                "popup fixed z-50 top-1/2 left-1/2 -translate-1/2 p-6 max-h-[90dvh] overflow-auto"
          }
        >
          <div className="row justify-between mb-4">
            <Modal.Title className="text-lg font-semibold">{title}</Modal.Title>
            <Modal.Close className="action" aria-label="Fechar">
              <X />
            </Modal.Close>
          </div>
          {children}
        </Modal.Popup>
      </Modal.Portal>
    </Modal.Root>
  );
}
export function Sheet(props: Overlay) {
  return <Dialog {...props} sheet />;
}
export function Popover({ trigger, title, children }: Overlay) {
  return (
    <Pop.Root>
      <Pop.Trigger render={trigger} />
      <Pop.Portal>
        <Pop.Positioner className="z-30" sideOffset={8}>
          <Pop.Popup className="popup w-64 space-y-3">
            <Pop.Title className="font-semibold">{title}</Pop.Title>
            {children}
          </Pop.Popup>
        </Pop.Positioner>
      </Pop.Portal>
    </Pop.Root>
  );
}
export function Tooltip({
  side,
  trigger,
  children,
}: Omit<Overlay, "title"> & { side?: "right" | "top" }) {
  return (
    <Tip.Root>
      <Tip.Trigger render={trigger} />
      <Tip.Portal>
        <Tip.Positioner side={side} className="z-50" sideOffset={6}>
          <Tip.Popup className="rounded-md py-1 px-2 text-xs bg-foreground text-background">
            {children}
          </Tip.Popup>
        </Tip.Positioner>
      </Tip.Portal>
    </Tip.Root>
  );
}
export function DropdownMenu({
  trigger,
  items,
}: {
  trigger: ReactElement;
  items: Record<string, () => void>;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner className="z-30" sideOffset={6}>
          <Menu.Popup className="popup p-1">
            {Object.entries(items).map(([label, action]) => (
              <Menu.Item
                className="item data-[highlighted]:bg-hover cursor-pointer"
                onClick={action}
                key={label}
              >
                {label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
export function Tabs({
  items,
  label,
}: {
  items: Record<string, ReactNode>;
  label: string;
}) {
  return (
    <Tab.Root defaultValue={Object.keys(items)[0]}>
      <Tab.List aria-label={label} className="flex gap-5 border-b">
        {Object.keys(items).map((key) => (
          <Tab.Tab key={key} value={key} className="tab">
            {key}
          </Tab.Tab>
        ))}
      </Tab.List>
      {Object.entries(items).map(([key, panel]) => (
        <Tab.Panel key={key} value={key} className="pt-5">
          {panel}
        </Tab.Panel>
      ))}
    </Tab.Root>
  );
}

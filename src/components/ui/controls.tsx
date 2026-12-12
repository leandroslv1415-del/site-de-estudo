import type { ComponentProps, ReactNode } from "react";
import { Search, Inbox, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("field", className)} {...props} />;
}
export function SearchInput(props: ComponentProps<"input">) {
  return (
    <span className="relative block">
      <Search className="absolute top-2.5 left-3 text-muted-foreground" />
      <Input type="search" className="pl-10" {...props} />
    </span>
  );
}
export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea className="field min-h-24" {...props} />;
}
export function Select(props: ComponentProps<"select">) {
  return <select className="field" {...props} />;
}
export function Checkbox(props: ComponentProps<"input">) {
  return <input type="checkbox" className="choice" {...props} />;
}
export function Switch(props: ComponentProps<"input">) {
  return (
    <input
      role="switch"
      type="checkbox"
      className="appearance-none cursor-pointer rounded-full h-5 w-9 bg-input checked:bg-primary p-0.5 before:block before:bg-surface before:size-4 before:rounded-full before:transition-transform checked:before:translate-x-4"
      {...props}
    />
  );
}
export function RadioGroup({
  options,
  name,
  label,
}: {
  options: string[];
  name: string;
  label: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2">{label}</legend>
      {options.map((o, i) => (
        <label className="row py-1" key={o}>
          <input
            type="radio"
            name={name}
            value={o}
            className="choice"
            defaultChecked={!i}
          />
          {o}
        </label>
      ))}
    </fieldset>
  );
}
type Content = { children: ReactNode };
export function Card({ children }: Content) {
  return <section className="sample">{children}</section>;
}
export function Badge({ children }: Content) {
  return (
    <span className="inline-flex rounded-md px-2 py-1 bg-accent text-primary text-xs font-medium">
      {children}
    </span>
  );
}
export function Separator() {
  return <hr className="my-4" />;
}
export function Alert({ children }: Content) {
  return (
    <div role="note" className="row rounded-lg bg-warning/10 text-warning p-3">
      <TriangleAlert />
      {children}
    </div>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-label={name}
      role="img"
      className="grid place-items-center rounded-full size-9 bg-accent text-primary font-semibold"
    >
      {name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")}
    </span>
  );
}
export function Skeleton() {
  return <div aria-hidden className="h-4 rounded-md animate-pulse bg-border" />;
}
export function Table({ children }: Content) {
  return (
    <table className="w-full text-left [&_tr]:border-b [&_td]:py-3 [&_th]:py-2">
      {children}
    </table>
  );
}
export function EmptyState({ children }: Content) {
  return (
    <div className="grid justify-items-center text-muted-foreground gap-3 py-6">
      <Inbox />
      {children}
    </div>
  );
}
export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div
      className="h-1.5 rounded-full bg-border overflow-hidden"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
    >
      <div
        className="bg-primary h-full rounded-full"
        style={{ width: value + "%" }}
      />
    </div>
  );
}

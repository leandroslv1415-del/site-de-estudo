import { Button as Primitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { LoaderCircle } from "lucide-react";

const buttonVariants = cva(
  "action border border-transparent disabled:text-disabled",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary hover:brightness-90 disabled:bg-secondary",
        outline: "border-border bg-surface",
        ghost: "text-muted-foreground",
        secondary: "bg-secondary hover:bg-selected",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/15",
      },
      size: { default: "", icon: "size-9 p-0" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
type Props = Primitive.Props &
  VariantProps<typeof buttonVariants> & { loading?: boolean };
export function Button({
  className,
  variant,
  size,
  loading,
  children,
  disabled,
  ...props
}: Props) {
  return (
    <Primitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      aria-busy={loading}
      disabled={loading || disabled}
      {...props}
    >
      {loading && <LoaderCircle className="animate-spin" />}
      {children}
    </Primitive>
  );
}
export function IconButton({ label, ...props }: Props & { label: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      {...props}
    />
  );
}

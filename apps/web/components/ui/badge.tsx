import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/** Pill badges: token-colour text, 1px border at 40%, background at 12%. */
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2 py-0 text-[12px] leading-5 font-medium whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-control/60 bg-surface-2 text-fg-2",
        secondary: "border-control/60 bg-surface-2 text-fg-2",
        outline: "border-control bg-transparent text-fg-2",
        blue: "border-blue/40 bg-blue/12 text-blue",
        red: "border-red/40 bg-red/12 text-red",
        success: "border-success/40 bg-success/12 text-success",
        warn: "border-warn/40 bg-warn/12 text-warn",
        destructive: "border-danger/40 bg-danger/12 text-danger",
        ghost: "border-transparent text-fg-2",
        link: "border-transparent text-blue underline-offset-4 [a&]:hover:underline",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }

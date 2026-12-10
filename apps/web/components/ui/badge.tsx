import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/** Pill badges: filled, no border. Token colour at 12% behind full-colour text. */
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full px-2 py-0 text-[12px] leading-5 font-medium whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-fg/8 text-fg-2",
        secondary: "bg-fg/8 text-fg-2",
        outline: "bg-fg/8 text-fg-2",
        blue: "bg-blue/12 text-blue",
        red: "bg-red/12 text-red",
        success: "bg-success/12 text-success",
        warn: "bg-warn/12 text-warn",
        destructive: "bg-danger/12 text-danger",
        ghost: "text-fg-2",
        link: "text-blue underline-offset-4 [a&]:hover:underline",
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

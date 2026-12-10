import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 text-[14px] font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-[120ms] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** The white pill: one primary action per view. */
        default: "rounded-full bg-primary text-primary-foreground hover:bg-primary/85",
        secondary: "rounded-md border border-control bg-surface-2 text-fg hover:bg-surface-3",
        outline: "rounded-md border border-control bg-surface-2 text-fg hover:bg-surface-3",
        ghost: "rounded-md text-fg-2 hover:bg-surface-2 hover:text-fg",
        destructive: "rounded-md border border-danger/70 bg-transparent text-danger hover:bg-danger/10",
        link: "text-blue underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 has-[>svg]:px-3",
        xs: "h-8 gap-1 px-2.5 text-[13px] has-[>svg]:px-2",
        sm: "h-8 gap-1.5 px-3 text-[13px] has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        icon: "size-9 rounded-md",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-10 rounded-md",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

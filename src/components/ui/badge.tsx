import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border-2 border-[#151515] dark:border-[#FAF7EF] px-2.5 py-0.5 text-xs font-extrabold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#FFE500] text-[#151515]",
        secondary: "bg-[#8954F6] text-white",
        mint: "bg-[#36DDA5] text-[#151515]",
        cyan: "bg-[#20C5DC] text-[#151515]",
        outline: "bg-card text-foreground",
        destructive: "bg-[#FF438F] text-white",
        amber: "bg-[#FFE500] text-[#151515]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-extrabold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515] disabled:pointer-events-none disabled:opacity-50 cursor-pointer border-2 border-[#151515] dark:border-[#FAF7EF] shadow-[4px_4px_0px_#151515] dark:shadow-[4px_4px_0px_#000000] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#151515] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#151515]",
  {
    variants: {
      variant: {
        default: "bg-[#151515] text-[#FFE500] hover:bg-[#232323]",
        yellow: "bg-[#FFE500] text-[#151515] hover:bg-[#ffea2e]",
        pink: "bg-[#FF438F] text-white hover:bg-[#ff5a9d]",
        mint: "bg-[#36DDA5] text-[#151515] hover:bg-[#49e3af]",
        purple: "bg-[#8954F6] text-white hover:bg-[#9968f8]",
        cyan: "bg-[#20C5DC] text-[#151515] hover:bg-[#3ad1e6]",
        navy: "bg-[#151515] text-white hover:bg-[#272727]",
        destructive: "bg-[#FF438F] text-white hover:bg-[#f03581]",
        outline: "bg-card text-foreground hover:bg-[#FAF7EF] dark:hover:bg-muted",
        secondary: "bg-[#8954F6] text-white hover:bg-[#9766f8]",
        ghost:
          "border-transparent shadow-none hover:shadow-none hover:translate-x-0 hover:translate-y-0 hover:bg-muted text-foreground",
        link:
          "border-transparent shadow-none hover:shadow-none hover:translate-x-0 hover:translate-y-0 text-[#8954F6] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 px-3.5 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

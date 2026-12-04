import * as React from "react";
import { cn } from "../../../lib/utils";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline";
  size?: "default" | "icon";
};

/** Small button in the shadcn style: a round icon button, filled or outlined. */
export function Button({ className, variant = "default", size = "default", type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40",
        variant === "outline" ? "border border-[#344E2F] bg-transparent text-[#344E2F] enabled:hover:bg-[#344E2F] enabled:hover:text-[#F5F1E8]" : "bg-primary text-primary-foreground",
        size === "icon" ? "h-9 w-9" : "h-9 px-4",
        className,
      )}
      {...props}
    />
  );
}

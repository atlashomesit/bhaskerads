import React from "react";
import { cn } from "../../lib/theme/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
}

export function GlassCard({ children, className, hoverEffect = true, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass p-5",
        hoverEffect && "card-hover",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

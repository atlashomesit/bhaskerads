import React from "react";
import { cn } from "../../lib/theme/utils";

interface GradientButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "sunrise" | "aqua" | "mint" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export function GradientButton({
  children,
  className,
  variant = "primary",
  size = "md",
  ...props
}: GradientButtonProps) {
  const base = "inline-flex items-center justify-center font-semibold rounded-full transition-all duration-200 cursor-pointer active:scale-95 text-center disabled:opacity-50 disabled:pointer-events-none select-none";

  const sizes = {
    sm: "px-4 py-2 text-xs",
    md: "px-6 py-3 text-sm shadow-md",
    lg: "px-8 py-4 text-base shadow-lg",
  };

  const variants = {
    primary: "grad-primary text-white hover:opacity-90 shadow-violet-500/20",
    sunrise: "grad-sunrise text-white hover:opacity-90 shadow-pink-500/20",
    aqua:    "grad-aqua text-white hover:opacity-90 shadow-cyan-500/20",
    mint:    "grad-mint text-white hover:opacity-90 shadow-emerald-500/20",
    outline: "border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-white",
    ghost:   "bg-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5",
  };

  return (
    <button
      className={cn(base, sizes[size], variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

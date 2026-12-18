import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg";

/** Class names for anything that must look like a button (e.g. a <Link>). Min 44px touch target. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = ""): string {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-pill font-display font-semibold select-none " +
    "transition-[transform,box-shadow,background-color] duration-[var(--dur-quick)] ease-[var(--ease-standard)] " +
    "active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:pointer-events-none";
  const sizes: Record<Size, string> = { md: "min-h-11 px-5 text-base", lg: "min-h-14 px-8 text-lg" };
  const variants: Record<Variant, string> = {
    // Ink on pink is 5.0:1 (white on pink is only 3.3:1, fails AA). Hover lifts instead of darkening.
    primary: "bg-primary text-ink shadow-paper hover:-translate-y-0.5 hover:shadow-lift",
    secondary: "bg-paper text-ink shadow-paper hover:bg-paper-deep",
    ghost: "bg-transparent text-current hover:bg-white/10",
  };
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`;
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", className = "", type = "button", ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...rest} />;
});

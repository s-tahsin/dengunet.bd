import { Phone } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One-tap call link (non-functional requirement: emergency number always
 * available). Renders a real <a href="tel:"> so it works on phones.
 */
export function CallButton({
  number,
  label,
  variant = "outline",
  className,
}: {
  number: string;
  label?: string;
  variant?: "solid" | "outline";
  className?: string;
}) {
  const text = label ?? `Call ${number}`;
  return (
    <a
      href={`tel:${number.replace(/[^0-9+]/g, "")}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors",
        variant === "solid"
          ? "bg-emergency text-emergency-foreground hover:opacity-90"
          : "border border-emergency/40 text-emergency hover:bg-emergency/10",
        className,
      )}
    >
      <Phone className="size-3.5" aria-hidden />
      {text}
    </a>
  );
}

import type { ReactNode } from "react";

/** The guide's speech bubble. `tail` points to the character (left = guide on the left). */
export function SpeechBubble({
  children,
  tail = "left",
  className = "",
}: {
  children: ReactNode;
  tail?: "left" | "right" | "bottom";
  className?: string;
}) {
  const tails = {
    left: "before:left-[-8px] before:top-5 before:border-y-[8px] before:border-r-[10px] before:border-y-transparent before:border-r-paper",
    right:
      "before:right-[-8px] before:top-5 before:border-y-[8px] before:border-l-[10px] before:border-y-transparent before:border-l-paper",
    bottom:
      "before:bottom-[-9px] before:left-8 before:border-x-[8px] before:border-t-[10px] before:border-x-transparent before:border-t-paper",
  };
  return (
    <div
      className={`relative max-w-[17rem] rounded-card bg-paper px-4 py-3 text-base text-ink shadow-paper before:absolute before:h-0 before:w-0 before:content-[''] ${tails[tail]} ${className}`}
    >
      {children}
    </div>
  );
}

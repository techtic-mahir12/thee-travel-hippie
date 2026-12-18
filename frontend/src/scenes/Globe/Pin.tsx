import { forwardRef } from "react";

import type { City } from "../../types";

/** Which side of the dot the name sits on, so a cluster of nearby cities stays readable. */
const LABEL_SIDE: Record<string, "left" | "right"> = {
  baltimore: "right",
  savannah: "right",
  asheville: "left",
  "new-orleans": "left",
};
export const labelSide = (slug: string) => LABEL_SIDE[slug] ?? "right";

/** Keyframes for the pins, rendered once per scene (names are scoped with the `gpin-` prefix). */
export const PIN_CSS = `
@keyframes gpin-ping { 0% { transform: scale(.5); opacity: .85 } 80%,100% { transform: scale(2.6); opacity: 0 } }
@keyframes gpin-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-2px) } }
.gpin-ring { animation: gpin-ping 2.4s cubic-bezier(.2,0,0,1) infinite; }
.gpin-ring2 { animation: gpin-ping 2.4s cubic-bezier(.2,0,0,1) 1.2s infinite; }
.gpin-live .gpin-dot { animation: gpin-bob 2.4s ease-in-out infinite; }
`;

interface Props {
  city: City;
  onPick: (city: City) => void;
  onFocus?: (city: City) => void;
  /** Extra classes for placement (the 3D overlay sets position through a transform). */
  className?: string;
  style?: React.CSSProperties;
}

/**
 * One real, focusable button per city. Its accessible name is just the city name (the dot and ring are
 * decorative). The 44px square around the dot AND the name label are all the same button: tapping either works.
 */
export const Pin = forwardRef<HTMLButtonElement, Props>(function Pin({ city, onPick, onFocus, className = "", style }, ref) {
  const live = city.status === "live";
  const side = labelSide(city.slug);
  return (
    <button
      ref={ref}
      type="button"
      data-city={city.slug}
      onClick={() => onPick(city)}
      onFocus={(e) => {
        // Only keyboard focus turns the globe; a mouse press must not move the pin out from under the pointer.
        if (e.currentTarget.matches(":focus-visible")) onFocus?.(city);
      }}
      style={style}
      className={`group absolute grid size-11 place-items-center rounded-full ${live ? "gpin-live" : ""} ${className}`}
    >
      <span aria-hidden className="pointer-events-none relative grid place-items-center">
        {live && (
          <>
            <span className="gpin-ring absolute size-4 rounded-full bg-sun" />
            <span className="gpin-ring2 absolute size-4 rounded-full bg-primary" />
          </>
        )}
        <span
          className={`gpin-dot relative block rounded-full transition-transform duration-[var(--dur-quick)] group-hover:scale-125 group-focus-visible:scale-125 ${
            live
              ? "size-4 border-[3px] border-ink bg-sun shadow-paper"
              : "size-3 border-2 border-paper/90 bg-night/50"
          }`}
        />
      </span>
      {/* The label is part of the button: clicking the name goes to the city just like clicking the dot. */}
      <span
        className={`absolute top-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-chip px-2.5 py-1 font-display text-sm font-semibold transition-transform duration-[var(--dur-quick)] group-hover:scale-105 ${
          side === "right" ? "left-[calc(50%+14px)]" : "right-[calc(50%+14px)]"
        } ${live ? "bg-paper text-ink shadow-paper" : "bg-night/75 text-paper/90 backdrop-blur-sm"}`}
      >
        {city.name.split(",")[0]}
      </span>
    </button>
  );
});

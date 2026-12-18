import { motion } from "framer-motion";
import { Link, useLocation as useRoute, useMatch, useNavigate } from "react-router-dom";

import { useLocation, useNeighborhood, useStampCount } from "../hooks/data";
import { useUI } from "../state/store";
import { buttonClass } from "./Button";

interface Crumb {
  label: string;
  to?: string;
}

function useCrumbs(): Crumb[] {
  const nMatch = useMatch("/n/:slug");
  const lMatch = useMatch("/l/:slug");
  const city = useMatch("/city/:slug");
  const globe = useMatch("/globe");
  const passport = useMatch("/passport");
  const design = useMatch("/design-system");
  const hood = useNeighborhood(nMatch?.params.slug ?? "");
  const loc = useLocation(lMatch?.params.slug ?? "");
  const world: Crumb = { label: "World", to: "/globe" };
  const baltimore: Crumb = { label: "Baltimore", to: "/city/baltimore" };

  if (globe) return [{ label: "World" }];
  if (city) return [world, { label: "Baltimore" }];
  if (nMatch) return [world, baltimore, { label: hood.data?.name ?? "…" }];
  if (lMatch) {
    const n = loc.data?.neighborhood;
    return [world, baltimore, { label: n?.name ?? "…", to: n ? `/n/${n.slug}` : undefined }, { label: loc.data?.name ?? "…" }];
  }
  if (passport) return [{ label: "Passport" }];
  if (design) return [{ label: "Design system" }];
  return [];
}

/** Back button, breadcrumb and passport button with the stamp count (the count is this browser's passport). Hidden on the landing page.. */
export function TopBar() {
  const { pathname } = useRoute();
  const navigate = useNavigate();
  const crumbs = useCrumbs();
  const count = useStampCount();
  const pulse = useUI((s) => s.stampPulse);
  if (pathname === "/") return null;

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex items-center gap-2 px-3 py-3 text-paper sm:px-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        aria-label="Back"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-night/70 text-xl backdrop-blur"
      >
        <span aria-hidden>‹</span>
      </button>
      <nav
        aria-label="Breadcrumb"
        className="mr-auto min-w-0 rounded-pill bg-night/70 px-3 py-2.5 text-[13px] backdrop-blur sm:px-4 sm:text-sm"
      >
        <ol className="flex items-center gap-1 sm:gap-1.5">
          {/* Four levels do not fit a phone: the first two collapse into "…" there (full trail from 640px). */}
          {crumbs.length > 3 && (
            <li aria-hidden className="shrink-0 opacity-70 sm:hidden">
              …
            </li>
          )}
          {crumbs.map((c, i) => (
            // The whole trail (spec: World / Baltimore / Fells Point). Parents shrink to short labels on
            // phones and the current level keeps the rest of the room.
            <li
              key={`${c.label}-${i}`}
              className={`items-center gap-1 sm:gap-1.5 ${
                crumbs.length > 3 && i < crumbs.length - 2 ? "hidden sm:flex" : "flex"
              } ${i < crumbs.length - 1 ? "min-w-0 max-w-[4.6rem] shrink sm:max-w-none" : "min-w-0 flex-1"}`}
            >
              {i > 0 && (
                <span aria-hidden className="shrink-0 opacity-50">
                  /
                </span>
              )}
              {c.to ? (
                <Link to={c.to} className="truncate underline-offset-2 hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="truncate font-semibold">
                  {c.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {pathname !== "/passport" && (
      <Link to="/passport" className={buttonClass("secondary", "md", "shrink-0 !px-4")} aria-label={`Passport, ${count} stamps`}>
        <span aria-hidden>🛂</span>
        <span className="hidden sm:inline">Passport</span>
        <motion.span
          key={pulse}
          initial={{ scale: pulse ? 1.7 : 1 }}
          animate={{ scale: 1 }}
          className="grid min-w-6 place-items-center rounded-full bg-sun px-1.5 text-sm"
        >
          {count}
        </motion.span>
      </Link>
      )}
    </header>
  );
}

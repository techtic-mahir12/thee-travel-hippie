import { AnimatePresence } from "framer-motion";
import { lazy, Suspense, useEffect, useRef } from "react";
import { Route, Routes, useLocation, useNavigationType } from "react-router-dom";

import { AuthSheet } from "./components/AuthSheet";
import { Guide } from "./components/Guide";
import { ToastHost } from "./components/ToastHost";
import { TopBar } from "./components/TopBar";
import Welcome from "./scenes/Welcome";
import { useUI } from "./state/store";

// Only the landing screen ships in the first chunk (spec S4: LCP < 2.5 s, initial JS budget).
// Three.js is the biggest chunk; the welcome screen preloads it while the visitor reads.
const GlobeScene = lazy(() => import("./scenes/Globe"));
const CityMap = lazy(() => import("./scenes/CityMap"));
const NeighborhoodMap = lazy(() => import("./scenes/NeighborhoodMap"));
const LocationScene = lazy(() => import("./scenes/Location"));
const PassportScene = lazy(() => import("./scenes/Passport"));
const DesignSystemPage = lazy(() => import("./design-system/DesignSystemPage"));

/** Depth of each level, used to choose zoom-in vs zoom-out for transitions. */
function level(pathname: string): number {
  if (pathname === "/") return 0;
  if (pathname.startsWith("/globe")) return 1;
  if (pathname.startsWith("/city")) return 2;
  if (pathname.startsWith("/n/")) return 3;
  if (pathname.startsWith("/l/")) return 4;
  return 5; // passport, design system
}

export default function App() {
  const location = useLocation();
  const navType = useNavigationType();
  const setDirection = useUI((s) => s.setDirection);
  const prev = useRef(location.pathname);
  const dir = useRef<1 | -1>(1);

  // Zoom direction is derived in render from refs only (no state update while rendering), so the exiting
  // and entering scenes agree: deeper = zoom in, Back or a shallower level = zoom out.
  if (prev.current !== location.pathname) {
    dir.current = navType === "POP" || level(location.pathname) < level(prev.current) ? -1 : 1;
    prev.current = location.pathname;
  }
  useEffect(() => setDirection(dir.current), [location.pathname, setDirection]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <TopBar />
      {/* AnimatePresence must wrap the keyed <Routes> directly, or exits never finish on Back. */}
      <Suspense fallback={null}>
        <AnimatePresence mode="wait" custom={dir.current} initial={false}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Welcome />} />
            <Route path="/globe" element={<GlobeScene />} />
            <Route path="/city/:slug" element={<CityMap />} />
            <Route path="/n/:slug" element={<NeighborhoodMap />} />
            <Route path="/l/:slug" element={<LocationScene />} />
            <Route path="/passport" element={<PassportScene />} />
            <Route path="/design-system" element={<DesignSystemPage />} />
            <Route path="*" element={<Welcome />} />
          </Routes>
        </AnimatePresence>
      </Suspense>
      <Guide />
      <AuthSheet />
      <ToastHost />
    </>
  );
}

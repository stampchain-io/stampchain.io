import { BREAKPOINTS } from "$constants";
import { useWindowSize } from "$lib/hooks/useWindowSize.ts";

type BreakpointName = keyof typeof BREAKPOINTS;

// Largest first so the first match is the active screen.
const BREAKPOINT_ORDER: BreakpointName[] = [
  "desktopXl",
  "desktopLg",
  "desktopMd",
  "desktopSm",
  "tabletLg",
  "tabletMd",
  "tabletSm",
  "mobileLg",
  "mobileMd",
  "mobileSm",
  "mobileXs",
];

export function useBreakpoints() {
  const size = useWindowSize();
  function isMobile() {
    return size.width < BREAKPOINTS.desktopSm;
  }
  function isLessThan(breakpoint: BreakpointName) {
    return size.width < BREAKPOINTS[breakpoint];
  }
  function isGreaterThan(breakpoint: BreakpointName) {
    return size.width >= BREAKPOINTS[breakpoint];
  }
  function isBetween(start: BreakpointName, end: BreakpointName) {
    if (BREAKPOINTS[start] > BREAKPOINTS[end]) {
      throw new Error("Start breakpoint must be less than end breakpoint");
    }
    return size.width >= BREAKPOINTS[start] && size.width < BREAKPOINTS[end];
  }

  let breakpoint: BreakpointName = "mobileXs";
  for (const name of BREAKPOINT_ORDER) {
    if (size.width >= BREAKPOINTS[name]) {
      breakpoint = name;
      break;
    }
  }

  return {
    breakpoint,
    isMobile,
    isLessThan,
    isGreaterThan,
    isBetween,
  };
}

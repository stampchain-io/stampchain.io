/* ===== STAMPCHAIN LOGO ICON COMPONENT ===== */
/*
 * Header logo link. The mark is the stampchain icon. A gradient SVG loaded
 * as an <img> or inlined breaks on Header hydration: stroke:url(#gradient)
 * references go invisible while solid strokes survive. type="icon" also
 * avoids nesting a second <a> inside this link.
 */

import { Icon } from "$icon";
import type { ComponentChildren } from "preact";

interface LogoIconProps {
  href?: string;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
  "f-partial"?: string;
  children?: ComponentChildren;
}

export function LogoIcon({
  href = "/home",
  onClick,
  className = "",
  ariaLabel = "Stampchain home",
  "f-partial": fPartial,
  children,
}: LogoIconProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      {
        /* Only name the link explicitly when it has no visible children.
           With children present (the wordmark), an aria-label REPLACES that
           visible text in the accessible name, which trips axe's
           label-content-name-mismatch — the name a screen reader announces
           would no longer match the label a sighted user reads aloud. The
           children already provide a perfectly good name, so step aside. */
        ...(children ? {} : { "aria-label": ariaLabel })
      }
      class={`inline-flex items-center gap-2 group ${className}`.trim()}
      {...(fPartial !== undefined ? { "f-partial": fPartial } : {})}
    >
      {
        /* type="icon": iconButton would nest a second <a> inside this
            link and the HTML parser would break the flex group on SSR. */
      }
      <Icon
        type="icon"
        name="stampchain"
        weight="normal"
        size="custom"
        color="neutral400"
        className="w-6 h-6 [&_path:nth-child(-n+2)]:group-hover:stroke-color-primary-400 [&_path]:transition-colors [&_path]:duration-200"
      />

      {children}
    </a>
  );
}
/* Hover colour applies to the first two paths only (the stamp head + body in
 * stampchainOutline); the three base paths keep the neutral stroke. The
 * parent <a> is the `group`. Paths carry no per-path classes (IconBase would
 * turn { path, style } objects into filled shapes), so target them by index
 * here. Keep these as complete class literals for Tailwind JIT. */

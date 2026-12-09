/* ===== COLLECTION LIST CARD COMPONENT ===== */
import { shadowGlowGrey, transitionAll } from "$layout";
import type { CollectionsBannerProps } from "$types/ui.d.ts";
import { useState } from "preact/hooks";

/* ===== STYLES ===== */
const containerClassName =
  `border-2 border-color-border rounded-2xl relative overflow-hidden
  w-full h-[92px] mobile-lg:h-[116px] tablet-sm:h-[130px] desktop-sm:h-[148px] desktop-xl:h-[160px]`;
const imageContentClassName =
  `bg-center bg-no-repeat bg-[length:100%] w-full h-full grayscale ${transitionAll}`;
const gradientContentClassName =
  "w-full h-full bg-gradient-to-tr absolute left-0 top-0";
const nameClassName = `hidden tablet-sm:block
  text-xl desktop-xl:text-2xl font-black uppercase
  absolute tablet-sm:left-[14px] tablet-sm:bottom-[9px] desktop-sm:left-3 desktop-sm:bottom-[6px] desktop-xl:left-[18px] desktop-xl:bottom-3
`;

/* ===== TYPES ===== */

/* ===== COMPONENT ===== */
export function CollectionsBanner(
  { collection, isDarkMode }: CollectionsBannerProps,
) {
  /* ===== STATE ===== */
  const [isHovered, setIsHovered] = useState(false);

  // Guard against undefined collection
  if (!collection) return null;

  /* ===== COMPONENT ===== */
  return (
    <a
      href={`/collection/${collection.collection_name ?? ""}`}
      class={`${containerClassName} ${isHovered ? shadowGlowGrey : ""}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        class={`${imageContentClassName} ${isHovered ? "grayscale-0" : ""}`}
        style={{
          backgroundImage: `url('${
            collection.first_stamp_image ?? collection.img ??
              "/default-collection-image.png"
          }')`,
        }}
      >
      </div>
      <div
        class={`${gradientContentClassName} ${
          isDarkMode
            ? "from-color-neutral-600/100 via-color-neutral-500/50 to-color-neutral-400/0"
            : "from-color-neutral-400/100 via-color-neutral-500/50 to-color-neutral-600/0"
        } ${isHovered ? "hidden" : ""}`}
      />
      <h3
        class={`${nameClassName} ${
          isDarkMode ? "text-color-neutral-200" : "text-color-neutral-800"
        } ${isHovered ? "!hidden" : ""}`}
      >
        {collection.collection_name}
      </h3>
    </a>
  );
}

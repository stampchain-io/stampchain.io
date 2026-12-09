/* ===== NEW LISTINGS GALLERY COMPONENT ===== */
import { EmptyState } from "$layout";
import { StampGallery } from "$section";
import { titlePrimary } from "$text";
import type { StampListingsProps } from "$types/ui.d.ts";

/* ===== COMPONENT ===== */
export function StampListingsGallery({
  initialData = [],
  title,
  subTitle,
}: StampListingsProps) {
  /* ===== SECTION PROPS ===== */
  const sectionProps = {
    subTitle: subTitle || "New Listings",
    type: "all",
    stamps: initialData,
    variant: "cardHorizontalListingCompact" as const,
    viewAllLink: "/marketplace",
    gridClass: `
      grid w-full gap-4
      grid-cols-1 mobile-md:grid-cols-2 tablet-sm:grid-cols-3 desktop-sm:grid-cols-4 desktop-xl:grid-cols-5
      auto-rows-fr
    `,
    displayCounts: {
      mobileXs: 4,
      mobileLg: 4,
      tabletSm: 6,
      desktopSm: 8,
      desktopXl: 10,
    },
  };

  /* ===== RENDER ===== */
  return (
    <div class="flex flex-col">
      {title && <h3 class={titlePrimary}>{title}</h3>}
      <div class="flex flex-col">
        {initialData.length === 0 && (
          <EmptyState
            label="NO NEW LISTINGS AVAILABLE AT THE MOMENT"
            icon="artStamps"
          />
        )}
        {initialData.length > 0 && <StampGallery {...sectionProps} />}
      </div>
    </div>
  );
}

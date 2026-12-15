/* ===== STAMP GALLERY HOME COMPONENT ===== */
import { containerBackground, containerGap } from "$layout";
import {
  StampGallery,
  StampListingsGallery,
  StampSalesGallery,
} from "$section";
import type {
  StampGalleryHomeProps,
  StampGalleryProps,
} from "$types/stamp.d.ts";

/**
 * Renders the three stamp galleries shown on the home page, in order:
 *   1. Latest Creations — combined ART/POSH/SRC-721 stamps (SSR-only, via
 *      StampGallery), sorted by tx_index (most recent first).
 *   2. New Listings — stamps with open dispensers (SSR-only, via
 *      StampListingsGallery), using the compact horizontal listing card
 *      variant.
 *   3. Recent Sales — stamps with a completed sale (SSR + client-side
 *      polling every 3 min, via StampSalesGallery).
 */
export function StampGalleryHome({
  stamps_src721 = [],
  stamps_art = [],
  stamps_posh = [],
  collectionData: _collectionData = [],
  recentSalesData = [],
  newListingsData = [],
  hideMarketSections = false,
}: StampGalleryHomeProps) {
  /* ===== SECTION CONFIGURATION ===== */
  // Combine Classic, Posh, and Recursive stamps into a single gallery,
  // sorted by recency (tx_index) so the latest stamps across all types
  // surface first regardless of which type they belong to.
  const combinedStamps = [...stamps_art, ...stamps_posh, ...stamps_src721]
    .sort((a, b) => (b.tx_index ?? 0) - (a.tx_index ?? 0));

  const CombinedArtStampsSection: StampGalleryProps = {
    title: "ART STAMPS",
    subTitle: "LATEST CREATIONS",
    type: "all",
    stamps: combinedStamps,
    variant: "cardSquare" as const,
    viewAllLink: "/explorer?section=stamps",
    gridClass: `
      grid w-full gap-3
      grid-cols-2 mobile-sm:grid-cols-3 mobile-lg:grid-cols-4 tablet-sm:grid-cols-5 desktop-sm:grid-cols-6 desktop-xl:grid-cols-7
      auto-rows-fr
    `,
    displayCounts: {
      mobileXs: 6,
      mobileLg: 8,
      tabletSm: 10,
      desktopSm: 12,
      desktopXl: 14,
    },
  };

  /* ===== RENDER ===== */
  return (
    <div class="
        flex flex-col max-w-desktop w-full mx-auto
        gap-12 tablet-sm:gap-24 desktop-xl:gap-36
      ">
      {/* ===== STAMPS SECTION ===== */}
      <div class={`${containerBackground} ${containerGap}`}>
        {/* ===== LATEST CREATIONS ===== */}
        <StampGallery {...CombinedArtStampsSection} />

        {!hideMarketSections && (
          <>
            {/* ===== NEW LISTINGS ===== */}
            <StampListingsGallery
              subTitle="LISTINGS"
              initialData={newListingsData}
            />

            {/* ===== RECENT SALES ===== */}
            <StampSalesGallery
              subTitle="RECENT SALES"
              initialData={recentSalesData}
            />
          </>
        )}
      </div>
    </div>
  );
}

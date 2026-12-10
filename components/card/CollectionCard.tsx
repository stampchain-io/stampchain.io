/* ===== COLLECTION OVERVIEW CARD COMPONENT ===== */
import { UserProfileIcon } from "$icon";
import {
  container2Hover,
  containerCard,
  containerPill,
  shadowGlowPurple,
} from "$layout";
import { showMarketData } from "$lib/utils/chain/clientChain.ts";
import {
  abbreviateAddress,
  formatBTC,
} from "$lib/utils/ui/formatting/formatUtils.ts";
import {
  cardCreator,
  cardFileSize,
  cardPrice,
  cardStampNumber,
  cardSupply,
  textSm,
  valueSm,
} from "$text";
import type { CollectionWithOptionalMarketData } from "$types/index.d.ts";
import { PillWithTooltip } from "./PillWithTooltip.tsx";

/* ===== HELPERS ===== */
// Visibility per gallery image index, aligned to the grid's column counts:
// base=4, mobile-sm=6, mobile-lg=7, tablet-sm=8, tablet-md=9, desktop-sm=7,
// desktop-xl=9. Indices 7 and 8 need to reappear at tablet-sm/tablet-md, hide
// again at desktop-sm (fewer columns than the breakpoints just below it),
// then reappear at desktop-xl - hence the non-cumulative classes.
const GALLERY_IMAGE_VISIBILITY = [
  "",
  "",
  "",
  "",
  "hidden mobile-sm:block",
  "hidden mobile-sm:block",
  "hidden mobile-lg:block",
  "hidden tablet-sm:block desktop-sm:hidden desktop-xl:block",
  "hidden tablet-md:block desktop-sm:hidden",
];

/* ===== COMPONENT ===== */
export function CollectionCard(
  { collection }: { collection: CollectionWithOptionalMarketData },
) {
  // Early return if collection is undefined
  if (!collection) {
    return null;
  }

  // Safe access to collection properties with fallbacks
  const collectionName = collection.collection_name ?? "Unknown Collection";
  const stampImage = collection.first_stamp_image ?? collection.img ?? "";
  const stampCount = collection.stamp_count ?? 0;

  const statsPills = (
    <>
      <PillWithTooltip
        label="STAMPS"
        className={`${containerPill} ${cardSupply}`}
      >
        {stampCount}
      </PillWithTooltip>
      {showMarketData() && (
        <>
          <PillWithTooltip
            label="FLOOR PRICE"
            className={`${containerPill} ${cardPrice}`}
          >
            {collection.marketData?.floorPriceBTC
              ? formatBTC(collection.marketData.floorPriceBTC)
              : "N/A"} BTC
          </PillWithTooltip>
        </>
      )}
    </>
  );

  return (
    <a
      href={`/collection/${collectionName}`}
      className={`${container2Hover} ${shadowGlowPurple} !p-1 !gap-5 group`}
    >
      {/* ===== CARD HEADER ===== */}
      <div class="flex w-full gap-5">
        <div class="min-w-[126px] min-h-[126px] max-w-[126px] max-h-[126px] min-[480px]:min-w-[106px] min-[480px]:min-h-[106px] min-[480px]:max-w-[106px] min-[480px]:max-h-[106px] rounded-xl aspect-stamp image-rendering-pixelated overflow-hidden">
          <div class="relative flex items-center justify-center w-full h-full">
            <img
              src={stampImage}
              alt=""
              className="w-full h-full"
            />
          </div>
        </div>
        <div class="flex justify-between gap-3 w-full min-w-0">
          <div class="flex flex-col flex-1 min-w-0 mt-0.5">
            <h2 class={`${cardStampNumber} !text-lg`}>
              {collectionName.toUpperCase()}
            </h2>

            <h5 class="mt-1">
              <UserProfileIcon size="md" weight="bold">
                <span class={`${valueSm} normal-case`}>
                  {collection.creators && collection.creators.length > 0
                    ? (
                      <>
                        {/* Use creator name if available, otherwise fall back to address */}
                        {collection.creator_names &&
                            collection.creator_names.length > 0
                          ? <span>{collection.creator_names?.[0] ?? ""}</span>
                          : (
                            <>
                              <span class="mobile-sm:hidden">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  4,
                                )}
                              </span>
                              <span class="hidden mobile-sm:inline mobile-lg:hidden">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  6,
                                )}
                              </span>
                              <span class="hidden mobile-lg:inline tablet-sm:hidden desktop-sm:inline desktop-xl:hidden">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  8,
                                )}
                              </span>
                              <span class="hidden tablet-sm:inline desktop-sm:hidden desktop-xl:inline">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  12,
                                )}
                              </span>
                            </>
                          )}
                      </>
                    )
                    : "UNKNOWN"}
                </span>
              </UserProfileIcon>
            </h5>

            {/* ===== STATS (base breakpoint, left-aligned below BY) ===== */}
            <div class="flex flex-col items-start min-[480px]:hidden gap-2 pt-2">
              {statsPills}
            </div>

            {collection.collection_description && (
              <h6
                class={`${textSm} hidden min-[480px]:line-clamp-2 pt-2`}
              >
                {collection.collection_description}
              </h6>
            )}
          </div>

          {/* ===== STATS (min-[480px]+, top-right column) ===== */}
          <div class="hidden min-[480px]:flex flex-col items-end gap-2 shrink-0">
            {statsPills}
          </div>
        </div>
      </div>

      {/* ===== CARD GALLERY ===== */}
      <div class="grid grid-cols-4 mobile-sm:grid-cols-6 mobile-lg:grid-cols-7 tablet-sm:grid-cols-8 tablet-md:grid-cols-9 desktop-sm:grid-cols-7 desktop-xl:grid-cols-8 mt-4 gap-5">
        {collection.stamp_images &&
          collection.stamp_images.slice(-9).reverse().map(
            (imageUrl: string, index: number) => {
              return (
                <div
                  className={`w-full h-full rounded-xl aspect-stamp image-rendering-pixelated overflow-hidden ${
                    GALLERY_IMAGE_VISIBILITY[index] ?? ""
                  }`}
                >
                  <div class="relative flex items-center justify-center w-full h-full">
                    <img
                      key={index}
                      src={imageUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full object-contain pixelart`}
                    />
                  </div>
                </div>
              );
            },
          )}
      </div>
    </a>
  );
}

/* ===== COMPONENT (VERTICAL VARIANT) ===== */
// Layout borrowed from StampCard's cardVerticalDetail: square image on top,
// then a centered info column below (CPID row skipped - collections have no
// CPID). Rows: name, creator, stamps+holders, floor price+mcap.
export function CollectionCardVertical(
  { collection }: { collection: CollectionWithOptionalMarketData },
) {
  // Early return if collection is undefined
  if (!collection) {
    return null;
  }

  // Safe access to collection properties with fallbacks
  const collectionName = collection.collection_name ?? "Unknown Collection";
  const stampImage = collection.first_stamp_image ?? collection.img ?? "";
  const stampCount = collection.stamp_count ?? 0;
  const holderCount = collection.marketData?.uniqueHolders ?? null;
  const floorPriceBTC = collection.marketData?.floorPriceBTC ?? null;

  const creatorDisplay = collection.creators && collection.creators.length > 0
    ? (collection.creator_names && collection.creator_names.length > 0
      ? collection.creator_names[0] ?? "UNKNOWN"
      : abbreviateAddress(collection.creators[0] ?? "", 6))
    : "UNKNOWN";

  return (
    <div class="relative flex justify-center w-full h-full max-w-72">
      <a
        href={`/collection/${collectionName}`}
        className={containerCard}
      >
        {/* ===== IMAGE ===== */}
        <div class="relative w-full h-full">
          <div class="aspect-stamp w-full h-full rounded-xl overflow-hidden">
            <img
              src={stampImage}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* ===== INFO COLUMN ===== */}
        <div class="flex flex-col items-center p-0.5">
          {/* Collection Name */}
          <h2
            class={`block mt-1 w-full text-center truncate ${cardStampNumber} !text-lg`}
          >
            {collectionName.toUpperCase()}
          </h2>

          {/* Creator Name or Abbreviated Address */}
          <h5 class="mt-1 max-w-full">
            <UserProfileIcon wrapperClassName="justify-center w-full">
              <span class={cardCreator}>{creatorDisplay}</span>
            </UserProfileIcon>
          </h5>

          {/* Row 1: Stamps (left) + Holders (right) */}
          <div class="flex justify-between items-center gap-2 mt-2 w-full">
            <PillWithTooltip
              label="STAMPS"
              className={`${containerPill} ${cardSupply}`}
            >
              {stampCount}
            </PillWithTooltip>
            <PillWithTooltip
              label="HOLDERS"
              className={`${containerPill} ${cardFileSize}`}
            >
              {holderCount ?? "N/A"}
            </PillWithTooltip>
          </div>

          {showMarketData() && (
            <>
              {/* Row 2: Floor price (centered) */}
              <div class="flex items-center justify-center gap-2 mt-2 w-full">
                <PillWithTooltip
                  label="FLOOR PRICE"
                  className={`${containerPill} ${cardPrice}`}
                >
                  {floorPriceBTC ? formatBTC(floorPriceBTC) : "N/A"} BTC
                </PillWithTooltip>
              </div>
            </>
          )}
        </div>
      </a>
    </div>
  );
}

/* ===== COMPONENT (SQUARE VARIANT) ===== */
// Minimal image-only card for dense grids - mirrors StampCard's bare
// "cardSquare" variant (square thumbnail, no info column below it).
export function CollectionCardSquare(
  { collection }: { collection: CollectionWithOptionalMarketData },
) {
  // Early return if collection is undefined
  if (!collection) {
    return null;
  }

  const collectionName = collection.collection_name ?? "Unknown Collection";
  const stampImage = collection.first_stamp_image ?? collection.img ?? "";

  return (
    <div class="relative flex justify-center w-full h-full max-w-72">
      <a
        href={`/collection/${collectionName}`}
        className={containerCard}
      >
        <div class="relative w-full h-full">
          <div class="aspect-stamp w-full h-full rounded-xl overflow-hidden">
            <img
              src={stampImage}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </a>
    </div>
  );
}

/* ===== COMPONENT (HORIZONTAL VARIANT) ===== */
// Same content as CollectionCard, but the stampImage is rendered full-bleed
// behind the card content instead of as a left-aligned thumbnail.
export function CollectionCardHorizontal(
  { collection }: { collection: CollectionWithOptionalMarketData },
) {
  // Early return if collection is undefined
  if (!collection) {
    return null;
  }

  // Safe access to collection properties with fallbacks
  const collectionName = collection.collection_name ?? "Unknown Collection";
  const stampImage = collection.first_stamp_image ?? collection.img ?? "";
  const stampCount = collection.stamp_count ?? 0;
  const holderCount = collection.marketData?.uniqueHolders ?? null;

  const stampsPill = (
    <PillWithTooltip
      label="STAMPS"
      className={`${containerPill} ${cardSupply}`}
    >
      {stampCount}
    </PillWithTooltip>
  );
  const holdersPill = (
    <PillWithTooltip
      label="HOLDERS"
      className={`${containerPill} ${cardFileSize}`}
    >
      {holderCount ?? "N/A"}
    </PillWithTooltip>
  );
  const floorPricePill = showMarketData() && (
    <PillWithTooltip
      label="FLOOR PRICE"
      className={`${containerPill} ${cardPrice}`}
    >
      {collection.marketData?.floorPriceBTC
        ? formatBTC(collection.marketData.floorPriceBTC)
        : "N/A"} BTC
    </PillWithTooltip>
  );

  return (
    <a
      href={`/collection/${collectionName}`}
      className={`relative flex flex-col h-[246px] mobile-sm:h-[218px] mobile-lg:h-[230px] tablet-sm:h-[234px] desktop-sm:h-[226px] desktop-xl:h-[244px] overflow-hidden ${container2Hover} ${shadowGlowPurple} px-4 py-3 !gap-5 group`}
    >
      {/* ===== STAMP IMAGE with dark overlay gradient (top -> bottom) ===== */}
      {stampImage && (
        <div class="absolute inset-0 z-0">
          <img
            src={stampImage}
            alt=""
            className="w-full h-full object-cover"
          />
          <div class="absolute inset-0 bg-gradient-to-b from-color-neutral-950/95 via-color-neutral-900/70 to-color-neutral-1000/90" />
        </div>
      )}

      {/* ===== CARD HEADER ===== */}
      <div class="relative z-10 flex flex-col w-full gap-2">
        {/* ===== ROW 1: name + creator (left) / pills (right), top-aligned ===== */}
        <div class="flex justify-between items-start gap-3 w-full min-w-0">
          <div class="flex flex-col flex-1 min-w-0 mt-0.5">
            <h2 class={`-mt-2 truncate ${cardStampNumber} !text-lg`}>
              {collectionName.toUpperCase()}
            </h2>

            <h5 class="mt-1">
              <UserProfileIcon size="md" weight="bold">
                <span class={`${valueSm} normal-case`}>
                  {collection.creators && collection.creators.length > 0
                    ? (
                      <>
                        {/* Use creator name if available, otherwise fall back to address */}
                        {collection.creator_names &&
                            collection.creator_names.length > 0
                          ? <span>{collection.creator_names?.[0] ?? ""}</span>
                          : (
                            <>
                              <span class="mobile-sm:hidden">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  6,
                                )}
                              </span>
                              <span class="hidden mobile-sm:inline tablet-sm:hidden desktop-sm:inline desktop-xl:hidden">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  8,
                                )}
                              </span>
                              <span class="hidden tablet-sm:inline desktop-sm:hidden desktop-xl:inline">
                                {abbreviateAddress(
                                  collection.creators?.[0] ?? "",
                                  12,
                                )}
                              </span>
                            </>
                          )}
                      </>
                    )
                    : "UNKNOWN"}
                </span>
              </UserProfileIcon>
            </h5>
          </div>

          {/* ===== STATS (mobile-sm+, top-right, top-aligned) ===== */}
          {
            /* mobile-sm to mobile-lg: row 1 = stamps + holders, row 2 = floor
              price below. mobile-lg+: the row-1 wrapper collapses via
              `contents` so all three pills sit in a single row. */
          }
          <div class="hidden mobile-sm:flex flex-col mobile-lg:flex-row items-start mobile-lg:items-center gap-2 shrink-0">
            <div class="flex items-center gap-2 mobile-lg:contents">
              {stampsPill}
              {holdersPill}
            </div>
            {floorPricePill}
          </div>
        </div>

        {/* ===== ROW 2: description, spans full card width ===== */}
        {collection.collection_description && (
          <h6 class={`mb-2 ${textSm} !text-color-neutral-400 line-clamp-2`}>
            {collection.collection_description}
          </h6>
        )}

        {/* ===== STATS (base breakpoint, 1 row, full width) ===== */}
        <div class="flex items-center justify-between w-full mobile-sm:hidden gap-2">
          {stampsPill}
          {holdersPill}
          {floorPricePill}
        </div>
      </div>

      {/* ===== CARD GALLERY ===== */}
      <div class="relative z-10 grid grid-cols-4 mobile-sm:grid-cols-6 mobile-lg:grid-cols-7 tablet-sm:grid-cols-8 tablet-md:grid-cols-9 desktop-sm:grid-cols-7 desktop-xl:grid-cols-8 mt-auto gap-5">
        {collection.stamp_images &&
          collection.stamp_images.slice(-9).reverse().map(
            (imageUrl: string, index: number) => {
              return (
                <div
                  className={`w-full h-full rounded-xl aspect-stamp image-rendering-pixelated overflow-hidden ${
                    GALLERY_IMAGE_VISIBILITY[index] ?? ""
                  }`}
                >
                  <div class="relative flex items-center justify-center w-full h-full">
                    <img
                      key={index}
                      src={imageUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full object-contain pixelart`}
                    />
                  </div>
                </div>
              );
            },
          )}
      </div>
    </a>
  );
}

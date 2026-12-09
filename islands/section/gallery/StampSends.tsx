/* ===== STAMP RECENT SALES GALLERY COMPONENT ===== */
import { StampCard } from "$card";
import { subtitleNeutral, titleNeutral } from "$text";
import type { StampSendsGalleryProps } from "$types/ui.d.ts";
import type { JSX } from "preact";

/* ===== COMPONENT ===== */
export default function StampSendsGallery({
  serverData = [],
}: StampSendsGalleryProps): JSX.Element {
  // 🚀 SERVER-SIDE RENDERING: Use server data instead of client-side fetching
  const transactions = serverData;

  /* ===== RENDER ===== */
  return (
    <div class="flex flex-col w-full items-start desktop-sm:items-end">
      {/* ===== TITLE SECTION ===== */}
      <div class="w-full">
        <h3 class={`${titleNeutral} desktop-sm:hidden`}>
          RECENT SALES
        </h3>
        <h3
          class={`hidden desktop-sm:block w-full text-right ${titleNeutral} !bg-gradient-to-l`}
        >
          RECENT SALES
        </h3>
      </div>

      {/* Show block title */}
      <h4 class={`w-full text-right ${subtitleNeutral}`}>
        {transactions.length > 0 && `BLOCK #${transactions[0].block_index}`}
      </h4>

      {/* ===== CONTENT ===== */}
      <div class="w-full grid grid-cols-4 mobile-lg:grid-cols-4 tablet-sm:grid-cols-6 desktop-sm:grid-cols-4 desktop-xl:grid-cols-4 gap-3 mobile-lg:gap-6">
        {transactions.length > 0
          ? transactions.map((stamp, index) => (
            <StampCard
              key={index}
              stamp={stamp}
              isRecentSale
              variant="cardSquare"
            />
          ))
          : (
            // Show placeholder cards if no data
            [...Array(5)].map((_, index) => (
              <div
                key={index}
                class="aspect-square rounded-2xl bg-gray-200 animate-pulse"
              />
            ))
          )}
      </div>
    </div>
  );
}

/* ===== SRC20 RECENT DEPLOYS GALLERY COMPONENT ===== */
/* ===== The component is not used - was part of the tool pages UI - keep for future implementation ===== */
import { StampCard } from "$card";
import { containerBackground, EmptyState } from "$layout";
import type { StampTransaction } from "$lib/types/stamping.ts";
import { constructStampUrl } from "$lib/utils/ui/media/imageUtils.ts";
import {
  notificationBody,
  notificationContainerError,
  notificationHeader,
  notificationTextError,
} from "$notification";
import { subtitleNeutral, titleNeutral } from "$text";
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

/* ===== COMPONENT ===== */
export default function SRC20DeploysGallery(): JSX.Element {
  /* ===== STATE ===== */
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<StampTransaction[]>([]);
  const [error, setError] = useState<string | null>(null);

  /* ===== EFFECTS ===== */
  useEffect(() => {
    const fetchRecentTransactions = async () => {
      try {
        const response = await fetch(
          "/api/v2/src20?op=DEPLOY&mintingStatus=minted&sortBy=TRENDING_24H_DESC&limit=5&page=1&includeMarketData=true&includeProgress=true",
          {
            headers: {
              "X-API-Version": "2.3",
            },
          },
        );
        if (!response.ok) {
          throw new Error(
            `Failed to fetch recent deploys: ${response.status}`,
          );
        }
        const data = await response.json();
        setTransactions(data.data || []);
        setError(null);
      } catch (error) {
        console.error("Error fetching recent deploys:", error);
        setError(error instanceof Error ? error.message : "Unknown error");
        setTransactions([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecentTransactions();
  }, []);

  /* ===== RENDER ===== */
  return (
    <div class={`${containerBackground} items-start desktop-sm:items-end`}>
      {/* ===== TITLE SECTION ===== */}
      <div>
        <h4 class={`${titleNeutral} desktop-sm:hidden`}>
          RECENT DEPLOYS
        </h4>
        <h4
          class={`${titleNeutral} !bg-gradient-to-l hidden desktop-sm:block w-full desktop-sm:text-right`}
        >
          RECENT DEPLOYS
        </h4>
      </div>

      {/* Show block title with loading state */}
      <h3 class={`${subtitleNeutral} desktop-sm:text-right`}>
        {isLoading ? <span class="animate-pulse">BLOCK #XXX,XXX</span> : (
          transactions.length > 0 && `BLOCK #${transactions[0].block_index}`
        )}
      </h3>

      {/* ===== LOADING OR CONTENT ===== */}
      {isLoading
        ? (
          <div class="w-full grid grid-cols-3 mobile-lg:grid-cols-4 tablet-sm:grid-cols-6 desktop-sm:grid-cols-3 desktop-xl:grid-cols-4 gap-5">
            {[...Array(5)].map((_, index) => (
              <div
                key={index}
                class="loading-skeleton running aspect-square rounded-2xl"
              />
            ))}
          </div>
        )
        : error
        ? (
          <div class={`mt-3 ${notificationContainerError}`}>
            <h6 class={`${notificationHeader} ${notificationTextError}`}>
              ERROR LOADING RECENT DEPLOYS
            </h6>
            <h6 class={`${notificationBody} ${notificationTextError}`}>
              {error}
            </h6>
          </div>
        )
        : transactions.length === 0
        ? <EmptyState label="NO RECENT DEPLOYS FOUND" icon="src20Tokens" />
        : (
          <div class="w-full grid grid-cols-3 mobile-lg:grid-cols-4 tablet-sm:grid-cols-6 desktop-sm:grid-cols-3 desktop-xl:grid-cols-4 gap-5">
            {transactions.map((stamp, index) => (
              <StampCard
                key={index}
                stamp={{
                  ...stamp,
                  ident: "SRC-20",
                  stamp_url: stamp.stamp_url ||
                    constructStampUrl(stamp.tx_hash, "svg"),
                }}
                isRecentSale={false}
                variant="cardSquare"
              />
            ))}
          </div>
        )}
    </div>
  );
}

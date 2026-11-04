/* ===== ROOT APP LAYOUT ROUTE ===== */
import { ChainBanner } from "$components/layout/ChainBanner.tsx";
import { MetaTags } from "$components/layout/MetaTags.tsx";
import { ResourceHints } from "$components/layout/PerformanceUtils.tsx";
import { asset, Head, Partial } from "$fresh/runtime.ts";
import { type PageProps } from "$fresh/server.ts";
import { Header } from "$header";
import AnimationControlsManager from "$islands/layout/AnimationControlsManager.tsx";
import BackgroundTopology from "$islands/layout/BackgroundTopology.tsx";
import ModalProvider from "$islands/layout/ModalProvider.tsx";
import PageVisibilityManager from "$islands/layout/PageVisibilityManager.tsx";
import { NotificationUpdate } from "$islands/Toast/NotificationUpdate.tsx";
import { ToastProvider } from "$islands/Toast/ToastProvider.tsx";
import WebVitalsReporter from "$islands/WebVitalsReporter.tsx";
import { Footer, NavigatorProvider } from "$layout";
import { brandPageMetadata, chainStylesheet } from "$lib/utils/chain/brand.ts";
import { ECX_FORK_BLOCK } from "$lib/utils/chain/ecxView.ts";
import { getPageMetadata, isNoIndexPath } from "$lib/utils/pageMetadata.ts";
import { getClientConfig } from "$server/config/config.ts";
import {
  type ChainLabel,
  getClientChainInfo,
} from "$server/services/chain/chainLabel.ts";
import {
  chainEnv,
  getChainId,
  siteOrigin,
} from "$server/services/chain/chainProfile.ts";

/* ===== ROOT COMPONENT ===== */
export default function App({ Component, state, url }: PageProps<unknown>) {
  /* ===== LAYOUT BYPASS CHECK ===== */
  if (state?.skipAppLayout) {
    return <Component />;
  }

  // Check if this is a stamp page that will have its own og:image
  const isStampPage = url.pathname.startsWith("/stamp/");

  /* Per-route <title> and description. Without this every route rendered the
    MetaTags default ("Bitcoin Stamps"), so all 41 routes shipped an identical
    title and search results could not tell the FAQ from the explorer. */
  const chain = getChainId();
  /* https://stampchain.io on Bitcoin; https://APP_DOMAIN on ECX. */
  const origin = siteOrigin();
  const pageMeta = brandPageMetadata(
    getPageMetadata(url.pathname),
    url.pathname,
    chain,
  );
  /* Off Bitcoin only: routes/_middleware.ts puts the indexed tip in state,
    and Header gets the chain as a prop so islands in the browser know it.
    On Bitcoin both are absent and the markup is unchanged. */
  const chainLabel = (state as { chainLabel?: ChainLabel | null } | undefined)
    ?.chainLabel;
  const clientChain = getClientChainInfo(chain);
  const chainCss = chainStylesheet(chain);

  /* Chain marker for browser code that cannot read the server env (the
    broadcast guard in lib/utils/bitcoin/minting/broadcast.ts). Undefined under
    Bitcoin, so the attribute is not rendered and the HTML is unchanged. */
  const htmlChain = getClientConfig().CHAIN;

  /* ===== RENDER ===== */
  return (
    <html
      lang="en"
      data-page-type={isStampPage ? "stamp" : "other"}
      data-pathname={url.pathname}
      data-chain={htmlChain}
    >
      {/* ===== HEAD SECTION ===== */}
      <Head>
        {/* ===== META TAGS ===== */}
        <MetaTags
          title={pageMeta.title}
          description={pageMeta.description}
          skipImage={isStampPage}
          skipTitle={isStampPage}
          skipDescription={isStampPage}
          skipOgMeta={isStampPage}
          canonicalUrl={`${origin}${url.pathname}`}
          ogUrl={`${origin}${url.pathname}`}
          origin={origin}
          chain={chain}
          noindex={isNoIndexPath(url.pathname)}
        />

        {/* ===== ENHANCED RESOURCE PRELOADING ===== */}
        <ResourceHints />

        {/* ===== CRITICAL CSS ===== */}
        {
          /* asset() appends the Fresh build id (?__frsh_c=...), so a deploy that
            changes Tailwind output is picked up immediately. Without it these
            URLs are static and Cloudflare serves them with max-age=691200 —
            eight days of stale CSS for returning visitors, which is not purged
            by deploy.sh (it only purges /_frsh/ and /_fresh/) and not purged at
            all by production-deploy.yml. Fresh already does this automatically
            for <img src>, which is why images never showed the problem. */
        }
        <link rel="preload" href={asset("/styles.css")} as="style" />
        <link rel="stylesheet" href={asset("/styles.css")} />
        <link rel="preload" href={asset("/modal.css")} as="style" />
        <link rel="stylesheet" href={asset("/modal.css")} />
        <link rel="preload" href={asset("/slick.css")} as="style" />
        <link rel="stylesheet" href={asset("/slick.css")} />
        {
          /* eSTAMPS presentation, ECX only. Every rule in it is scoped to
            html[data-chain="ecx"], and Bitcoin pages do not load it. */
        }
        {chainCss && <link rel="stylesheet" href={asset(chainCss)} />}

        {/* ===== FONT LOADING ===== */}
        {
          /* Emitted as plain <head> markup, not an island. Fresh does not
            hydrate islands rendered from _app.tsx, so <FontLoader /> here
            produced no output at all and Montserrat never loaded — every
            font-montserrat / font-sans class silently fell back to the
            system sans-serif. */
        }
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {chain === "ecx"
          ? (
            <>
              <link
                rel="stylesheet"
                href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap"
              />
              <link
                rel="stylesheet"
                href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap"
              />
            </>
          )
          : (
            <link
              rel="stylesheet"
              href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap"
            />
          )}

        {/* ===== CRITICAL STYLES ===== */}
        <style>
          {`
            /* Critical text styles */
            .home-header-text {
              text-rendering: optimizeLegibility;
              -webkit-font-smoothing: antialiased;
              -moz-osx-font-smoothing: grayscale;
            }

            /* Mobile menu is handled with CSS classes in the component */
          `}
        </style>

        {/* ===== LOADING SKELETON STYLES ===== */}
        <style>
          {`
            .loading-skeleton {
              background: rgba(23, 20, 23, 0.5);
              border: 1px solid rgba(29, 25, 29, 0.8);
              animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
            }

            /* ===== COMPREHENSIVE ANIMATION PERFORMANCE CONTROLS ===== */

            /* Loading skeleton controls */
            .loading-skeleton.paused {
              animation-play-state: paused;
            }

            .loading-skeleton.running {
              animation-play-state: running;
            }

            /* Pause animations when page is hidden (Page Visibility API) */
            .page-hidden .loading-skeleton {
              animation-play-state: paused;
            }

            /* Stop animations when loading is complete */
            .loading-skeleton.completed {
              animation: none;
              background: rgba(23, 20, 23, 0.5);
              border: 1px solid rgba(29, 25, 29, 0.8);
            }

            /* Global animation controls based on page visibility */
            .page-hidden * {
              animation-play-state: paused !important;
            }

            .page-hidden .animate-pulse,
            .page-hidden .animate-spin,
            .page-hidden .animate-bounce,
            .page-hidden .animate-ping {
              animation-play-state: paused !important;
            }

            /* Reduced motion support (accessibility).
               Elements marked .motion-essential are exempt: their animation
               carries information (toast countdown bar, loading spinners),
               and collapsing it to 0.01ms hides that information. */
            .reduced-motion *:not(.motion-essential),
            .reduced-motion *:not(.motion-essential)::before,
            .reduced-motion *:not(.motion-essential)::after {
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: 0.01ms !important;
              scroll-behavior: auto !important;
            }

            /* Performance-based animation controls removed */

            /* Intersection observer based controls */
            .animation-paused {
              animation-play-state: paused !important;
            }

            .animation-running {
              animation-play-state: running !important;
            }

            /* Specific component animation controls */
            .page-hidden .swiper-slide,
            .page-hidden .carousel-slider {
              animation-play-state: paused !important;
            }

            .page-hidden .modal-content {
              animation-play-state: paused !important;
            }

            /* Transition optimizations for low performance removed */

            /* Match StampCard grid layout - doesnt apply to StampCardRows */
            .stamp-grid-skeleton {
              display: grid;
              grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
              gap: 1.5rem;
              padding: 1rem;
            }

            .stamp-card-skeleton {
              aspect-ratio: 1;
              border-radius: 1rem; /* rounded-2xl */
            }

            /* Match SRC20Section layout */
            .src20-skeleton {
              height: 120px;
              margin: 1rem 0;
            }

            /* ===== KEYFRAMES ===== */
            @keyframes pulse {
              0%, 100% {
                opacity: 1;
              }
              50% {
                opacity: 0.5;
              }
            }

            .content-lazy {
              content-visibility: auto;
              contain-intrinsic-size: 0 500px;
            }
          `}
        </style>

        {/* ===== NON-CRITICAL CSS ===== */}
        <link
          rel="stylesheet"
          href={asset("/carousel.css")}
          media="(min-width: 1px)"
        />
        <link
          rel="stylesheet"
          href={asset("/flatpickr.css")}
          media="(min-width: 1px)"
        />
      </Head>

      {/* ===== BODY SECTION ===== */}
      <body class="!relative min-h-screen overflow-x-hidden overflow-hidden">
        {/* ===== BACKGROUND ANIMATION===== */}
        {chain !== "ecx" && <BackgroundTopology />}

        {/* ===== MAIN CONTENT WRAPPER ===== */}
        {
          /* ToastProvider wraps the z-[2] wrapper (renders no DOM of its own)
            so toasts are body-level and stack above the modal overlays */
        }
        <ToastProvider>
          <div class="flex flex-col min-h-screen font-montserrat relative z-[2]">
            {/* ===== PROVIDERS ===== */}
            <NotificationUpdate />
            <NavigatorProvider>
              <div class="flex flex-col min-h-screen">
                {/* ===== LAYOUT STRUCTURE ===== */}
                {chainLabel && (
                  <ChainBanner
                    label={chainLabel.label}
                    height={chainLabel.height}
                    blockHash={chainLabel.blockHash}
                    chain={clientChain}
                    forkBlock={ECX_FORK_BLOCK}
                    transactionsOpen={chainEnv().get(
                      "ECX_BROADCAST_ENABLED",
                    ) ===
                      "true"}
                  />
                )}
                {clientChain ? <Header chain={clientChain} /> : <Header />}
                <main
                  class="flex flex-col flex-grow w-full max-w-desktop mx-auto px-shell-mobile mobileLg:px-shell-tablet tablet:px-shell-desktop"
                  f-client-nav
                >
                  <Partial name="body">
                    <Component />
                  </Partial>
                </main>
                <Footer />
              </div>
            </NavigatorProvider>
          </div>
        </ToastProvider>

        {/* ===== MODAL LAYER ===== */}
        <ModalProvider />

        {/* ===== PERFORMANCE OPTIMIZATION ===== */}
        <PageVisibilityManager />
        <AnimationControlsManager />
        <WebVitalsReporter />
      </body>
    </html>
  );
}

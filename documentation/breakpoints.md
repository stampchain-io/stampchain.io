# Breakpoints

Viewport breakpoints for stampchain.io. Tailwind CSS **3.4** (`npm:tailwindcss@3.4.17`).

Custom screens live in `theme.extend.screens` in [`tailwind.config.ts`](../tailwind.config.ts). Prefixes are **min-width** (mobile-first): `tablet:` applies at 1024px and up. Widths without a custom screen use `min-[…px]:`.

The same pixel values are mirrored in [`lib/constants/constants.ts`](../lib/constants/constants.ts) as `BREAKPOINTS` for JS (`useBreakpoints`, galleries, pagination).

## Scale

Sorted by the width where the style starts.

| Min-width | App name | Source |
| --- | --- | --- |
| 360px | | JavaScript only (`BREAKPOINTS.mobileSm`, display counts, Swiper). Not a Tailwind screen. |
| 420px | | Arbitrary `min-[420px]:` |
| 480px | | Arbitrary `min-[480px]:` |
| 520px | | Arbitrary `min-[520px]:` |
| 568px | `mobileMd` | Custom screen |
| 640px | | Arbitrary `min-[640px]:` |
| 768px | `mobileLg` | Custom screen |
| 880px | | Arbitrary `min-[880px]:` |
| 940px | | Arbitrary `min-[940px]:` |
| 1024px | `tablet` | Custom screen |
| 1080px | | Arbitrary `min-[1080px]:` |
| 1280px | | Arbitrary `min-[1280px]:` |
| 1440px | `desktop` | Custom screen |

`max-w-desktop` is a separate token: `theme.extend.maxWidth.desktop` is **1920px** (page content cap), and it is a width utility.

## Custom screens

Defined under `theme.extend.screens`:

| Prefix | Min-width | Class uses |
| --- | --- | --- |
| `mobileMd:` | 568px | ~160 utilities across ~40 files. Phone layouts, gallery columns, form rows. |
| `mobileLg:` | 768px | ~230 utilities across ~55 files. Shell padding switches here (`px-shell-mobile` → `mobileLg:px-shell-tablet`). |
| `tablet:` | 1024px | ~400 utilities across ~90 files. Most common prefix. Header treats this width as the desktop nav (`innerWidth >= 1024`). Shell padding switches to `tablet:px-shell-desktop`. |
| `desktop:` | 1440px | ~100 utilities across ~20 files. Wide grids and stamp-detail columns. |

No `max-*` screen variants appear in class names. Narrow layouts are written as the base style, with a min-width prefix for the wider layout. `mobileSm` is not a screen here. The name still exists in JavaScript at 360px.

Button, icon, sorting, badge, and BTC-value maps use `sm`, `md`, `lg`, and `xl` as fixed control sizes. Those keys do not follow the viewport. Example: `buttonSize` in [`components/button/styles.ts`](../components/button/styles.ts).

## Arbitrary widths

One-off `min-[…px]:` utilities. They are real breakpoints; they are just missing from `screens`.

| Min-width | Uses | Where it shows up |
| --- | --- | --- |
| 420px | ~63 | Smallest “a bit wider than 360” step. Extra labels, 320px drawers (header, filter), gallery columns (`StampGalleryHome`), card grids (`CollectionCard`, `LeaderboardCard`, `SRC20Card`, `StampCard`). |
| 480px | ~32 | Collection card image size, send-tool label, press-kit icons, create-stamp preview height. SRC-20 detail header flips to a row. Toast anchors to the left. Recent-sales Swiper adds a slide. |
| 520px | ~51 | How-to author row and article headers. Contact CTA reveals another word. SRC-20 header bar. |
| 640px | ~7 | SRC-20 detail header bar width. `ProgressiveEstimationIndicator` swaps the short and long status text. `BlockSelector` abbreviates the hash at `innerWidth >= 640`. |
| 880px | ~6 | Extra grid column on collection and leaderboard cards, between `mobileLg` and `tablet`. SRC-20 header bar. |
| 940px | ~20 | Stamp detail page splits into two columns (`routes/stamp/[id].tsx`, `StampInfo`) before `tablet`. Wallet settings form goes back to a row. Media page splits 50/50. |
| 1080px | ~13 | Create-stamp canvas height. Press-kit icon size. SRC-20 overview and minting tables restore column mins just above `tablet`. |
| 1280px | ~7 | Press-kit icons, SRC-20 minting compact columns, and the wallet stamp gallery (`min-[1280px]:grid-cols-4`). |

## CSS `@media`

Hand-written queries in static CSS. `max-width` here is the last pixel **included**, so several rules are one pixel under the matching min-width screen.

| Query | Aligns with | File |
| --- | --- | --- |
| `max-width: 359px` | Below 360px | `static/estamps.css` |
| `max-width: 360px` | Through 360px | `static/carousel.css` (slide width) |
| `min-width: 361px` and `max-width: 768px` | From 361px through `mobileLg` | `static/carousel.css` |
| `max-width: 567px` | Below `mobileMd` (568) | `static/estamps.css`, `static/carousel.css` |
| `max-width: 767px` | Below `mobileLg` | `static/carousel.css` |
| `max-width: 768px` | Through `mobileLg` | `static/styles.css` (scrollbar). Also a dashboard script. |
| `min-width: 768px` | `mobileLg` and up | `static/estamps.css` |
| `min-width: 769px` | Above `mobileLg` | `static/carousel.css` |
| `max-width: 1023px` | Below `tablet` | `static/carousel.css` |
| `max-width: 1439px` | Below `desktop` | `static/carousel.css` |

## JavaScript

`BREAKPOINTS` in [`lib/constants/constants.ts`](../lib/constants/constants.ts):

| Key | px |
| --- | --- |
| `mobileSm` | 360 |
| `mobileMd` | 568 |
| `mobileLg` | 768 |
| `tablet` | 1024 |
| `desktop` | 1440 |

[`lib/hooks/useBreakpoints.ts`](../lib/hooks/useBreakpoints.ts) maps the window onto that list. `isMobile()` is width under `tablet` (1024). The current name is `mobileSm` below 568, then `mobileMd`, `mobileLg`, `tablet`, `desktop`.

Other readers of the same numbers:

| Check | px | Role |
| --- | --- | --- |
| `StampGallery` Swiper defaults | 360, 568, 768, 1024, 1440 | Slides per view. Comments name `mobileSm` through `desktop`. |
| `CollectionGallery`, `CollectionGalleryBanner` | `BREAKPOINTS` | Display counts. |
| `PaginationButtons` | &lt;568, &lt;768, &lt;1024, else | Labels `mobileSm`, `mobileMd`, `mobileLg`, `tablet`. Widths at 1024 and above stay `tablet` (no `desktop` bucket). |
| `Header`, `WalletButton`, `ToolsButton`, `ScrollContainer` | 1024 | `tablet`. |
| `Carousel`, `StampCard` abbreviation, carousel slider `MOBILE_LG` | 768 | `mobileLg`. |
| `BlockSelector` | 640 | Same width as `min-[640px]:`. |
| Recent sales Swiper (`StampSales`) | 480, 568, **820**, 1024, 1440 | 820px is only this carousel (5 slides). |

## Spacing that follows the scale

These are spacing tokens in `theme.extend.spacing`, applied **at** the screens above. They are gutter sizes.

| Token | Size | Applied from |
| --- | --- | --- |
| `shell-mobile` | 12px | Base (header, footer, page shell) |
| `shell-tablet` | 20px | `mobileLg:` (768px) |
| `shell-desktop` | 32px | `tablet:` (1024px) |
| `section-mobile` | 20px | Base (`containerGap`) |
| `section-tablet` | 20px | `mobileLg:` |
| `section-desktop` | 20px | `tablet:` |

The section gap is 20px at every step. The shell gutter is the one that grows: 12 → 20 → 32.

# Breakpoints

Viewport breakpoints for stampchain.io. Tailwind CSS **3.4** (`npm:tailwindcss@3.4.17`).

Custom screens live in `theme.extend.screens` in [`tailwind.config.ts`](../tailwind.config.ts), so Tailwind’s default screens stay active and the custom names are added beside them. Prefixes are **min-width** (mobile-first): `tablet:` applies at 1024px and up.

The same pixel values are mirrored in [`lib/constants/constants.ts`](../lib/constants/constants.ts) as `BREAKPOINTS` for JS (`useBreakpoints`, galleries, pagination).

## Scale

Sorted by the width where the style starts. Two names on one row are the same pixel value.

| Min-width | App name | Default Tailwind name | Source |
| --- | --- | --- | --- |
| 360px | `mobileSm` | | Custom screen |
| 420px | | | Arbitrary `min-[420px]:` |
| 480px | | | Arbitrary `min-[480px]:` |
| 520px | | | Arbitrary `min-[520px]:` |
| 568px | `mobileMd` | | Custom screen |
| 640px | | `sm` | Tailwind default |
| 768px | `mobileLg` | `md` | Custom screen and Tailwind default |
| 880px | | | Arbitrary `min-[880px]:` |
| 900px | | | Arbitrary `min-[900px]:` |
| 940px | | | Arbitrary `min-[940px]:` |
| 1024px | `tablet` | `lg` | Custom screen and Tailwind default |
| 1080px | | | Arbitrary `min-[1080px]:` |
| 1090px | | | Arbitrary `min-[1090px]:` |
| 1280px | | `xl` | Tailwind default |
| 1440px | `desktop` | | Custom screen |
| 1536px | | `2xl` | Tailwind default, unused in classes |

`desktop` is 1440px. Tailwind’s default `xl` is **1280px**. The comment on `desktop` in `tailwind.config.ts` calls that value Tailwind’s `xl`; the default `xl` step is the row above, and `desktop` sits between `xl` and `2xl`.

`max-w-desktop` is a separate token: `theme.extend.maxWidth.desktop` is **1920px** (page content cap), and it is a width utility.

## Custom screens

Defined under `theme.extend.screens`:

| Prefix | Min-width | Matches | Class uses |
| --- | --- | --- | --- |
| `mobileSm:` | 360px | | Stamp detail grid and the stamp-create grid (`mobileSm:grid-cols-3`). Also a display-count key (`StampGalleryHome`, `StampListings`) and the Swiper default at 360. |
| `mobileMd:` | 568px | | ~160 utilities across ~40 files. Phone layouts, gallery columns, form rows. |
| `mobileLg:` | 768px | Tailwind `md` | ~230 utilities across ~55 files. Shell padding switches here (`px-shell-mobile` → `mobileLg:px-shell-tablet`). |
| `tablet:` | 1024px | Tailwind `lg` | ~400 utilities across ~90 files. Most common prefix. Header treats this width as the desktop nav (`innerWidth >= 1024`). Shell padding switches to `tablet:px-shell-desktop`. |
| `desktop:` | 1440px | | ~100 utilities across ~20 files. Wide grids and stamp-detail columns. |

`mobile-568` is commented out in the config. Use `mobileSm` (360px) or `mobileMd` (568px).

No `max-mobileSm:`, `max-tablet:`, or other `max-*` screen variants appear in class names. Narrow layouts are written as the base style, with a min-width prefix for the wider layout.

## Default Tailwind names

These are Tailwind’s built-in screens. They were kept because custom screens are under `extend`.

| Prefix | Min-width | Viewport classes in the app |
| --- | --- | --- |
| `sm:` | 640px | [`components/indicators/ProgressiveEstimationIndicator.tsx`](../components/indicators/ProgressiveEstimationIndicator.tsx) (`hidden sm:inline` / `sm:hidden`). [`BlockSelector`](../islands/content/blockContent/BlockSelector.tsx) uses `innerWidth >= 640` for address length. |
| `md:` | 768px | [`StampGalleryWallet`](../islands/section/gallery/StampGalleryWallet.tsx) (`md:grid-cols-2`) and [`BlockTransactions`](../islands/content/blockContent/BlockTransactions.tsx) (`md:mr-5`). Same pixel as `mobileLg:`. |
| `lg:` | 1024px | `StampGalleryWallet` only (`lg:grid-cols-3`). Same pixel as `tablet:`. |
| `xl:` | 1280px | `StampGalleryWallet` only (`xl:grid-cols-4`). Also `min-[1280px]:` on the press kit and the SRC-20 minting table. |
| `2xl:` | 1536px | Available. No viewport class uses it. |

`sm` / `md` / `lg` / `xl` also name **component sizes** (button, icon, sorting, badges, BTC value). Those keys pick a fixed control size. They do not read the viewport. Example: `buttonSize` maps in [`components/button/styles.ts`](../components/button/styles.ts).

Prefer the app names (`mobileLg`, `tablet`, `desktop`) when the pixel matches, so a layout reads as one scale. `sm`, `xl`, and the arbitrary widths below are the steps that have no app name.

## Arbitrary widths

One-off `min-[…px]:` utilities. They are real breakpoints; they are just missing from `screens`.

| Min-width | Uses | Where it shows up |
| --- | --- | --- |
| 420px | ~63 | Smallest “a bit wider than 360” step. Extra labels, 320px drawers (header, filter), gallery columns (`StampGalleryHome`), card grids (`CollectionCard`, `LeaderboardCard`, `SRC20Card`, `StampCard`). |
| 480px | ~32 | Collection card image size, send-tool label, press-kit icons, create-stamp preview height. SRC-20 detail header flips to a row. Toast anchors to the left. Recent-sales Swiper adds a slide. |
| 520px | ~51 | How-to author row and article headers. Contact CTA reveals another word. SRC-20 header bar. |
| 640px | 1 class | SRC-20 detail header bar width. Same pixel as `sm`. |
| 880px | ~6 | Extra grid column on collection and leaderboard cards, between `mobileLg` and `tablet`. SRC-20 header bar. |
| 900px | ~5 | Stamp detail page splits into two columns (`routes/stamp/[id].tsx`, `StampInfo`) before `tablet`. |
| 940px | ~15 | Wallet settings form goes back to a row. Media page splits 50/50. |
| 1080px | ~6 | Create-stamp canvas height. Press-kit icon size. |
| 1090px | ~7 | SRC-20 overview and minting tables restore column mins just above `tablet`. |
| 1280px | ~6 | Press-kit icons and SRC-20 minting compact columns. Same pixel as `xl`. |

## CSS `@media`

Hand-written queries in static CSS. `max-width` here is the last pixel **included**, so several rules are one pixel under the matching min-width screen.

| Query | Aligns with | File |
| --- | --- | --- |
| `max-width: 359px` | Below `mobileSm` | `static/estamps.css` |
| `max-width: 360px` | Through `mobileSm` | `static/carousel.css` (slide width) |
| `min-width: 361px` and `max-width: 768px` | After `mobileSm`, through `mobileLg` | `static/carousel.css` |
| `max-width: 567px` | Below `mobileMd` (568) | `static/estamps.css`, `static/carousel.css` |
| `max-width: 767px` | Below `mobileLg` / `md` | `static/carousel.css` |
| `max-width: 768px` | Through `mobileLg` / `md` | `static/styles.css` (scrollbar). Also a dashboard script. |
| `min-width: 768px` | `mobileLg` / `md` and up | `static/estamps.css` |
| `min-width: 769px` | Above `mobileLg` | `static/carousel.css` |
| `max-width: 1023px` | Below `tablet` / `lg` | `static/carousel.css` |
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
| `Header`, `WalletButton`, `ToolsButton`, `ScrollContainer` | 1024 | `tablet` / `lg`. |
| `Carousel`, `StampCard` abbreviation, carousel slider `MOBILE_LG` | 768 | `mobileLg` / `md`. |
| `BlockSelector` | 640 | Tailwind `sm`. |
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

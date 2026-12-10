# Breakpoints

Viewport breakpoints for stampchain.io. Tailwind CSS **3.4** (`npm:tailwindcss@3.4.17`).

Screens are set on `theme.screens` in [`tailwind.config.ts`](../tailwind.config.ts). That **overrides** Tailwind's built-in `sm` / `md` / `lg` / `xl` / `2xl`, so those prefixes are not generated. Prefixes are **min-width** (mobile-first): `desktop-sm:` applies at 1024px and up.

Class prefixes are kebab-case. The same pixel values are camelCase keys on `BREAKPOINTS` in [`lib/constants/constants.ts`](../lib/constants/constants.ts), used by [`lib/hooks/useBreakpoints.ts`](../lib/hooks/useBreakpoints.ts), galleries, and pagination.

## Scale

Sorted by the width where the style starts.

| Min-width | Class prefix | JS key | Source |
| --- | --- | --- | --- |
| 360px | | `mobileXs` | JavaScript only. Not a Tailwind screen. |
| 420px | `mobile-sm:` | `mobileSm` | Named screen |
| 480px | | | Arbitrary `min-[480px]:` |
| 520px | `mobile-md:` | `mobileMd` | Named screen |
| 580px | `mobile-lg:` | `mobileLg` | Named screen |
| 640px | | | Arbitrary `min-[640px]:` |
| 768px | `tablet-sm:` | `tabletSm` | Named screen |
| 880px | `tablet-md:` | `tabletMd` | Named screen |
| 940px | `tablet-lg:` | `tabletLg` | Named screen |
| 1024px | `desktop-sm:` | `desktopSm` | Named screen |
| 1080px | `desktop-md:` | `desktopMd` | Named screen |
| 1280px | `desktop-lg:` | `desktopLg` | Named screen |
| 1440px | `desktop-xl:` | `desktopXl` | Named screen |

Below 420px, write the base utility with no prefix.

`max-w-desktop` is a separate token: `theme.extend.maxWidth.desktop` is **1920px** (page content cap). It is a width utility, not a screen. `shell-mobile` / `shell-tablet` / `shell-desktop` and `section-mobile` / `section-tablet` / `section-desktop` are spacing tokens. Their names were not changed with the screens.

No `max-*` screen variants appear in class names. Narrow layouts are the base style, with a min-width prefix for the wider layout.

Button, icon, sorting, badge, and BTC-value maps use `sm`, `md`, `lg`, and `xl` as fixed control sizes. Those keys do not follow the viewport. Example: `buttonSize` in [`components/button/styles.ts`](../components/button/styles.ts).

## Named screens

| Prefix | Min-width | Where it shows up |
| --- | --- | --- |
| `mobile-sm:` | 420px | Smallest step above the base. Extra labels, drawers, gallery columns, card grids. |
| `mobile-md:` | 520px | How-to author rows, contact CTA, SRC-20 header bar. |
| `mobile-lg:` | 580px | Phone layouts, gallery columns, form rows. |
| `tablet-sm:` | 768px | Shell padding switches here (`px-shell-mobile` to `tablet-sm:px-shell-tablet`). |
| `tablet-md:` | 880px | Extra grid column on collection and leaderboard cards. SRC-20 header bar. |
| `tablet-lg:` | 940px | Stamp detail splits into two columns before `desktop-sm`. Wallet settings returns to a row. |
| `desktop-sm:` | 1024px | Most common prefix. Header treats this width as the desktop nav. Shell padding switches to `desktop-sm:px-shell-desktop`. |
| `desktop-md:` | 1080px | Create-stamp canvas height. SRC-20 table column mins. |
| `desktop-lg:` | 1280px | Press-kit icons, SRC-20 minting columns, wallet stamp gallery. |
| `desktop-xl:` | 1440px | Wide grids and stamp-detail columns. |

## Arbitrary widths

These two steps are real breakpoints and are intentionally not named screens.

| Min-width | Where it shows up |
| --- | --- |
| 480px | Collection card image size, send-tool label, press-kit icons, create-stamp preview height. SRC-20 detail header flips to a row. Toast anchors to the left. Recent-sales Swiper adds a slide. |
| 640px | SRC-20 detail header bar width. `ProgressiveEstimationIndicator` swaps the short and long status text. `BlockSelector` abbreviates the hash at `innerWidth >= 640`. |

## CSS `@media`

Hand-written queries in static CSS. Pixel values are unchanged. `max-width` here is the last pixel **included**, so several rules are one pixel under the matching min-width screen.

| Query | Aligns with | File |
| --- | --- | --- |
| `max-width: 359px` | Below `mobileXs` | `static/estamps.css` |
| `max-width: 360px` | Through `mobileXs` | `static/carousel.css` (slide width) |
| `min-width: 361px` and `max-width: 768px` | Just above `mobileXs` through `tablet-sm` | `static/carousel.css` |
| `max-width: 579px` | Below `mobile-lg` | `static/estamps.css`, `static/carousel.css` |
| `max-width: 767px` | Below `tablet-sm` | `static/carousel.css` |
| `max-width: 768px` | Through `tablet-sm` | `static/styles.css` (scrollbar) |
| `min-width: 768px` | `tablet-sm` and up | `static/estamps.css` |
| `min-width: 769px` | Above `tablet-sm` | `static/carousel.css` |
| `max-width: 1023px` | Below `desktop-sm` | `static/carousel.css` |
| `max-width: 1439px` | Below `desktop-xl` | `static/carousel.css` |

## JavaScript

`BREAKPOINTS` keys, largest first:

| Key | px | Tailwind |
| --- | --- | --- |
| `desktopXl` | 1440 | `desktop-xl` |
| `desktopLg` | 1280 | `desktop-lg` |
| `desktopMd` | 1080 | `desktop-md` |
| `desktopSm` | 1024 | `desktop-sm` |
| `tabletLg` | 940 | `tablet-lg` |
| `tabletMd` | 880 | `tablet-md` |
| `tabletSm` | 768 | `tablet-sm` |
| `mobileLg` | 580 | `mobile-lg` |
| `mobileMd` | 520 | `mobile-md` |
| `mobileSm` | 420 | `mobile-sm` |
| `mobileXs` | 360 | none |

`useBreakpoints()` reports the largest key the window has reached. Below 360px the name is still `mobileXs`. `isMobile()` is width under `desktopSm` (1024).

Display counts (`StampGallery`, `StampGalleryHome`, `StampListings`, stamp detail, collection galleries) only branch at five of these widths. The key names are the renamed ones. `mobileLg` is 580px; the old `mobileMd` cut was 568px.

| Key | px | Was |
| --- | --- | --- |
| `mobileXs` | 360 | `mobileSm` |
| `mobileLg` | 580 | `mobileMd` (was 568) |
| `tabletSm` | 768 | `mobileLg` |
| `desktopSm` | 1024 | `tablet` |
| `desktopXl` | 1440 | `desktop` |

`PaginationButtons` uses the same four buckets: below 580 `mobileXs`, below 768 `mobileLg`, below 1024 `tabletSm`, otherwise `desktopSm`.

Other readers:

| Check | px | Name |
| --- | --- | --- |
| `StampGallery` Swiper defaults | 360, 580, 768, 1024, 1440 | `mobileXs`, `mobileLg`, `tabletSm`, `desktopSm`, `desktopXl` |
| Carousel slider `TABLET_SM` | 768 | `tabletSm` |
| `BlockSelector` | 640 | Arbitrary, same as `min-[640px]:` |
| Recent sales Swiper (`StampSales`) | 480, 580, **820**, 1024, 1440 | 480 and 820 have no named screen |

## Spacing that follows the scale

These are spacing tokens in `theme.extend.spacing`, applied **at** the screens above. They are gutter sizes. The token names did not change.

| Token | Size | Applied from |
| --- | --- | --- |
| `shell-mobile` | 12px | Base (header, footer, page shell) |
| `shell-tablet` | 20px | `tablet-sm:` (768px) |
| `shell-desktop` | 32px | `desktop-sm:` (1024px) |
| `section-mobile` | 20px | Base (`containerGap`) |
| `section-tablet` | 20px | `tablet-sm:` |
| `section-desktop` | 20px | `desktop-sm:` |

The section gap is 20px at every step. The shell gutter is the one that grows: 12 → 20 → 32.

## Previous names

| Old prefix | px | New prefix |
| --- | --- | --- |
| `min-[420px]:` | 420 | `mobile-sm:` |
| `min-[520px]:` | 520 | `mobile-md:` |
| `mobileMd:` | 568, now 580 | `mobile-lg:` |
| `mobileLg:` | 768 | `tablet-sm:` |
| `min-[880px]:` | 880 | `tablet-md:` |
| `min-[940px]:` | 940 | `tablet-lg:` |
| `tablet:` | 1024 | `desktop-sm:` |
| `min-[1080px]:` | 1080 | `desktop-md:` |
| `min-[1280px]:` | 1280 | `desktop-lg:` |
| `desktop:` | 1440 | `desktop-xl:` |

`min-[480px]:` and `min-[640px]:` were left as arbitrary variants. The old JS key `mobileSm` (360) is now `mobileXs`.

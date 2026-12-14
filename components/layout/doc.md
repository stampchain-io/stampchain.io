# Global Layout UI Documentation

## Overview

The app UI is inspired by Apple design principles, with dark themed multilayered glassmorphism design and large border radius for rounded containers, forms, buttons and other elements

## Architecture

### Layer Hierarchy
```
┌─────────────────────────────────────────────────────┐
│  Layer 0: Background Animation (BackgroundTopology) │
│  - Particle flow field                              │
│  - Base visual foundation                           │
└─────────────────────────────────────────────────────┘
                        ▲
┌─────────────────────────────────────────────────────┐
│  Overlay Layer: Drawers & Modals                    │
│  - container0                                       │
│  - backdrop-blur-lg                                 │
│  - Used by: FilterDrawer, Header mobile menu        │
└─────────────────────────────────────────────────────┘
                        ▲
┌─────────────────────────────────────────────────────┐
│  Layer 1: Primary Containers                        │
│  - container1 (rounded-3xl)                         │
│  - Page bodies, cards, tokens                       │
│  - Used by: Body containers, StampCards             │
└─────────────────────────────────────────────────────┘
                        ▲
┌─────────────────────────────────────────────────────┐
│  Layer 2: Nested Elements                           │
│  - container2 (rounded-2xl)                         │
│  - Child containers, detail tables                  │
│  - Used by: Nested cards, detail rows               │
└─────────────────────────────────────────────────────┘
```

## Design Principles

- Layer 0 - Base layer:
  - Background topology animation ([Background Animation](#background-animation)):
    - Particle flow field on black. Colors are the primary scale plus black.
    - Fuchsia on Bitcoin. Amber on ECX, from the `--color-primary-*` override.

- Overlay layer styles:
  - Container0
    - Used for drawers background and modal (base) containers
    - Darker black background with gradient opacity
    - Background blur:
      - backdrop-blur-lg
    - Background: Linear gradient to bottom
      - bg-gradient-to-b from-color-neutral-950/80 via-color-neutral-900/90 to-color-neutral-1000
    - Note: Rounded corners, borders and shadows are applied by individual components using this overlay
      - Drawers (FilterDrawer, Header mobile menu) typically use:
        - Rounded corners (24px): rounded-3xl (applied to left or right side depending on drawer position)
        - Border: border border-color-neutral-800
        - Shadows:
          - Left drawer: shadow-[-12px_0_12px_-6px_rgba(8,7,8,0.75)]
          - Right drawer: shadow-[12px_0_12px_-6px_rgba(8,7,8,0.75)]
      - Modal containers (`ModalBase`) typically use:
        - Rounded corners (24px): rounded-3xl, border border-color-neutral-800
        - Shadow: the shared `shadow` constant — shadow-[0_4px_8px_rgba(13,11,13,0.2),inset_0_1px_0_rgba(13,11,13,0.1),inset_0_-1px_0_rgba(13,11,13,0.1),inset_0_0_1px_1px_rgba(13,11,13,0.1)]

- Layer 1:
  - Container1
    - Used for page body containers, stampcards, tokencards
    - Black background with medium opacity
    - Rounded corners (24px) and small background blur:
      - rounded-3xl backdrop-blur-sm
    - Background: Linear gradient to bottom
      - bg-gradient-to-b from-color-neutral-800/40 via-color-neutral-900/60 to-neutral-950/80
    - Border: border border-color-neutral-800
    - Shadow: not embedded in `container1` itself — composed separately via the shared `shadow` constant (outer + inner shadow) where needed, e.g. `containerCardTable` combines `container1` with `shadowGlowPurple`

- Layer 2 styles:
  - Container2
    - Used for child containers inside of parent layer 1 containers, and as the base for pills (`containerPill`, `containerPillCount`) and the icon-row container (`containerIcon`)
    - Black background with medium-high opacity, no blur
    - Rounded corners (16px):
      - rounded-2xl
    - Background: Linear gradient to bottom
      - bg-gradient-to-b from-color-neutral-800/40 via-color-neutral-900/60 to-neutral-900/80
    - Border: border border-color-neutral-700

  - Container2Hover
    - Combines `container2` with a border hover transition
    - Intended to be used with layer 2 elements (e.g. `containerCard`)
    - Adds: hover:border-color-hover + `transitionColors`

  - Container3
    - Used mainly inside cards, one level deeper than Layer 2 (rounded-xl, cursor-default, select-none)
    - Background: Linear gradient to bottom
      - bg-gradient-to-b from-color-neutral-800/80 via-color-neutral-900/90 to-color-neutral-900
    - Border: border border-color-neutral-800

### Layer Comparison

| Layer | Blur | Border Radius | Opacity | Use Case | Examples |
|-------|------|---------------|---------|----------|----------|
| **Overlay** | backdrop-blur-lg | Component-specific (24px typical) | 80-90% | Modals, Drawers | FilterDrawer, Header menu, ModalBase |
| **Layer 1** | backdrop-blur-sm | rounded-3xl (24px) | 40-80% | Primary containers | Page bodies, StampCards, TokenCards |
| **Layer 2** | none (flat) | rounded-2xl (16px) | 40-80% | Nested elements | Detail tables, nested cards, pills, cards |
| **Layer 3** | none (flat) | rounded-xl | 80-90% | Innermost card elements | Card sub-sections |

## Core Components

### Server-Side Components (`components/layout/`)

- **styles.ts**: Global layout style definitions and utilities
  - **Purpose**: Centralized style constant exports
  - **Exports**:
    - Transition utilities: `transitionColors`, `transitionTransform`, `transitionAll`
    - Shadow variants: `shadow`, `shadowL2`, `shadowGlowPurple`, `shadowGlowGrey`
    - Container layers: `container0`, `container1`, `container2`, `container2Hover`, `containerIcon`, `container3`
    - Pill styles: `containerPill`, `containerPillCount`
    - Body styles: `body`, `bodyTool`, `bodyArticle`
    - Container styles: `containerBackground`, `containerGap`, `containerDetailImage`, `containerStickyBottom`, `containerCard`, `containerCardTable`, `containerColData`, `containerColForm`, `containerRowForm`
    - Grid styles: `gridCardSm`, `gridCardMd`, `gridCardLg`, `gridCardMdSplitSm`, `gridCardMdSplitMd`, `gridCardMdSplitLg`, and helpers `gridCard()`, `gridCardWallet()`
    - Row/col styles: `rowForm`, `rowResponsiveForm`, `rowContainerBackground`, `colContainerBackground`
    - Cell styles: `cellLeftL2Card`, `cellRightL2Card`, `cellCenterL2Card`, `cellLeftL2Detail`, `cellRightL2Detail`, `cellCenterL2Detail`, `cellStickyLeft`, `cellStickyLeft2` (the older `cellLeftCard`/`cellRightCard`/`cellCenterCard` Layer-1 variants are commented out and unused — replaced by the L2 variants above)
    - Image styles: `imagePreviewTool`, `imageUploadTool`
    - Loader styles: `loaderSpinXsGrey`/`loaderSpinSmGrey`/`loaderSpinGrey`/`loaderSpinLgGrey`, `loaderSpinXsPurple`/`loaderSpinSmPurple`/`loaderSpinPurple`/`loaderSpinLgPurple`, `loaderSkeleton`
    - Alignment utilities: `alignmentClasses` (`{ left, center, right }`) and `AlignmentType` (used by `StatStyles.tsx`)
    - Type: `LayoutStyles` (see [Type Definitions](#type-definitions))
  - **Location**: `components/layout/styles.ts`
  - **Usage**: Import specific style constants to maintain consistency across components

- **ModalBase.tsx**: Base modal component with consistent styling and behavior
  - **Purpose**: Reusable modal foundation for all modal dialogs
  - **Key Features**: Container overlay styling, keyboard shortcuts (Escape closes only this layer; ignored on the base layer while a stacked modal is open, and key-repeat is ignored), close button with delayed tooltip, optional `headerAction` rendered at the top-left, opposite the close icon, animation support, responsive width. Close is bound to the layer via `useModalLayer()`
  - **Props**: `onClose`, `title`, `subtitle`, `variant`, `children`, `className`, `contentClassName`, `hideHeader`, `headerAction`
  - **Also exports**: `handleModalClose()` — standalone helper that triggers the same close animation/timing as the in-component close handler, for callers that need to close the modal without rendering `ModalBase`'s own close button. It closes the top-most mounted layer (`getTopModalContainer`)

- **ModalSearchBase.tsx**: Specialized search modal container
  - **Purpose**: Modal container specifically for search functionality
  - **Key Features**: Layer-1 container styling, responsive width, keyboard shortcuts (Escape, Ctrl/Cmd+S)
  - **Props**: `children`, `onClose`

- **ScrollContainer.tsx**: Table scroll management component
  - **Purpose**: Manages scrollbar padding for table containers
  - **Key Features**: Dynamic scrollbar padding calculation, ResizeObserver for responsive adjustments, different padding for mobile vs desktop
  - **Props**: `children`, `class`, `onScroll`

- **MetaTags.tsx**: SEO and meta information management
  - **Purpose**: Manages page metadata, OpenGraph tags, and social media cards
  - **Key Features**: Essential meta tags, favicon/manifest links (with a dark/light theme-aware SVG favicon refresh script), canonical URL + machine-readable `llms.txt` alternate link, OpenGraph tags, Twitter Card support, JSON-LD structured data (`WebSite` + `Organization`), conditional rendering
  - **Props**: `title`, `description`, `image`, `skipImage`, `skipTitle`, `skipDescription`, `skipOgMeta`, `canonicalUrl`, `ogUrl`

- **EmptyState.tsx**: Shared "no results" state component
  - **Purpose**: Reused across wallet/explorer/marketplace/stamp overview pages so the icon + copy + container styling for empty states stays in one place
  - **Key Features**: Renders one or more icons (via `Icon` from `$components/icon/IconBase.tsx`) above a label; switches between `colContainerBackground` (icon present) and `rowContainerBackground` (no icon) container styles
  - **Props**: `label`, `icon` (single `IconVariants["name"]` or an array), `className`
  - **Note**: Imports concrete modules directly (not the `$layout`/`$icon` barrels) to avoid circular re-export chains

- **PillContentCount.tsx**: Floating count badge
  - **Purpose**: Floating count badge shown above a tab/selector row, reflecting only the currently active tab/section's own count
  - **Key Features**: Positions itself absolutely (`-top-1 right-0`) using the `containerPillCount` style; callers compute the count/label/fallback locally and pass the finished node as `value` — this component only owns the pill's visual style and default position
  - **Props**: `value` (`ComponentChildren`), `class`

- **StatStyles.tsx**: Stat display components
  - **Purpose**: Shared label/value display patterns for stats (card headers, price rows, detail pages)
  - **Exports**:
    - `StatItem` — label + value pair (`labelXs` / `valueSm`), optionally alignable and wrapped in a link
    - `StatTitle` — label + larger value pair (`labelXs` / `valueXl`), optionally alignable and wrapped in a link
    - `StatPrice` — BTC price (+ optional USD price and `ActivityLevelIndicator`), alignable
  - **Key Features**: Shared `alignmentClasses` from `styles.ts`, optional `href`/`target` to render as a link, hover color transition on the value
  - **Props**: See `StatItemProps`, `StatTitleProps`, `StatPriceProps` in `$types/ui.d.ts`

- **types.ts**: Layout type definitions and constants
  - **Purpose**: TypeScript interfaces, constants and utilities for layout components
  - **Key Features**: Donate CTA data structures (`TxOutput`, `Transaction`, `DonateStampData`), SRC20 table column definitions (`MINTED_COLUMNS`, `MINTING_COLUMNS`, `TableColumn`), table/data types (`TableType`, `TabData`, `FetchResponse`), timeframe types (`SRC20ViewType`, `Timeframe`), and the `colGroup()` helper for building `<colgroup>` column metadata from column widths
  - **Usage**: Provides type safety for layout-related data structures

- **data.ts**: FAQ and content data management
  - **Purpose**: Centralized content management for FAQ sections and static data
  - **Key Features**: Comprehensive FAQ content for Bitcoin Stamps (`FAQ_CONTENT`), multi-paragraph support, organized sections, external link management
  - **Usage**: Data source for FAQ pages and informational content

- **index.ts**: Module exports and re-exports
  - **Purpose**: Central export file for all layout components and utilities
  - **Key Features**: Re-exports layout components (`MetaTags`, `styles.ts`, `types.ts`, `data.ts`, `ScrollContainer`, `ModalBase`, `ModalSearchBase`, `StatStyles`, `PillContentCount`, `EmptyState`) alongside related islands (`Footer`, `ScrollFadeRow`, `NavigatorProvider`, `FontLoader`)
  - **Usage**: Single import point (`$layout`) for all layout-related functionality
  - **Note**: `PerformanceUtils.tsx` (see below) is present in `components/layout/` but is **not** re-exported from `index.ts` — import it directly if needed

- **PerformanceUtils.tsx**: Rendering/loading performance helpers
  - **Purpose**: Small presentational utilities for improving perceived and actual page performance
  - **Exports**:
    - `OptimizedContent` — wraps children with a `content-visibility` style tuned by a `priority` level (`critical`/`high`/`medium`/`low`)
    - `LazySection` — defers rendering of below-the-fold content via `content-visibility: auto` and a `contain-intrinsic-size` placeholder
    - `CriticalResource` — renders a `<link rel="preload">` (or other `rel`) tag for a critical resource
    - `ResourceHints` — renders DNS-prefetch/preconnect `<link>` tags for `stampchain.io`, `esm.sh`, and Google Fonts
  - **Usage**: Not currently re-exported from `index.ts`; import directly from `$components/layout/PerformanceUtils.tsx` when needed

## Related Island Components

### **islands/layout/** - Client-Side Layout Components
- **BackgroundTopology.tsx**: Animated background topology lines
- **Footer.tsx**: Application footer with navigation and links
- **ScrollFadeRow.tsx**: Horizontal scroll container with edge fade
- **NavigatorProvider.tsx**: Navigation state management
- **ModalProvider.tsx**: Modal state and overlay management
- **FontLoader.tsx**: Dynamic font loading and management
- **AnimationControlsManager.tsx**: Performance optimization for animations
- **PageVisibilityManager.tsx**: Page visibility state management
- **ChartWidget.tsx**: Chart display and visualization component
- **WalletProvider.tsx**: Wallet connection and state management
- **ModalOverlay.tsx**: Modal backdrop and overlay management
- **ModalStack.tsx**: `stackConnectWalletModal()` opens the connect-wallet modal on the foreground layer (`stackModal` in `islands/modal/states.ts`). The modal underneath stays mounted
- **CollapsibleSection.tsx**: Expandable/collapsible content sections

## Type Definitions

### Layout Styles Type
```typescript
export type LayoutStyles = {
  // Base styles
  transitionColors: string;
  transitionTransform: string;
  transitionAll: string;

  shadowGlowPurple: string;
  shadowGlowGrey: string;
  shadow: string;
  shadowL2: string;

  container0: string;
  container1: string;
  container2: string;
  container2Hover: string;
  containerIcon: string;
  container3: string;
  containerPill: string;

  // Body styles
  body: string;
  bodyTool: string;
  bodyArticle: string;

  // Container styles
  containerBackground: string;
  containerGap: string;
  containerDetailImage: string;
  containerStickyBottom: string;
  containerCard: string;
  containerCardTable: string;
  containerColData: string;
  containerColForm: string;
  containerRowForm: string;

  // Row styles
  rowForm: string;
  rowResponsiveForm: string;
  rowContainerBackground: string;

  // Col styles
  colContainerBackground: string;

  // Grid styles
  gridCardSm: string;
  gridCardMd: string;
  gridCardLg: string;
  gridCardMdSplitSm: string;
  gridCardMdSplitMd: string;
  gridCardMdSplitLg: string;

  // Cell styles
  cellLeftL2Card: string;
  cellRightL2Card: string;
  cellCenterL2Card: string;
  cellLeftL2Detail: string;
  cellRightL2Detail: string;
  cellCenterL2Detail: string;
  cellStickyLeft: string;
  cellStickyLeft2: string;

  // Image styles
  imagePreviewTool: string;
  imageUploadTool: string;

  // Loader styles
  loaderSpinXsGrey: string;
  loaderSpinSmGrey: string;
  loaderSpinGrey: string;
  loaderSpinLgGrey: string;
  loaderSpinXsPurple: string;
  loaderSpinSmPurple: string;
  loaderSpinPurple: string;
  loaderSpinLgPurple: string;
  loaderSkeleton: string;
};
```

Note: `containerPillCount` is exported as a style constant but, as of this writing, is not yet included in the `LayoutStyles` type above. The `gridCard()`/`gridCardWallet()` helper functions and `alignmentClasses`/`AlignmentType` are exported separately from `styles.ts` and are also not part of this type.

### Modal Props
```typescript
interface ModalBaseProps {
  onClose?: () => void;
  title: string;
  children: ComponentChildren;
  className?: string;
  contentClassName?: string;
  hideHeader?: boolean;
}

interface ModalSearchBaseProps {
  children: ComponentChildren;
  onClose: () => void;
}
```

### Scroll Container Props
```typescript
interface ScrollContainerProps {
  children: ComponentChildren;
  class?: string;
  onScroll?: (e: Event) => void;
}
```

### Meta Tags Props
```typescript
interface MetaTagsProps {
  title?: string;
  description?: string;
  image?: string;
  skipImage?: boolean;
  skipTitle?: boolean;
  skipDescription?: boolean;
  skipOgMeta?: boolean;
  canonicalUrl?: string;
  ogUrl?: string;
}
```

### Empty State Props
```typescript
interface EmptyStateProps {
  label: string;
  icon?: IconVariants["name"] | IconVariants["name"][];
  className?: string;
}
```

### Pill Content Count Props
```typescript
interface PillContentCountProps {
  value: ComponentChildren;
  /** Own pill, sitting to the left of `value`. */
  label?: ComponentChildren;
  class?: string;
}
```

### Stat Display Props
```typescript
interface StatItemProps {
  label: string | ComponentChildren;
  value: string | ComponentChildren;
  align?: "left" | "center" | "right";
  class?: string;
  valueClass?: string;
  href?: string;
  target?: "_self" | "_blank";
}

interface StatTitleProps {
  label: string | ComponentChildren;
  value: string | ComponentChildren;
  align?: "left" | "center" | "right";
  href?: string;
  target?: "_self" | "_blank";
}

interface StatPriceProps {
  priceBTC: string | number | ComponentChildren;
  priceUSD?: string | number | ComponentChildren | null;
  activityLevel?: "HOT" | "WARM" | "COOL" | "DORMANT" | "COLD" | null;
  align?: "left" | "center" | "right";
  class?: string;
}
```

## Usage Examples

### Creating a Page Layout
```tsx
import { body, containerBackground } from "$layout";

export default function StampPage() {
  return (
    <div class={body}>
      <div class={containerBackground}>
        {/* Page content */}
      </div>
    </div>
  );
}
```

### Building a Card Component
```tsx
import { cellLeftL2Card, cellRightL2Card, containerCard } from "$layout";

export function StampCard({ stamp }) {
  return (
    <div class={`${containerCard} group cursor-pointer`}>
      <div class="flex">
        <div class={cellLeftL2Card}>
          <img src={stamp.image} alt={stamp.title} />
        </div>
        <div class={cellRightL2Card}>
          <p>{stamp.title}</p>
        </div>
      </div>
    </div>
  );
}
```

### Nested Layer 2 Components
```tsx
import { container1, container2, container2Hover } from "$layout";

export function DetailContainer() {
  return (
    <div class={container1}>
      {/* Layer 1 container */}
      <div class={`${container2} ${container2Hover} group cursor-pointer`}>
        {/* Layer 2 nested element with hover effects */}
      </div>
    </div>
  );
}
```

### Modal Implementation
```tsx
import { ModalBase } from "$layout";

export function WalletModal({ onClose }) {
  return (
    <ModalBase
      title="Connect Wallet"
      onClose={onClose}
    >
      <div class="flex flex-col gap-6 p-6">
        {/* Wallet options */}
      </div>
    </ModalBase>
  );
}
```

### Search Modal Usage
```tsx
import { ModalSearchBase } from "$layout";

export function SearchModal({ onClose }) {
  return (
    <ModalSearchBase onClose={onClose}>
      <SearchComponent />
    </ModalSearchBase>
  );
}
```

### Responsive Container Usage
```tsx
import { bodyTool, bodyArticle } from "$layout";

// Tool pages
export function MintingTool() {
  return (
    <div class={bodyTool}>
      {/* Responsive tool layout (max-width: 420px on mobile) */}
    </div>
  );
}

// Article/content pages
export function AboutPage() {
  return (
    <div class={bodyArticle}>
      {/* Responsive article layout (max-width: 922px on tablet) */}
    </div>
  );
}
```

### Scroll Container Usage
```tsx
import { ScrollContainer } from "$layout";

export function DataTable() {
  return (
    <ScrollContainer class="h-96">
      <table>
        {/* Table content with managed scrollbar padding */}
      </table>
    </ScrollContainer>
  );
}
```

### Meta Tags Usage
```tsx
import { MetaTags } from "$layout";

export default function CustomPage() {
  return (
    <>
      <MetaTags
        title="Custom Page Title"
        description="Custom page description"
        skipImage={true}
      />
      {/* Page content */}
    </>
  );
}
```

### Empty State Usage
```tsx
import { EmptyState } from "$layout";

export function NoResults() {
  return <EmptyState label="No stamps found" icon="image" />;
}
```

### Pill Content Count Usage
```tsx
import { PillContentCount } from "$layout";

export function TabWithCount({ count }: { count: number }) {
  return (
    <div class="relative">
      <PillContentCount value={count} />
      {/* Tab content */}
    </div>
  );
}
```

### Stat Display Usage
```tsx
import { StatItem, StatPrice, StatTitle } from "$layout";

export function TokenStats({ token }) {
  return (
    <>
      <StatTitle label="TOKEN" value={token.tick} align="left" />
      <StatItem label="HOLDERS" value={token.holders} align="center" />
      <StatPrice
        priceBTC={token.priceBTC}
        priceUSD={token.priceUSD}
        activityLevel={token.activityLevel}
        align="right"
      />
    </>
  );
}
```

## Style System Integration

### Tailwind Color System

Palettes live in `tailwind.config.ts`. `:root` in that file also declares the same hexes as `--color-*` custom properties, for custom CSS, gradients, focus rings, and buttons.

#### Primary is a CSS variable

`color.primary` utilities and `color-hover` do not bake a hex. They read the custom properties:

```typescript
primary: {
  400: "var(--color-primary-400)",
  // 50–950, same pattern
},
hover: {
  DEFAULT: "var(--color-primary-400)",
},
```

`:root` sets those properties to fuchsia (`--color-primary-400` is `#E879F9`). `text-color-primary-400`, `color-primary-gradient`, focus outlines, and `color-hover` all follow whatever `--color-primary-*` resolves to.

#### ECX (eStamps) amber

`CHAIN=ecx` is a separate deploy. [routes/_app.tsx](mdc:routes/_app.tsx) sets `data-chain="ecx"` and loads [static/estamps.css](mdc:static/estamps.css). Bitcoin does not load that file. Every rule in it is scoped to `html[data-chain="ecx"]`, which overrides the fuchsia variables with the amber scale:

| Stop | Bitcoin (`:root`) | ECX (`estamps.css`) |
|------|-------------------|---------------------|
| 50 | `#FDF4FF` | `#FFFBEB` |
| 300 | `#F0ABFC` | `#FCD34D` |
| 400 | `#E879F9` | `#FBBF24` |
| 500 | `#D946EF` | `#F59E0B` |
| 700 | `#A21CAF` | `#B45309` |
| 950 | `#4A044E` | `#451A03` |

`--estamps-amber` is `var(--color-primary-400)` and `--estamps-amber-strong` is `var(--color-primary-500)`. Buttons and the hero "e" use those names. Do not add a second Tailwind build or a `color-tertiary-*` class to recolor ECX. Add a `color-primary-*` utility, or set a property to `var(--color-primary-N)`.

Canvas code cannot see Tailwind classes. [BackgroundTopology.tsx](mdc:islands/layout/BackgroundTopology.tsx) and [HoldersPieChart.tsx](mdc:islands/table/HoldersPieChart.tsx) read the computed `--color-primary-*` values and fall back to the fuchsia hexes when a value is missing or not `#rrggbb`.

These stay fuchsia on both chains: `.text-stroke-glow-*` (`#80C` / `#A0F` in `tailwind.config.ts`) and the press-kit swatches. `/presskit` is unbranded on ECX.

#### Other palettes stay hex

Neutral, secondary, red, green, and orange are hex strings in the theme. Tailwind turns a hex into `rgb(R G B / var(--tw-*-opacity))`, so `/40` and `/90` work. A raw `var()` cannot be split that way: the opacity modifier is ignored and the color paints solid. Those palettes use opacity throughout containers, cards, notifications, and fades (`from-color-neutral-800/40`, `from-color-red-950/90`, `from-color-secondary-400/30`). Leave them as hex unless a chain override is required. The form that keeps opacity and still allows an override is `rgb(var(--color-neutral-800-rgb) / <alpha-value>)`, with a matching `R G B` custom property.

Secondary (orange) is unchanged on ECX, so it sits next to the amber primary.

#### When to Use Each Format

**Use Tailwind classes** (`color-primary-400`) in `class` / `className`. `text-color-primary-400` follows the ECX override because the utility's value is `var(--color-primary-400)`.

**Use `var(--color-primary-400)`** in custom CSS, inline styles, gradients, and the button `--color-button` token ([button/styles.ts](mdc:components/button/styles.ts)).

```typescript
<div class="text-color-primary-300 bg-color-neutral-700 border-color-border">

color: {
  primary: `[--color-button:var(--color-primary-400)]`,
  neutral: `[--color-button:var(--color-neutral-400)]`,
}
```

#### Color Families

```typescript
// Neutral (hex in the theme; opacity modifiers are safe)
color-neutral-0     // #FFFFFF
color-neutral-400   // #A3A3A3
color-neutral-800   // #262626
color-neutral-950   // #0A0A0A
color-neutral-1000  // #000000

// Primary (var(--color-primary-N); fuchsia on Bitcoin, amber on ECX)
color-primary-400   // Bitcoin #E879F9, ECX #FBBF24
color-primary-500   // Bitcoin #D946EF, ECX #F59E0B

// Secondary (orange, hex, same on both chains)
color-secondary-400 // #FB923C
color-secondary-500 // #F97316

color-red-50 … color-red-950
color-green-50 … color-green-950
color-orange-50 … color-orange-950

color-background    // #0A0A0A (neutral-950)
color-border        // #262626 (neutral-800)
color-hover         // var(--color-primary-400)
```

**Notes:**
- Grey steps are estimated. The numbered hues step lightness down by about 8%.
- `components/layout/styles.ts` builds containers, cells, and pills on `color-neutral` and `color-primary` (`container1`, `container2`, `cellLeftL2Card`). Neutral steps there use `/opacity` and must stay hex in the theme.

### System Integration

The layout system integrates with the global style system through:

- **Consistent breakpoints**: `mobile-sm` through `desktop-xl`. `mobileXs` (360px) is a JavaScript name only. See [documentation/breakpoints.md](../../documentation/breakpoints.md).
- **Container layer variants**: container0 (overlay), container1 (base), container2 / container2Hover (L2)
- **Shadow system**: standard, L2, and glow effects
- **Transition utilities**: colors, transform, and all with consistent durations
- **Responsive design**: mobile-first approach with progressive enhancement

## Technical Implementation

### How Glassmorphism Works
1. **Background gradient**: Creates depth with multi-stop gradients
2. **Backdrop filter**: Applies blur to elements behind
3. **Border**: Semi-transparent borders enhance glass effect
4. **Shadows**: Inner and outer shadows add dimensionality

### Style Constant Pattern
```typescript
// Pattern used in styles.ts
export const container1 =
  `bg-gradient-to-b from-color-neutral-800/40 via-color-neutral-900/60 to-neutral-950/80 border border-color-neutral-800 rounded-3xl backdrop-blur-sm`;
```

### Import and Usage Flow
```
Application Component
        ↓
Import from $layout alias
        ↓
Apply style constant to className
        ↓
Tailwind processes at build time
        ↓
Rendered with compiled CSS
```

### Responsive Breakpoints
Screens are set on `theme.screens` in `tailwind.config.ts` (an override, so Tailwind's `sm`/`md`/`lg`/`xl`/`2xl` are not available). Named screens run from `mobile-sm` (420) to `desktop-xl` (1440). `min-[480px]:` and `min-[640px]:` stay arbitrary. `mobileXs` (360px) lives in JavaScript only. Full scale: [documentation/breakpoints.md](../../documentation/breakpoints.md).

## Performance Considerations

- **Animation controls**: Automatic management of animation states
- **Page visibility**: Optimization when page is not visible
- **Font loading**: Efficient font management and loading
- **Scroll optimization**: Dynamic scrollbar padding calculation
- **Modal stacking**: Efficient modal overlay management

## Accessibility Features

- **Keyboard navigation**: Escape key support for modals
- **ARIA labels**: Proper labeling for interactive elements
- **Focus management**: Modal focus trapping and restoration
- **Screen reader support**: Semantic HTML structure and meta tags
- **Tooltip delays**: Accessible tooltip timing for close buttons

## Best Practices

### Layer Selection
- **Layer 0 (Background)**: Automatically rendered, no manual implementation needed
- **Overlay Layer**: Use for modals and drawers that sit above page content
- **Layer 1**: Primary containers for page bodies, main cards, and standalone components
- **Layer 2**: Nested elements within Layer 1 containers (detail tables, nested cards)

### Style Composition
- **Import from central location**: Always use `$layout` alias for imports
- **Combine with Tailwind**: Layout styles work seamlessly with Tailwind utility classes
- **Use group hover**: Leverage `group` and `group-hover:` for interactive cards
- **Consistent spacing**: Use predefined gap utilities (`containerGap`)

### Responsive Design
- **Mobile-first approach**: Base styles target mobile, enhance for larger screens
- **Breakpoint usage**: Use `mobile-lg:`, `tablet-sm:`, `desktop-sm:`, `desktop-xl:` prefixes. See [documentation/breakpoints.md](../../documentation/breakpoints.md)
- **Container width**: Use `bodyTool` for narrow layouts, `bodyArticle` for content
- **Sticky elements**: Combine `containerStickyBottom` with backdrop blur

### Performance
- **Minimize blur usage**: backdrop-blur is GPU intensive, use sparingly
- **Leverage transitions**: Use predefined transition constants for consistency
- **Animation controls**: Let `AnimationControlsManager` handle performance optimization
- **Visibility detection**: `PageVisibilityManager` pauses animations when tab is inactive

### Accessibility
- **Semantic HTML**: Use appropriate HTML elements within layout components
- **Focus management**: Ensure keyboard navigation works in modals and drawers
- **ARIA attributes**: Add proper labels and roles to interactive elements
- **Color contrast**: Glassmorphism layers maintain sufficient contrast ratios

## Common Patterns

### Sticky Headers with Blur
```tsx
<div class="sticky top-0 z-20 bg-black/50 backdrop-blur-lg">
  {/* Header content */}
</div>
```

### Scrollable Containers
```tsx
import { ScrollContainer } from "$layout";

<ScrollContainer class="h-96">
  {/* Table or long content */}
</ScrollContainer>
```

### Hover Effects on Cards
```tsx
import { cellLeftL2Card, containerCard } from "$layout";

<div class={`${containerCard} group`}>
  <div class={cellLeftL2Card}>
    {/* Content with auto hover styles */}
  </div>
</div>
```

### Modal with Custom Width
```tsx
<ModalBase
  title="Custom Modal"
  onClose={onClose}
  className="max-w-4xl" // Override default width
>
  {/* Wide content */}
</ModalBase>
```

## Troubleshooting

### Issue: Glassmorphism not visible
**Solution**: Ensure there's contrasting content behind the element. Glassmorphism requires background content to show the blur effect.

### Issue: Shadows not appearing
**Solution**: Check z-index stacking. Elements above may be covering shadows. Ensure proper layering order.

### Issue: Rounded corners cut off content
**Solution**: Apply `overflow-hidden` to parent container or adjust padding to accommodate border radius.

### Issue: Hover effects not working
**Solution**: Verify that parent element has `group` class when using `group-hover:` utilities.

## Background Animation

[BackgroundTopology.tsx](mdc:islands/layout/BackgroundTopology.tsx) draws the flow field on a canvas. Particles copy a color once, at creation, so the palette has to be resolved before the first frame.

The palette is the primary scale (200 once, 300 three times, 400 three times, 500 three times, then 600–900 once) plus black. The island reads those stops from `--color-primary-*`. On Bitcoin that is fuchsia. On ECX, `estamps.css` has already set them to amber. If a stop is missing or not `#rrggbb`, the island uses the fuchsia list in `DEFAULTS`. Tuning constants (count, speed, line alpha) live in that file.

## Related Components

- **Button System**: Uses layout shadows and glassmorphism styles ([button/doc.md](mdc:components/button/doc.md))
- **Icon System**: Integrated in modals and interactive elements ([icon/doc.md](mdc:components/icon/doc.md))
- **Notification System**: Uses similar glassmorphism principles ([notification/doc.md](mdc:components/notification/doc.md))
- **Text Styles**: Typography system integrated with layout ([text/styles.ts](mdc:components/text/styles.ts))
- **Global Styles**: Animation keyframes and base styles ([styles.css](mdc:static/styles.css))

---

**Last Updated:** December 14, 2026
**Author:** baba

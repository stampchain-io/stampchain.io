# Legacy purple and grey color migration

Replace `color.purple` and `color.grey` with the numeric scales.

Purple maps to **primary**. Grey maps to **neutral**.

| Legacy class | Hex | Replacement |
| --- | --- | --- |
| `color-purple-dark` | `#A21CAF` | `color-primary-700` |
| `color-purple-semidark` | `#C026D3` | `color-primary-600` |
| `color-purple` | `#D946EF` | `color-primary-500` |
| `color-purple-semilight` | `#E879F9` | `color-primary-400` |
| `color-purple-light` | `#F0ABFC` | `color-primary-300` |
| `color-grey-dark` | `#404040` | `color-neutral-700` |
| `color-grey-semidark` | `#525252` | `color-neutral-600` |
| `color-grey` | `#737373` | `color-neutral-500` |
| `color-grey-semilight` | `#A3A3A3` | `color-neutral-400` |
| `color-grey-light` | `#D4D4D4` | `color-neutral-300` |

Checked items no longer reference `color-purple*`, `color-grey*`, or the matching CSS variables. Tailwind's default `purple-*` scale is a separate palette and is called out where it remains.

`shadowGlowPurple` and `shadowGlowGrey` in `components/layout/styles.ts` already use `primary-500` and `neutral-500`.

Rechecked again. Previously checked source files are still clean. The three chain baseline fixtures were regenerated and no longer contain `color-purple*` or `color-grey*`. Remaining source usage is `tailwind.config.ts` plus the tool, skeleton, and MARA files below.

## Both palettes

- [x] `components/text/styles.ts` — `labelSmPrimary` uses `text-color-primary-400`. `valueXl`, `value2xl`, and `value3xl` use `text-color-neutral-200`
- [x] `islands/sorting/SortingStyles.tsx`
- [x] `islands/content/WalletDashboardContent.tsx`
- [x] `islands/content/WalletDashboardDetails.tsx`
- [x] `islands/section/gallery/Carousel.tsx`
- [x] `islands/button/SettingsButton.tsx`
- [x] `routes/test/design-system.tsx`
- [ ] `tailwind.config.ts` — `color.purple` / `color.grey` theme keys and `--color-purple-*` / `--color-grey-*` variables

## Purple only

- [x] `islands/section/feed/SalesActivityFeed.tsx`
- [x] `client/utils/carousel-slider.ts`
- [x] `tests/unit/notificationUtils.test.ts`

## Grey only

- [x] `components/icon/styles.ts` — unused `handleIcon` slider thumbs deleted
- [x] `components/button/ReadAllButton.tsx`
- [x] `components/indicators/TransactionStatus.tsx` — no `color-grey*` or `color-purple*`; still uses Tailwind default `purple-*`
- [x] `components/indicators/ProgressIndicator.tsx` — no `color-grey*` or `color-purple*`; still uses Tailwind default `purple-*`
- [x] `components/section/gallery/CollectionsBanner.tsx`
- [x] `islands/button/PaginationButtonsSSRSafe.tsx`
- [x] `islands/content/blockContent/BlockTransactions.tsx`
- [x] `islands/form/SearchErrorDisplay.tsx`
- [x] `islands/modal/SearchSRC20Modal.tsx`
- [x] `islands/section/cta/ContactCta.tsx`
- [x] `islands/section/gallery/PartnersBanner.tsx`
- [x] `islands/section/gallery/TeamBanner.tsx`
- [x] `islands/sorting/SortingComponent.tsx`
- [x] `routes/howto/buy/index.tsx`
- [x] `routes/media/index.tsx`
- [x] `routes/presskit/index.tsx`
- [x] `static/styles.css`

## Docs and types

- [x] `lib/types/ui.d.ts` — deprecated `stamp.purple` / `stamp.grey` aliases removed
- [x] `components/layout/doc.md` — examples use `color-primary*` / `color-neutral*`
- [x] `components/text/doc.md` — `labelSmPrimary` is `text-color-primary-400`; `valueXl`, `value2xl`, and `value3xl` are `text-color-neutral-200`
- [x] `components/icon/doc.md` — example uses `fill-color-neutral-500` / `fill-color-neutral-300`

## Also still using the tokens

These files are in this tree and still reference `color-grey*`.

- [ ] `islands/dev/TradeTool.tsx` — `color-grey-semilight`, `color-grey-light`
- [ ] `islands/tool/stamp/TradeTool.tsx` — `color-grey-semilight`, `color-grey-semidark`, `color-grey-light`
- [ ] `islands/tool/stamp/StampingTool.tsx` — `color-grey`, `color-grey-dark`, `color-grey-semidark`, `color-grey-light`
- [ ] `islands/tool/stamp/SendTool.tsx` — `color-grey`, `color-grey-dark`, `color-grey-semidark`, `color-grey-light`
- [ ] `islands/tool/src20/MintTool.tsx` — `color-grey`
- [ ] `islands/tool/src20/TransferTool.tsx` — `color-grey`
- [ ] `islands/tool/src101/RegisterTool.tsx` — `color-grey`, `color-grey-light`
- [ ] `islands/tool/fairmint/FairmintTool.tsx` — `color-grey`, `color-grey-light`
- [ ] `components/indicators/SkeletonLoader.tsx` — `color-grey`
- [ ] `components/indicators/MaraModeIndicator.tsx` — `color-grey-dark`, `color-grey-light`, `color-grey-semidark`
- [ ] `components/mara/MaraStatusLink.tsx` — `color-grey`, `color-grey-light`
- [ ] `components/modals/MaraModeWarningModal.tsx` — `color-grey-dark`, `color-grey-light`
- [ ] `components/modals/MaraServiceUnavailableModal.tsx` — `color-grey-dark`, `color-grey-light`

## Test fixtures

Regenerated from the current Bitcoin render. `CHAIN` was unset and `TZ=UTC`.

- [x] `tests/fixtures/chain/bitcoinAmountsBaseline.json`
- [x] `tests/fixtures/chain/bitcoinBaseline.json`
- [x] `tests/fixtures/chain/bitcoinEstampsBaseline.json`

# Search System Overview

## Architecture

Both Stamp and SRC-20 search share a **query-based autosuggest** pattern:
the user types in a modal, input is debounced (300ms), classified, sent to a
dedicated API endpoint, and results render in a dropdown list.

```
┌──────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│                                                                  │
│  SearchStampModal / SearchSRC20Modal                             │
│       │                                                          │
│       ├─ SearchInputField  (shared island, data-search-input)    │
│       ├─ SearchErrorDisplay (shared island)                      │
│       ├─ scheduleFocus()   (shared, DOM-based autofocus)         │
│       ├─ useDebouncedSearch(term, callback, 300ms)               │
│       └─ searchState signal (term / error / results)             │
│                                                                  │
│  On each debounced keystroke:                                    │
│       │                                                          │
│       ▼                                                          │
│  fetch(`/api/v2/{stamps|src20}/search?q=...`)                    │
└──────────────────────┬───────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                       SHARED LAYER                               │
│                                                                  │
│  searchInputClassifier.ts                                        │
│  classifySearchInput(raw) → { type, sanitized, original }        │
│                                                                  │
│  Types: ticker | address | tx_hash | cpid | stamp_number | unknown│
└──────────────────────┬───────────────────────────────────────────┘
                       │
            ┌──────────┴──────────┐
            ▼                     ▼
┌─────────────────────┐ ┌─────────────────────────┐
│  STAMP SEARCH API   │ │   SRC-20 SEARCH API     │
│  /api/v2/stamps/    │ │   /api/v2/src20/        │
│  search.ts          │ │   search.ts             │
│                     │ │                         │
│  Uses classifier    │ │  Passes raw query to    │
│  then builds typed  │ │  SRC20Service           │
│  queryOptions for   │ │  .QueryService          │
│  StampService       │ │  .searchSrc20Data()     │
│  .getStamps()       │ │  which calls classifier │
│                     │ │  internally             │
└────────┬────────────┘ └──────────┬──────────────┘
         │                         │
         ▼                         ▼
┌─────────────────────┐ ┌─────────────────────────┐
│  StampRepository    │ │  SRC20Repository        │
│  .getStamps()       │ │  .searchValidSrc20Tx    │
│                     │ │   FromDb()              │
│  Options:           │ │                         │
│  - identifier       │ │  WHERE clause built     │
│  - cpidPrefix       │ │  per search type        │
│  - addressPrefix    │ │                         │
│  - txHashPrefix     │ │                         │
│  - search (generic) │ │                         │
│  - excludeSrc20     │ │                         │
└─────────────────────┘ └─────────────────────────┘
```

---

## Input Classifier: Priority Chain

`classifySearchInput()` evaluates the input top-to-bottom. **First match
wins.** All decisions are made from the raw string alone -- no network calls.

```
User input (trimmed)
        │
        ▼
   ┌─────────────┐    YES    ┌──────────┐
   │ /^[Aa]\d*$/ ├──────────►│  "cpid"  │  e.g. A, a1, A12345
   └──────┬──────┘           └──────────┘
          │ NO
          ▼
   ┌──────────────┐   YES    ┌────────────────┐
   │ /^-?\d+$/    ├─────────►│ "stamp_number" │  e.g. 1, 42, -7, 100000
   └──────┬───────┘          └────────────────┘
          │ NO
          ▼
   ┌──────────────────────────┐  YES  ┌───────────┐
   │ /^bc1[qp]/i              ├──────►│ "address" │  e.g. bc1q..., bc1p...
   │  OR                      │       └───────────┘
   │ /^[13]/ + len≥2 +       │
   │   has Base58 letter      │
   └──────┬───────────────────┘
          │ NO
          ▼
   ┌──────────────┐   YES    ┌───────────┐
   │ isTxHash()   ├─────────►│ "tx_hash" │  exactly 64 hex chars
   │ (len=64 hex) │          └───────────┘
   └──────┬───────┘
          │ NO
          ▼
   ┌───────────────────┐ YES ┌───────────┐
   │ /^[a-fA-F0-9]{8,} ├────►│ "tx_hash" │  8-63 hex chars (partial)
   │  $/ && len < 64   │    └───────────┘
   └──────┬────────────┘
          │ NO
          ▼
   ┌──────────────────────┐ YES ┌───────────┐
   │ isValidBitcoinAddress ├────►│ "address" │  full address validation
   │ (P2PKH/P2SH/P2WPKH/ │    └───────────┘
   │  P2TR)               │
   └──────┬───────────────┘
          │ NO
          ▼
   ┌──────────────┐   YES    ┌──────────┐
   │ sanitized    ├─────────►│ "ticker" │  1-5 word chars (e.g. KEVIN)
   │ 1-5 chars    │          └──────────┘
   └──────┬───────┘
          │ NO
          ▼
     ┌───────────┐
     │ "unknown" │
     └───────────┘
```

### Key Design Decisions

| Ambiguity | Resolution |
|---|---|
| `123` -- stamp# or address? | Pure digits → `stamp_number` (address needs letters) |
| `1A2b` -- address or hex? | Starts with `1` + has Base58 letter → `address` |
| `3def` -- address or hex? | Starts with `3` + has letters → `address` |
| `e3b0c442` -- ticker or tx? | 8+ hex chars → `tx_hash` (too long for ticker) |
| `abc` -- ticker or hex? | < 8 chars → `ticker` (5 chars or fewer) |
| `A12345` -- cpid or hex? | Starts with `A` + digits → `cpid` (checked first) |
| `a` or `A` -- cpid or ticker? | `^[Aa]\d*$` matches → `cpid` (checked before ticker) |

---

## Stamp Search

**Endpoint:** `GET /api/v2/stamps/search?q=<query>`

**Supported inputs:** stamp #, CPID, Bitcoin address, tx hash

### Per-Type Backend Behavior

| Classified Type | Repository Option | SQL Strategy | Limit | Sort |
|---|---|---|---|---|
| `stamp_number` | `identifier: [n, n*10..n*10+9]` | `stamp IN (...)` exact match on 11 IDs | 11 | ASC |
| `cpid` | `cpidPrefix: "A..."` | `st.cpid LIKE 'A...%'` | 11 | ASC |
| `address` | `addressPrefix: "bc1q..."` | `st.creator LIKE 'bc1q...%'` | 11 | DESC |
| `tx_hash` | `txHashPrefix: "e3b0..."` | `st.tx_hash LIKE 'e3b0...%'` | 11 | default |
| `ticker` / `unknown` | `search: "term"` | `LIKE '%term%'` on cpid, creator, tx_hash | 10 | default |

**Global filter:** `excludeSrc20: true` — always adds `st.ident != 'SRC-20'`
to prevent SRC-20 token entries from appearing in stamp search results.

### Stamp Number Prefix Expansion

When user types `1`, the API searches for stamps **[1, 10, 11, 12, …, 19]** (11 results).
When user types `10`, it searches for **[10, 100, 101, 102, …, 109]**.
Pattern: exact match + next order of magnitude (n×10 through n×10+9).

### Frontend Display

- **Stamp results:** thumbnail + `#<stamp> - <cpid>` + creator address
- **Wallet link row:** appears when the input is a **complete, valid**
  Bitcoin address (validated by `isValidBitcoinAddress`). Shows wallet icon
  + full address. Clicking navigates to `/wallet/<address>`. Prepended to
  results even when stamps are found for that address.
- **Error state:** broken-image placeholder + context-aware message from
  `generateSearchErrorMessage()`.

---

## SRC-20 Token Search

**Endpoint:** `GET /api/v2/src20/search?q=<query>&mintable_only=<bool>`

**Supported inputs:** ticker, Bitcoin address, tx hash

### Per-Type Backend Behavior

The SRC-20 search uses `%query%` (contains) matching, not prefix matching:

| Classified Type | WHERE Clause | Params |
|---|---|---|
| `tx_hash` | `src20.tx_hash LIKE ?` | `%hash%` |
| `address` | `src20.creator LIKE ? OR src20.destination LIKE ?` | `%addr%`, `%addr%` |
| `ticker` / `unknown` / default | `src20.tick LIKE ? OR src20.tx_hash LIKE ? OR src20.creator LIKE ? OR src20.destination LIKE ?` | `%q%` × 4 |

**Additional filters:**
- `src20.op = 'DEPLOY'` — only DEPLOY transactions
- `src20.max IS NOT NULL` — valid tokens only
- Optional `mintable_only` → `progress_percentage < 100`

**Order:** exact prefix match first (`tick LIKE 'query%'` → sort 0), then
alphabetical. **Limit:** 10.

**Note:** `cpid` and `stamp_number` types are not relevant for SRC-20 search.
If the classifier returns those types, they fall through to the default
ticker/unknown case in the SRC-20 query service.

### Frontend Display

- **Token results:** ticker name as text row. Clicking navigates to `/src20/<tick>`.
- **Wallet link row:** appears for complete valid addresses. Shows truncated
  address text: `View SRC-20 holdings for <addr>`. Navigates to `/wallet/<address>`.
- **Error state:** same shared `SearchErrorDisplay` component with SRC-20
  specific messages.

---

## Shared Components and Utilities

### Files

| File | Role |
|---|---|
| `lib/utils/data/search/searchInputClassifier.ts` | Classifies & sanitizes input (shared by both frontends and backends) |
| `lib/utils/typeGuards.ts` | `isValidBitcoinAddress()`, `isTxHash()` — strict validators |
| `lib/utils/ui/search/searchHooks.ts` | `useAutoFocus`, `scheduleFocus`, `useDebouncedSearch`, `navigateSSRSafe` |
| `islands/modal/SearchInputField.tsx` | Shared input field island with `data-search-input` attribute |
| `islands/modal/SearchErrorDisplay.tsx` | Shared error display island |
| `islands/modal/states.ts` | `searchState` signal, `openModal`, `closeModal` |

### Feature Matrix

| Feature | Stamp Search | SRC-20 Search |
|---|---|---|
| Debounced autosuggest | Yes (300ms) | Yes (300ms) |
| Autofocus on open | Yes (`scheduleFocus`) | Yes (`scheduleFocus`) |
| Prefix search (partial input) | Yes (stamp#, cpid, address, tx_hash) | No (uses `%contains%` matching) |
| Wallet link for valid address | Yes (icon + full address) | Yes (text + truncated address) |
| Excludes cross-type results | Yes (`excludeSrc20: true`) | N/A (only queries SRC-20 table) |
| Navigates to | `/stamp/<stamp#>` or `/wallet/<addr>` | `/src20/<tick>` or `/wallet/<addr>` |
| Error messages | Context-aware per type | Context-aware per type |
| Input placeholder | `STAMP #, CPID, ADDY OR TX HASH` | `TOKEN, ADDY OR TX HASH` |

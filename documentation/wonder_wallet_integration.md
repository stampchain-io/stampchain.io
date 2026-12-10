# Wonder Wallet Integration

## Summary

Wonder Wallet is a Bitcoin browser-extension wallet integrated as the eighth
connector in stampchain.io. It exposes an EIP-1193-style provider with
UniSat-like method naming, so the adapter is close to `unisat.ts` — but three of
its response shapes differ from UniSat's, and the original adapter assumed the
UniSat shapes. That broke connecting, buying from dispensers, sending stamps,
and all three SRC-20 actions.

This document records the verified provider contract, the defects that came from
mis-assuming it, and the behavioural differences that remain because they are
inherent to Wonder's design.

**Status:** adapter corrected and unit-tested; requires a manual click-through
with a real extension to sign off (see [Manual verification](#8-manual-verification)).

---

## 1. Where Wonder lives in the codebase

| File | Role |
| --- | --- |
| `client/wallet/wonder.ts` | The adapter: connect, sign, broadcast, event wiring |
| `client/wallet/walletHelper.ts` | `getWalletProvider("wonder")` → `wonderProvider`; defines the `WalletProvider` interface every adapter must satisfy |
| `client/wallet/wallet.ts` | `getGlobalWallets()` returns `GlobalWalletProviders` (injected `window.*` map, including `wonderWallet`). Named separately from the public `WalletProviders` alias, which is the `WalletProviderKey` string union |
| `lib/constants/walletProviders.ts` | The `wonder` config entry (name, logo, install URL, capabilities) |
| `lib/utils/typeGuards.ts` | Provider-name allowlist, which includes `"wonder"` |
| `lib/types/wallet.d.ts` | `WonderWalletAPI` and `Window.wonderWallet` |
| `tests/unit/wallet/wonder.test.ts` | 48 unit tests mirroring the adapter logic |

The adapter never talks to the app's UI directly. It normalises Wonder's
responses into the shared `SignPSBTResult` shape (`{ signed, psbt?, txid?, error?, cancelled? }`),
and every consumer — the buy modal, the send tool, the SRC-20 form — reads only
that shape. Getting the normalisation wrong therefore breaks every flow at once,
which is exactly what happened.

---

## 2. Provider contract

Verified against the Wonder Wallet source at
[StampBlaster5000/wonder-wallet](https://github.com/StampBlaster5000/wonder-wallet),
not inferred from behaviour. Source references are listed in
[Section 9](#9-source-references).

### Injection and discovery

The provider is installed at `document_start` as `window.wonderWallet`, as a
non-writable, non-configurable property carrying `isWonderWallet: true`. On
injection it dispatches a `wonder-wallet#initialized` event on `window`. It also
listens for `wonder-wallet#discover` and re-dispatches `initialized` in
response, so a page that loads late can force a re-announcement.

Because our island bundle can evaluate either side of injection, the adapter
registers its listeners immediately if the provider is already present, and
otherwise defers to the `initialized` event.

### Methods

Each sugar method wraps `request({ method, params })` with a `ww_`-prefixed RPC
name. Only the methods we use are documented in full; the rest are listed for
completeness.

| Method | Resolves | Used by us |
| --- | --- | --- |
| `requestAccounts()` | `{ accounts: string[], proof }` on a first-time grant; a bare `string[]` once the origin already holds a grant | Yes |
| `getAccounts()` | `string[]` | No |
| `getPublicKey()` | `string \| null` | Yes |
| `getBalances()` | `{ confirmed, unconfirmed, total }` | Yes |
| `signPsbt(psbtHex, opts)` | `{ txhex, txid, signed }` when `opts.autoFinalized`, otherwise `{ psbt, signed }` where `psbt` is **base64** | Yes |
| `signMessage(msg, addr?)` | signature string | Yes |
| `broadcastTransaction(hex)` | `{ txid }` | Yes |
| `signTransaction(hex)` | — | No |
| `getAddresses()` | — | No |
| `disconnect()` | `true`, and revokes the origin's grant | No — see [Section 7](#7-known-limitations-and-follow-ups) |

### `signPsbt` options

| Option | Effect |
| --- | --- |
| `autoFinalized` | Finalise and return `{ txhex, txid }` instead of a partially signed PSBT |
| `toSignInputs` (or `signInputs`) | Indices to sign. Accepts bare numbers or `{ index }` objects — **only the index is read** |
| `prevTxs` | `Record<txid, rawTxHex>`. Required for legacy inputs |

Two fields our adapter sends are **ignored** by Wonder, and are kept only to
satisfy the shared `signPSBT` signature: `enableRBF`, and the per-input
`address` / `sighashTypes` on `toSignInputs` entries. Wonder derives input
ownership from the PSBT itself and reads the sighash from the input record
rather than from a caller-supplied hint.

### Events

| Event | Payload | Emitted when |
| --- | --- | --- |
| `accountsChanged` | `string[]` | The active account changes |
| `disconnect` | none | The grant is revoked, from either the extension UI or `ww_disconnect` |

Note the asymmetry that caused the first defect below: `accountsChanged` always
emits a bare array, but `requestAccounts()` resolves an *object* on a first
connect.

---

## 3. Defects found and fixed

All three came from assuming UniSat's response shapes. Each broke a
user-visible flow.

### 3.1 Connecting never populated an address

**File:** `client/wallet/wonder.ts`

`requestAccounts()` resolves `{ accounts, proof }` on a first-time approval, but
the adapter read the result as a `string[]`:

```typescript
// Before — accounts[0] is undefined when the response is an object
const accounts = await wonder.requestAccounts();
await handleAccountsChanged(accounts);
addToast("Connected using Wonder Wallet.", "success");
```

`wallet.address` was left `undefined`, so the app treated the wallet as
disconnected while showing a success toast. The fix normalises both shapes and
refuses to report success with no address:

```typescript
// requestAccounts resolves { accounts, proof } for a first-time connect
// approval but a bare string[] once the origin already holds a grant, and the
// accountsChanged event always emits the bare array.
const toAccounts = (result: unknown): string[] => {
  const list = Array.isArray(result)
    ? result
    : (result as { accounts?: unknown } | null)?.accounts;
  return Array.isArray(list)
    ? list.filter((account): account is string => typeof account === "string")
    : [];
};
```

**Impact:**
- First connect and repeat connect both populate the wallet
- A zero-account response reports an error instead of a false success
- `accountsChanged` events reuse the same normaliser

### 3.2 Every txid was an object, not a string

**File:** `client/wallet/wonder.ts`

`broadcastTransaction()` resolves `{ txid }`, but the adapter returned the whole
object where the shared result type declares a string:

```typescript
// Before — txid is { txid: "..." }, not "..."
const txid = await wonder.broadcastTransaction(result.txhex);
return { signed: true, txid };
```

Because an object is truthy, nothing detected the error and it surfaced
differently in each flow:

| Flow | Symptom |
| --- | --- |
| Buy from dispenser | `signResult.txid.substring(0, 10)` threw, showing a failure toast for a transaction that **had** broadcast |
| Send stamp | `Send successful! TXID: [object Object]` |
| SRC-20 deploy / mint / transfer | An object placed in the `txid` field that feeds the explorer link |

The fix unwraps both possible shapes, and treats a missing txid as a broadcast
failure rather than silently succeeding:

```typescript
// broadcastTransaction resolves { txid } through the extension provider.
const toTxid = (result: unknown): string => {
  if (typeof result === "string") return result;
  const txid = (result as { txid?: unknown } | null)?.txid;
  return typeof txid === "string" ? txid : "";
};
```

**Impact:**
- Buy, send and all SRC-20 actions report a real txid
- A response with no txid falls back to the signed-but-not-broadcast path
  instead of claiming success

### 3.3 The broadcast retry path was dead

**File:** `client/wallet/wonder.ts`

When signing succeeds but the broadcast leg fails, `BuyStampModal` retries via
`walletContext.broadcastPSBT()`. `wonderProvider` exposed no such function, so
`walletHelper` threw `wonder does not support broadcasting PSBT` and the retry
was unreachable.

Wonder has no push-PSBT method, only raw-transaction broadcast. Since the retry
path only ever carries the finalised `txhex` from an `autoFinalized` sign, both
functions route there — and `broadcastPSBT` rejects anything still carrying the
PSBT magic bytes rather than letting the extension fail on it:

```typescript
export const broadcastPSBT = async (psbtHex: string): Promise<string> => {
  if (psbtHex.toLowerCase().startsWith("70736274ff")) {
    throw new Error(
      "Wonder Wallet cannot broadcast an unfinalized PSBT. " +
        "Re-sign the transaction to broadcast it.",
    );
  }
  return await broadcastRawTX(psbtHex);
};
```

**Impact:**
- The buy modal's retry path works, matching OKX and TapWallet
- An unfinalised PSBT fails with an actionable message

### 3.4 Smaller corrections

| Change | Reason |
| --- | --- |
| Base64 → hex conversion on the non-finalised `psbt` result | Wonder returns base64; the rest of the app passes PSBTs as hex. Mirrors `xverse.ts` |
| `publicKey` falls back to `""` | `getPublicKey()` can resolve `null`, but `Wallet.publicKey` is typed `string` |
| `addressType` derived from the address prefix | Was left `undefined`; Wonder supports all four types |
| `stampBalance` initialised to `[]` | Parity with `okx.ts` and `xverse.ts` |
| `disconnect` event wired to `walletContext.disconnect()` | Wonder emits it on revoke; without it the app kept a stale connection |
| Listener registration deferred to `wonder-wallet#initialized` when needed | The provider can be absent when the module first evaluates |
| `checkWonder` added to `wonderProvider` | Parity with 6 of the other 7 adapters (see `docs/wallet_standardization_completed.md`) |
| Injected-provider map exported as `GlobalWalletProviders` | Avoids colliding with the public `WalletProviders` = `WalletProviderKey` alias |

---

## 4. Signing rules Wonder enforces

Wonder is deliberately stricter than most extension wallets. These are
enforced inside the extension and will reject a PSBT regardless of what the
adapter does.

| Rule | Failure |
| --- | --- |
| Sighash must be in `[0x00, 0x01, 0x81, 0x83]` — `DEFAULT`, `ALL`, `ALL\|ANYONECANPAY`, `SINGLE\|ANYONECANPAY` | `sighash_not_allowed:0x…` |
| Never signs an input it doesn't own, even if listed in `toSignInputs` | `input_not_ours:<index>` |
| Legacy inputs require the full previous transaction via `opts.prevTxs` | `missing_prevtx:<txid>` |
| At least one input must be signable | `no_signable_inputs` |

The PSBT **input** may be either hex or base64 — Wonder sniffs the encoding — so
passing our hex PSBTs directly is correct.

Our flows sit inside the sighash allowlist: buy, send, SRC-20 and
`StampingTool` all use the PSBT's default, and `TradeTool` uses
`SIGHASH_SINGLE | SIGHASH_ANYONECANPAY` (`0x83`), which is allowed. `SIGHASH_NONE`
and bare `SIGHASH_SINGLE` are rejected, and we don't use either.

---

## 5. Flow coverage

| Flow | Entry point | Wallet call | Status |
| --- | --- | --- | --- |
| Buy from dispenser | `islands/modal/BuyStampModal.tsx` | `signPSBT` with `autoBroadcast` | Fixed by 3.1–3.3 |
| Broadcast retry after a failed push | `islands/modal/BuyStampModal.tsx` fallback | `broadcastPSBT` | Added in 3.3 |
| Send stamp | `islands/tool/stamp/SendTool.tsx` | `signPSBT` with `autoBroadcast` | Fixed by 3.1–3.2 |
| SRC-20 deploy / mint / transfer | `client/hooks/useSRC20Form.ts` | `signPSBT` with `autoBroadcast` | Fixed by 3.1–3.2 |
| Stamping | `islands/tool/stamp/StampingTool.tsx` | `signPSBT`, default sighash | Fixed by 3.1–3.2 |
| Marketplace listing / trade | `islands/tool/stamp/TradeTool.tsx` | `signPSBT` with `autoBroadcast: false` | Signed PSBT now returned as hex (3.4) |
| Message signing | `walletContext.signMessage` | `signMessage` | Unchanged |

---

## 6. Behavioural differences from other wallets

These are inherent to Wonder and are **not** bugs to fix on our side. They are
worth knowing before triaging a user report.

**Two approval popups per transaction.** Wonder classifies
`broadcastTransaction` as a signing-class method requiring its own consent, and
its `signPsbt` does not broadcast. So every buy, send and SRC-20 action prompts
twice: once to sign, once to broadcast. UniSat and OKX push inside signing and
prompt once. Nothing in the adapter can collapse this — it is Wonder's
no-blind-signing stance.

**No push-PSBT method.** Broadcast only accepts a finalised raw transaction,
which is why `broadcastPSBT` guards against PSBT input rather than forwarding it.

**Legacy accounts cannot sign.** See below.

---

## 7. Known limitations and follow-ups

**A Wonder account on a legacy `1…` address cannot sign.** Wonder's signer
requires the full previous transaction for legacy inputs via `opts.prevTxs`, and
our API doesn't send raw previous transactions to the client, so there is nothing
to pass. The result is `missing_prevtx:<txid>`. SegWit, nested SegWit and
Taproot accounts are unaffected.

Note that `lib/constants/walletProviders.ts` advertises `p2pkh` in Wonder's
capability list, which is true of the wallet but not currently true of our
integration. Either plumb `prevTxs` through the PSBT construction path, or drop
`p2pkh` from the advertised capabilities. This is undecided.

**`ww_disconnect` is not called on disconnect.** `walletContext.disconnect()`
only clears local state, so Wonder keeps the origin's grant and a reconnect
skips the approval prompt. This matches how the other adapters behave, so it is
consistent rather than wrong — but Wonder is the only provider that exposes a
revoke method, so calling it is an option if we want disconnect to mean
"revoke".

---

## 8. Manual verification

The fixes are verified against the provider's real response shapes and by unit
tests, but only a live signature proves the round trip. Run through this with a
real extension:

- [ ] Connect for the first time from a clean profile — the wallet address
  appears in the header and the balance loads
- [ ] Reload and reconnect — still connects (this is the bare-array response path)
- [ ] Buy a stamp from a dispenser — expect two prompts, then a txid toast, not
  an error toast
- [ ] Send a stamp — the success message shows a real txid, not `[object Object]`
- [ ] SRC-20 deploy, mint and transfer — each reports a txid and the explorer
  link resolves
- [ ] Switch accounts in the extension — the app follows the change
- [ ] Revoke the site in the extension — the app disconnects

Confirm each txid on a block explorer; a signed-but-unbroadcast transaction can
look like success in the UI.

### Automated tests

```bash
# Wonder only (48 tests)
cd tests && DENO_ENV=test SKIP_REDIS_CONNECTION=true \
  deno test --allow-all unit/wallet/wonder.test.ts

# All wallet adapters (120 tests)
cd tests && DENO_ENV=test SKIP_REDIS_CONNECTION=true \
  deno test --allow-all unit/wallet/ --parallel

# Full unit suite
deno task test:unit
```

Following the approach in `tests/unit/wallet/xverse.test.ts`, the tests mirror
the adapter's logic locally rather than importing it, so they run server-side
without `window`, Preact signals or `walletContext`. The mirrored helpers
(`toAccounts`, `toTxid`, `toPsbtHex`, `addressTypeFor`) are line-for-line copies
of the adapter's — **if you change one, change both.** Coverage includes both
response shapes for `requestAccounts` and `broadcastTransaction`, the base64 PSBT
conversion, the broadcast-failure fallbacks, and the `broadcastPSBT` guard.

---

## 9. Source references

Verified against the Wonder Wallet repository,
[StampBlaster5000/wonder-wallet](https://github.com/StampBlaster5000/wonder-wallet):

| File | What it establishes |
| --- | --- |
| `extension/src/provider/inpage.js` | The `window.wonderWallet` surface, `ww_`-prefixed methods, and the `wonder-wallet#initialized` / `#discover` events |
| `extension/src/provider/background-provider.js` | Grant vs. already-granted response paths (the `{ accounts, proof }` / `string[]` split), `{ txid }` broadcast result, and `accountsChanged` / `disconnect` emission |
| `extension/src/provider/approval.js` | Which `signPsbt` options reach the signer |
| `wallet-src/index.js` (`signProviderPsbt`) | Sighash allowlist, input-ownership and `prevTxs` rules, hex-or-base64 input sniffing, and the `{ txhex, txid }` vs `{ psbt }` result shapes |
| `public/developers.html` | Wonder's own public integration docs |

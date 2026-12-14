/* ===== ECX STAMP VIEW ===== */
/**
 * ECX-native / inherited-history view state, and the empty state for an
 * ECX-native stamp list. The switch itself is a SelectorButtons control in
 * the explorer and home headers. Only ECX routes render these; Bitcoin
 * pages carry no extra markup.
 */
import { Button } from "$button";
import {
  ECX_FORK_BLOCK,
  type EcxStampView,
  ecxViewHref,
} from "$lib/utils/chain/ecxView.ts";

/** What the list holds: stamps, or SRC-20 token transactions. */
export type EcxListSubject = "stamps" | "tokens";

export interface EcxViewState {
  view: EcxStampView;
  subject: EcxListSubject;
  nativeHref: string;
  inheritedHref: string;
  /** Filters other than the view are applied, so "none yet" may not hold. */
  filtered: boolean;
}

/** Query parameters that only move around a list, not filter it. */
const NON_FILTER_PARAMS = new Set([
  "history",
  "page",
  "limit",
  "section",
  "view",
  "sortBy",
  "_fresh",
]);

/** View state for a request to an ECX stamp list. */
export function ecxViewState(
  url: URL,
  view: EcxStampView,
  subject: EcxListSubject = "stamps",
): EcxViewState {
  const filtered = [...url.searchParams.keys()].some((k) =>
    !NON_FILTER_PARAMS.has(k)
  );
  return {
    view,
    subject,
    nativeHref: ecxViewHref(url, "native"),
    inheritedHref: ecxViewHref(url, "inherited"),
    filtered,
  };
}

const forkBlock = ECX_FORK_BLOCK.toLocaleString("en-US");

const STAMP_NOUN = { lower: "stamps", upper: "STAMPS" };

export function EcxNativeEmpty({ state }: { state: EcxViewState }) {
  if (state.subject === "tokens") {
    return (
      <section class="estamps-empty" aria-live="polite">
        <h3 class="estamps-empty__title">
          {state.filtered
            ? "NO ECX TOKEN TRANSACTIONS MATCH"
            : "NO ECX TOKEN TRANSACTIONS YET"}
        </h3>
        <p class="estamps-empty__text">
          {state.filtered
            ? `No deploy, mint, or transfer rows for tokens deployed on ECX from block ${forkBlock} match these filters.`
            : `Deploy, mint, and transfer rows for tokens deployed on ECX start at block ${forkBlock}. None have been indexed yet.`}
        </p>
      </section>
    );
  }
  const noun = STAMP_NOUN;
  return (
    <section class="estamps-empty" aria-live="polite">
      <h3 class="estamps-empty__title">
        {state.filtered
          ? `NO ECX-NATIVE ${noun.upper} MATCH`
          : `NO ECX-NATIVE ${noun.upper} YET`}
      </h3>
      <p class="estamps-empty__text">
        {state.filtered
          ? `No ${noun.lower} from block ${forkBlock} onwards match these filters.`
          : `ECX-native ${noun.lower} start at block ${forkBlock}, the first ECX block. None have been indexed yet.`}
      </p>
      <p class="estamps-empty__text">
        Stamps inherited from Bitcoin history are still here.
      </p>
      <Button
        href={state.inheritedHref}
        variant="outline"
        color="primary"
        size="sm"
      >
        VIEW INHERITED HISTORY
      </Button>
    </section>
  );
}

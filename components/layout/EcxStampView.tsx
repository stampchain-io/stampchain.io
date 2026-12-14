/* ===== ECX STAMP VIEW ===== */
/**
 * ECX-native / inherited-history view state. The switch itself is a
 * SelectorButtons control in the explorer and home headers. Only ECX
 * routes render it; Bitcoin pages carry no extra markup.
 */
import {
  type EcxStampView,
  ecxViewHref,
} from "$lib/utils/chain/ecxView.ts";

export interface EcxViewState {
  view: EcxStampView;
  nativeHref: string;
  inheritedHref: string;
}

/** View state for a request to an ECX stamp list. */
export function ecxViewState(url: URL, view: EcxStampView): EcxViewState {
  return {
    view,
    nativeHref: ecxViewHref(url, "native"),
    inheritedHref: ecxViewHref(url, "inherited"),
  };
}

/* ===== PILL CONTENT COUNT COMPONENT ===== */
import { containerPillCount } from "$components/layout/styles.ts";
import type { ComponentChildren } from "preact";

/* ===== COMPONENT =====
 * Floating count badge shown above a tab/selector row - reflects only the
 * currently active tab/section's own count. Callers compute
 * the count/label/fallback locally and pass the finished node as `value`;
 * this component only owns the pill's visual style and default position. */
export function PillContentCount({
  value,
  label,
  class: customClass,
}: {
  value: ComponentChildren;
  /** Own pill, sitting to the left of `value`. Omitted: the count pill is unchanged. */
  label?: ComponentChildren;
  class?: string;
}) {
  if (label == null) {
    return (
      <div
        class={`absolute -top-1 right-0 ${containerPillCount} ${
          customClass ?? ""
        }`}
      >
        {value}
      </div>
    );
  }
  return (
    <div
      class={`absolute -top-1 right-0 flex items-center gap-2 ${
        customClass ?? ""
      }`}
    >
      <div class={containerPillCount}>{label}</div>
      <div class={containerPillCount}>{value}</div>
    </div>
  );
}

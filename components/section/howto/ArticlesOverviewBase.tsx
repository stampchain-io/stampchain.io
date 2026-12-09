/* ===== ARTICLES OVERVIEW COMPONENT ===== */
import { Button } from "$button";
import { ARTICLE_LINKS } from "$components/section/howto/data.ts"; // needs direct import - cannot use "$howto"
import { bodyArticle, containerGap } from "$layout";
import {
  headingNeutralGradientLink,
  subtitleNeutral,
  text,
  titleNeutral,
} from "$text";

/* ===== COMPONENT ===== */
export function ArticlesOverview() {
  /* ===== COMPONENT RENDER ===== */
  return (
    <section class={bodyArticle}>
      {/* ===== SECTION TITLE ===== */}
      <h3 class={titleNeutral}>
        KEEP READING
      </h3>

      {/* ===== CONTENT GRID ===== */}
      <div class={`flex flex-col desktop-sm:flex-row ${containerGap}`}>
        {/* ===== HOW-TO ARTICLES LIST ===== */}
        <div class="w-full desktop-sm:w-2/3">
          <h4 class={subtitleNeutral}>HOW-TO</h4>
          {ARTICLE_LINKS.map(({ title, href }) => (
            <div class="block">
              <a
                key={`${title}-${href}`}
                href={href}
                f-partial={href}
                class={`${headingNeutralGradientLink} pb-1 desktop-sm:pb-0`}
              >
                {title}
              </a>
            </div>
          ))}
        </div>

        {/* ===== FAQ SECTION ===== */}
        <div class="flex flex-col w-full desktop-sm:w-1/3 desktop-sm:items-end desktop-sm:text-right">
          <h4 class={subtitleNeutral}>FAQ</h4>
          <p class={text}>
            All you ever wanted to know about the Bitcoin Stamps protocol and
            stuff you never thought you needed to know.
          </p>
          {/* ===== FAQ BUTTON ===== */}
          <div class="w-full flex justify-start desktop-sm:justify-end">
            <Button variant="outline" color="neutral" href="/faq">
              FAQ
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ===== AUTHOR COMPONENT ===== */
import { Icon } from "$icon";
import { container2 } from "$layout";
import { eyebrowNeutral } from "$text";
import type { AuthorProps } from "$types/ui.d.ts";

/* ===== TYPES ===== */

/* ===== COMPONENT ===== */
export function AuthorSection({ name, twitter, website }: AuthorProps) {
  return (
    <section>
      <div
        class={`flex mobile-md:flex-col justify-between mobile-md:justify-end items-center mobile-md:items-end w-full mobile-md:w-fit -mt-4 mobile-md:ml-auto p-1 ${container2}`}
      >
        <div class="flex flex-col mobile-md:items-end -mt-1 mobile-md:mt-0 px-2 ">
          <h6 class={eyebrowNeutral}>
            AUTHOR
          </h6>
          <h5 class="-mt-1 font-semibold text-sm text-color-neutral-400">
            {name}
          </h5>
        </div>
        <div class="flex items-center mobile-md:items-end gap-1 desktop-sm:gap-0">
          <Icon
            type="iconButton"
            name="twitter"
            weight="normal"
            size="md"
            color="neutral400"
            href={`https://x.com/${twitter}`}
            target="_blank"
            rel="noopener noreferrer"
          />
          {website && (
            <Icon
              type="iconButton"
              name="website"
              weight="normal"
              size="md"
              color="neutral400"
              href={website}
              target="_blank"
              rel="noopener noreferrer"
            />
          )}
        </div>
      </div>
    </section>
  );
}

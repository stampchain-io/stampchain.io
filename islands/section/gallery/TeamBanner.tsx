/* ===== TEAM GALLERY COMPONENT ===== */
import { containerGap } from "$layout";
import { headingNeutralGradient, subtitlePrimary, valueSm } from "$text";

/* ===== COMPONENT ===== */
export default function TeamBanner() {
  /* ===== RENDER ===== */
  return (
    <>
      <section>
        {/* ===== TEAM SECTION CONTAINER ===== */}
        <div class="w-full flex justify-start items-start mt-5">
          <div class="w-full">
            {/* ===== SECTION TITLE ===== */}
            <h2 class={subtitlePrimary}>FOUNDERS</h2>

            {/* ===== TEAM MEMBERS GRID ===== */}
            <div
              class={`flex justify-between items-start
             mx-0 tablet-sm:mx-12 desktop-xl:mx-16 mt-4
              ${containerGap}`}
            >
              {/* ===== MIKE IN SPACE CARD ===== */}
              <div class="flex flex-col items-center">
                <img src="/img/profile/mike.png" />
                <h5 class={`${headingNeutralGradient} pt-2`}>
                  MIKE IN SPACE
                </h5>
                <h6 class={`${valueSm} !text-color-neutral-400`}>
                  CODE{" "}
                  <span class="mobile-lg:hidden">
                    <br />
                  </span>
                  CONOISSEUR
                </h6>
              </div>

              {/* ===== REINAMORA CARD ===== */}
              <div class="flex flex-col items-center">
                <img src="/img/profile/kevin.png" />
                <h5 class={`${headingNeutralGradient} pt-2`}>
                  REINAMORA
                </h5>
                <h6 class={`${valueSm} !text-color-neutral-400`}>
                  BACKEND{" "}
                  <span class="mobile-lg:hidden">
                    <br />
                  </span>
                  BIGBRAINS
                </h6>
              </div>

              {/* ===== ARWYN CARD ===== */}
              <div class="flex flex-col items-center">
                <img src="/img/profile/arwyn.png" />
                <h5 class={`${headingNeutralGradient} pt-2`}>
                  ARWYN
                </h5>
                <h6 class={`${valueSm} !text-color-neutral-400`}>
                  MEMETIC{" "}
                  <span class="mobile-lg:hidden">
                    <br />
                  </span>MASTER
                </h6>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

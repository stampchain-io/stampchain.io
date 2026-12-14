import { containerBackground } from "$layout";
import type { BrandChain } from "$lib/utils/chain/brand.ts";
import { ECX_FORK_BLOCK } from "$lib/utils/chain/ecxView.ts";
import { ComponentChildren } from "preact";

function TitleText({
  children,
  class: className = "",
}: {
  children: ComponentChildren;
  class?: string;
}) {
  return (
    <span
      class={`
        font-montserrat
        bg-clip-text text-transparent
        whitespace-normal tablet-sm:whitespace-nowrap inline-block
        ${className}
      `}
      style="filter: drop-shadow(0.05em 0.05em 0.05em rgba(0, 0, 0, 0.75));"
    >
      {children}
    </span>
  );
}

/* ===== ECX: eSTAMPS BY STAMPCHAIN ===== */
function EstampsHomeHeader() {
  return (
    <header
      class={`
        relative overflow-hidden flex flex-col items-center justify-center
        ${containerBackground} h-[340px] tablet-sm:h-[420px]
      `}
    >
      <div class="absolute inset-0 z-0">
        <img
          src="/img/components/stamps-collage-1920.webp"
          alt=""
          width={1920}
          height={1280}
          fetchpriority="high"
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-color-neutral-950/95 via-color-neutral-900/80 to-color-neutral-1000/95" />
      </div>
      <div class="
        relative z-10 flex flex-col items-center gap-3
        w-[min(100%,40rem)] px-2 text-center
      ">
        <h1 class="flex flex-col items-center gap-1.5 m-0 leading-none">
          <span class="
            text-color-neutral-200 font-black tracking-[0.02em]
            text-[clamp(2.5rem,12vw,4.5rem)]
            [text-shadow:0.04em_0.04em_0.06em_rgba(0,0,0,0.75)]
          ">
            <span class="text-color-primary-400">e</span>STAMPS
          </span>
          <span class="
            text-color-neutral-400 font-medium tracking-[0.08em]
            text-[clamp(0.75rem,2.5vw,0.9375rem)]
          ">
            by Stampchain
          </span>
        </h1>
        <p class="
          mt-2 text-color-neutral-200 font-semibold leading-[1.35]
          text-[clamp(0.9375rem,2.6vw,1.125rem)]
        ">
          Unprunable art and tokens, stamped on eCash.
        </p>
        <p class="
          m-0 max-w-[30rem] text-color-neutral-400 leading-[1.45]
          text-[clamp(0.8125rem,2vw,0.875rem)]
        ">
          ECX-native stamps start at block{" "}
          {ECX_FORK_BLOCK.toLocaleString("en-US")}. Earlier stamps are history
          eCash inherited from Bitcoin.
        </p>
      </div>
    </header>
  );
}

export function HomeHeader(
  { chain = "bitcoin" }: { chain?: BrandChain } = {},
) {
  if (chain === "ecx") return <EstampsHomeHeader />;
  return (
    <header
      class={`
        relative overflow-hidden
        flex flex-col items-center justify-center
        ${containerBackground} h-[420px] desktop-sm:h-[520px]
        gap-1.5 mobile-lg:gap-3 tablet-sm:gap-[18px]
      `}
    >
      {/* ===== BACKGROUND IMAGE with dark overlay gradient (top -> bottom) ===== */}
      <div class="absolute inset-0 z-0">
        <img
          src="/img/components/stamps-collage-1920.webp"
          alt=""
          width={1920}
          height={1280}
          fetchpriority="high"
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-color-neutral-950/95 via-color-neutral-900/80 to-color-neutral-1000/95" />
      </div>

      <div class="
          relative z-10
          w-[clamp(21rem,80vw,61rem)]
          flex flex-col justify-center leading-[1]
        ">
        <h1 class="text-center">
          <TitleText class="
              font-black
              bg-gradient-to-r color-neutral-gradient
              text-[clamp(1.375rem,5vw,2.75rem)]
            ">
            UNPRUNABLE{" "}
            <span class="bg-gradient-to-l color-primary-gradient">
              UTXO ART
            </span>
          </TitleText>
          <br />
          <TitleText class="
              font-bold
              bg-gradient-to-r color-neutral-gradient
              uppercase
              text-[clamp(1.125rem,4vw,2rem)]
            ">
            BECAUSE SATS DON'T EXIST
          </TitleText>
        </h1>
      </div>

      <h3 class="
          relative z-10 mx-auto
          w-[clamp(19.375rem,80vw,34.375rem)]
          font-normal text-center text-color-neutral-200
          text-[clamp(0.8125rem,2vw,0.9375rem)]
          leading-[1.3]
        ">
        Welcome to the forefront of digital collectibles, where each stamp is a
        unique piece of art intertwined with the immutability of the blockchain.
      </h3>
    </header>
  );
}

import { CarouselGallery, SwiperStyles } from "$section";
import type { CarouselHomeProps } from "$types/ui.d.ts";

export function CarouselHome({ carouselStamps }: CarouselHomeProps) {
  if (!carouselStamps?.length) {
    return null; // Or a loading state
  }

  return (
    <>
      <SwiperStyles />
      <div class="max-w-desktop w-full mx-auto p-3 desktop-sm:p-6">
        <div class="
          w-full
          max-w-[500px] h-[260px]
          mobile-lg:max-w-[500px] mobile-lg:h-[360px]
          tablet-sm:max-w-[640px] tablet-sm:h-[320px]
          desktop-sm:max-w-[840px] desktop-sm:h-[400px]
          desktop-xl:max-w-[1246px] desktop-xl:h-[540px]
          mx-auto
          relative
          overflow-visible
          flex
          justify-center
          items-center
        ">
          <CarouselGallery
            carouselStamps={carouselStamps}
            class="carousel-container"
          />
        </div>
      </div>
    </>
  );
}

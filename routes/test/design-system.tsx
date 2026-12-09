import { asset, Head } from "$fresh/runtime.ts";
import type { ColorSwatchProps } from "$types/ui.d.ts";

function ColorSwatch({ name, bgClass }: ColorSwatchProps) {
  return (
    <div class={`${bgClass} p-6 rounded-2xl`}>
      <div class="text-color-neutral-300 font-semibold">{name}</div>
      <div class="text-color-neutral-300 text-sm mt-2 opacity-80">
        {bgClass}
      </div>
    </div>
  );
}

export default function DesignSystem() {
  return (
    <>
      <Head>
        <title>Design System - BTCStamps</title>
        <link rel="stylesheet" href={asset("/styles.css")} />
      </Head>
      <div class="min-h-screen bg-color-primary-700 p-8">
        <div class="max-w-full mx-auto space-y-12">
          <h1 class="text-4xl font-bold text-color-neutral-300">
            Design System
          </h1>

          {/* Colors */}
          <section class="space-y-8">
            <h2 class="text-2xl font-bold text-color-neutral-300">
              Colors
            </h2>

            {/* Primary */}
            <div>
              <h3 class="text-xl text-color-neutral-300 mb-4">
                Primary
              </h3>
              <div class="grid grid-cols-1 desktop-sm:grid-cols-4 gap-4">
                <ColorSwatch
                  name="Primary 700"
                  bgClass="bg-color-primary-700"
                  color="primary-700"
                />
                <ColorSwatch
                  name="Primary 600"
                  bgClass="bg-color-primary-600"
                  color="primary-600"
                />
                <ColorSwatch
                  name="Primary 500"
                  bgClass="bg-color-primary-500"
                  color="primary-500"
                />
                <ColorSwatch
                  name="Primary 400"
                  bgClass="bg-color-primary-400"
                  color="primary-400"
                />
                <ColorSwatch
                  name="Primary 300"
                  bgClass="bg-color-primary-300"
                  color="primary-300"
                />
              </div>
            </div>

            {/* Neutral */}
            <div>
              <h3 class="text-xl text-color-neutral-300 mb-4">
                Neutral
              </h3>
              <div class="grid grid-cols-1 desktop-sm:grid-cols-4 gap-4">
                <ColorSwatch
                  name="Neutral 700"
                  bgClass="bg-color-neutral-700"
                  color="neutral-700"
                />
                <ColorSwatch
                  name="Neutral 600"
                  bgClass="bg-color-neutral-600"
                  color="neutral-600"
                />
                <ColorSwatch
                  name="Neutral 500"
                  bgClass="bg-color-neutral-500"
                  color="neutral-500"
                />
                <ColorSwatch
                  name="Neutral 400"
                  bgClass="bg-color-neutral-400"
                  color="neutral-400"
                />
                <ColorSwatch
                  name="Neutral 300"
                  bgClass="bg-color-neutral-300"
                  color="neutral-300"
                />
              </div>
            </div>

            {/* Text Gradients */}
            <div>
              <h3 class="text-xl text-color-neutral-300 mb-4">
                Text Gradients
              </h3>
              <div class="space-y-6 bg-color-primary-600 p-8 rounded-2xl">
                {/* Primary Gradients */}
                <p class="bg-gradient-to-l color-primary-gradient text-4xl font-bold">
                  Primary Gradient Text DL
                </p>
                <p class="bg-gradient-to-r color-primary-gradient text-4xl font-bold">
                  Primary Gradient Text LD
                </p>

                {/* Neutral Gradients */}
                <p class="bg-gradient-to-l color-neutral-gradient text-4xl font-bold">
                  Neutral Gradient Text DL
                </p>
                <p class="bg-gradient-to-r color-neutral-gradient text-4xl font-bold">
                  Neutral Gradient Text LD
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

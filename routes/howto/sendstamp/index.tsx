/* ===== SEND STAMP HOW-TO PAGE ===== */
import { Head } from "$fresh/runtime.ts";
import {
  Article,
  AuthorSection,
  List,
  SEND_STAMP_IMPORTANT_NOTES,
  SEND_STAMP_STEPS,
  StepList,
} from "$section";

/* ===== JSON-LD STRUCTURED DATA (steps derived from the shared SEND_STAMP_STEPS constant) ===== */
const SUBTITLE = "SEND A STAMP";

const flattenText = (description: string | string[]): string =>
  Array.isArray(description) ? description.join("\n") : description;

const howToLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": `How to ${SUBTITLE.toLowerCase()}`,
  "description":
    `A step-by-step guide to ${SUBTITLE.toLowerCase()} on stampchain.io.`,
  "step": SEND_STAMP_STEPS.map((step) => ({
    "@type": "HowToStep",
    "name": step.title,
    "text": flattenText(step.description),
    "image": step.image,
  })),
};

/* ===== INTRODUCTION COMPONENT ===== */
function IntroSection() {
  return (
    <div class="flex flex-col-reverse mobile-md:flex-row mobile-md:justify-between gap-5">
      <div class="w-full mobile-md:w-3/4">
        <p>
          A guide needs to be created for this.
        </p>
        <p>
          NOTE: Before starting, please ensure that your wallet is connected to
          stampchain.io and has sufficient funds.
        </p>
      </div>
      <AuthorSection
        name="TonyNL"
        twitter="tonynlbtc"
        website="https://linktr.ee/tonynl"
        class="justify-end items-end w-full mobile-md:w-1/4"
      />
    </div>
  );
}

/* ===== STEPS COMPONENT ===== */
function SendSteps() {
  return (
    <StepList hasImportantNotes={SEND_STAMP_IMPORTANT_NOTES?.length > 0}>
      {SEND_STAMP_STEPS.map((step) => (
        <List
          key={(step as any).number}
          title={step.title}
          image={step.image}
          description={step.description}
        />
      ))}
    </StepList>
  );
}

/* ===== MAIN PAGE COMPONENT ===== */
export default function SendStamp() {
  return (
    <>
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToLd) }}
        />
      </Head>
      <Article
        title="HOW-TO"
        subtitle={SUBTITLE}
        headerImage="/img/how-tos/sendstamp/00.png"
        importantNotes={SEND_STAMP_IMPORTANT_NOTES}
      >
        <IntroSection />
        <SendSteps />
      </Article>
    </>
  );
}

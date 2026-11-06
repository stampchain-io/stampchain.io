/* ===== HOW TO BUY BITCOIN STAMPS & SRC-20 TOKENS PAGE ===== */
import { Head } from "$fresh/runtime.ts";
import {
  Article,
  AuthorSection,
  BUY_FAQ,
  BUY_IMPORTANT_NOTES,
  BUY_SRC20_STEPS,
  BUY_STAMP_STEPS,
  List,
  StepList,
} from "$section";
import { headingGrey } from "$text";

/* ===== VERBATIM COPY (single source of truth for visible text + JSON-LD) ===== */
const SUBTITLE = "BUY BITCOIN STAMPS & SRC-20 TOKENS";
const HEADER_IMAGE = "/img/how-tos/stamping/00.png";

const LEAD =
  "There are two different kinds of Bitcoin Stamps assets, and you buy them in different places. Bitcoin Stamps — individual stamp artwork — are bought directly on stampchain.io through dispensers, which are automated on-chain sell orders. SRC-20 tokens — fungible tokens such as KEVIN — are traded on third-party marketplaces including OpenStamp, StampScan, and BitMart. stampchain.io is the Bitcoin Stamps ecosystem's reference explorer; it does not currently operate a fungible-token exchange.";

const SECTION_A_HEADING = "How to buy a Bitcoin Stamp (via a dispenser)";
const SECTION_A_INTRO =
  "A dispenser is an automated, on-chain sell order that dispenses a Bitcoin Stamp to anyone who sends the listed amount of BTC to its address. Here is how to buy a stamp from an open dispenser on stampchain.io:";

const SECTION_B_HEADING = "How to buy an SRC-20 token (for example, KEVIN)";
const SECTION_B_INTRO =
  "SRC-20 fungible tokens are not sold directly on stampchain.io. Use stampchain.io to verify a token, then buy it on a third-party marketplace:";

/* ===== JSON-LD STRUCTURED DATA (steps derived from the shared step constants) ===== */
const flattenText = (description: string | string[]): string =>
  Array.isArray(description) ? description.join("\n") : description;

const howToBuyStampLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": SECTION_A_HEADING,
  "description": SECTION_A_INTRO,
  "step": BUY_STAMP_STEPS.map((step) => ({
    "@type": "HowToStep",
    "name": step.title,
    "text": flattenText(step.description),
    ...(step.image ? { "image": step.image } : {}),
  })),
};

const howToBuySrc20Ld = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": SECTION_B_HEADING,
  "description": SECTION_B_INTRO,
  "step": BUY_SRC20_STEPS.map((step) => ({
    "@type": "HowToStep",
    "name": step.title,
    "text": flattenText(step.description),
    ...(step.image ? { "image": step.image } : {}),
  })),
};

const faqPageLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": BUY_FAQ.map((item) => ({
    "@type": "Question",
    "name": item.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": item.answer,
    },
  })),
};

/* ===== INTRODUCTION COMPONENT ===== */
function IntroSection() {
  return (
    <div class="flex flex-col-reverse min-[520px]:flex-row min-[520px]:justify-between gap-5">
      <div class="w-full min-[520px]:w-3/4">
        <p>
          <b>{LEAD}</b>
        </p>
      </div>
      <AuthorSection
        name="TonyNL"
        twitter="tonynlbtc"
        website="https://linktr.ee/tonynl"
        class="justify-end items-end w-full min-[520px]:w-1/4"
      />
    </div>
  );
}

/* ===== STAMP DISPENSER STEPS ===== */
function StampSteps() {
  return (
    <section class="mt-6">
      <h2 class={`${headingGrey} !whitespace-normal`}>{SECTION_A_HEADING}</h2>
      <p>{SECTION_A_INTRO}</p>
      <StepList hasImportantNotes>
        {BUY_STAMP_STEPS.map((step) => (
          <List
            key={step.title}
            title={step.title}
            description={step.description}
          />
        ))}
      </StepList>
      <p>
        Browse the{" "}
        <a
          href="/marketplace?market=listings"
          f-partial="/marketplace?market=listings"
          class="link-neutral-200-bold"
        >
          stamp marketplace
        </a>{" "}
        to find a stamp with an open dispenser.
      </p>
    </section>
  );
}

/* ===== SRC-20 MARKETPLACE STEPS ===== */
function Src20Steps() {
  return (
    <section class="mt-6">
      <h2 class={`${headingGrey} !whitespace-normal`}>{SECTION_B_HEADING}</h2>
      <p>{SECTION_B_INTRO}</p>
      <StepList hasImportantNotes>
        {BUY_SRC20_STEPS.map((step) => (
          <List
            key={step.title}
            title={step.title}
            description={step.description}
          />
        ))}
      </StepList>
      <p>
        Verify a token on the{" "}
        <a
          href="/src20"
          f-partial="/src20"
          class="link-neutral-200-bold"
        >
          SRC-20 explorer
        </a>, then buy it on{" "}
        <a
          href="https://openstamp.io"
          target="_blank"
          rel="noopener noreferrer"
          class="link-neutral-200-bold"
        >
          OpenStamp
        </a>,{" "}
        <a
          href="https://stampscan.xyz"
          target="_blank"
          rel="noopener noreferrer"
          class="link-neutral-200-bold"
        >
          StampScan
        </a>, or{" "}
        <a
          href="https://www.bitmart.com"
          target="_blank"
          rel="noopener noreferrer"
          class="link-neutral-200-bold"
        >
          BitMart
        </a>.
      </p>
    </section>
  );
}

/* ===== FAQ (visible text drives the FAQPage JSON-LD above) ===== */
function FaqSection() {
  return (
    <section class="mt-6">
      <h2 class={`${headingGrey} !whitespace-normal`}>
        FREQUENTLY ASKED QUESTIONS
      </h2>
      {BUY_FAQ.map((item) => (
        <div key={item.question}>
          <h3 class={`${headingGrey} !whitespace-normal`}>{item.question}</h3>
          <p>{item.answer}</p>
        </div>
      ))}
    </section>
  );
}

/* ===== MAIN PAGE COMPONENT ===== */
export default function HowToBuy() {
  return (
    <>
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToBuyStampLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToBuySrc20Ld) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageLd) }}
        />
      </Head>
      <Article
        title="HOW-TO"
        subtitle={SUBTITLE}
        headerImage={HEADER_IMAGE}
        importantNotes={BUY_IMPORTANT_NOTES}
      >
        <IntroSection />
        <StampSteps />
        <Src20Steps />
        <FaqSection />
      </Article>
    </>
  );
}

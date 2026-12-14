/* ===== FOOTER COMPONENT ===== */
import { Icon } from "$icon";
import { containerBackground } from "$layout";
import { DOCS_URL, PRESS_KIT_URL } from "$lib/constants/navConstants.ts";
import { getClientChainId } from "$lib/utils/chain/clientChain.ts";
import { navForChain } from "$lib/utils/chain/ecxGate.ts";
import {
  copyright,
  eyebrowNeutral,
  logoFooter,
  navLinkFooter,
  navLinkFooterOverlay,
  tagline,
} from "$text";
import { useEffect, useState } from "preact/hooks";

/* ===== FOOTER LINK INTERFACE ===== */
interface FooterLink {
  title: string;
  href: string;
  isExternal?: boolean;
  hiddenOnMobile?: boolean;
}

/* ===== NAVIGATION CONFIGURATIONS ===== */
const resourcesLinks: FooterLink[] = [
  { title: "Media", href: "/media" },
  { title: "How-To", href: "/howto" },
  { title: "FAQ", href: "/faq" },
  {
    title: "Press Kit",
    href: PRESS_KIT_URL,
    isExternal: true,
  },
  {
    title: "Documentation",
    href: DOCS_URL,
    isExternal: true,
  },
];

const aboutLinks: FooterLink[] = [
  { title: "Stampchain", href: "/about" },
  { title: "Donate", href: "/about#donate" },
  { title: "Contact", href: "/about#contact" },
  { title: "Terms", href: "/termsofservice" },
];

const mobileLinks: FooterLink[] = [
  { title: "About", href: "/about" },
  { title: "Donate", href: "/about#donate" },
  {
    title: "Press Kit",
    href: PRESS_KIT_URL,
    isExternal: true,
    hiddenOnMobile: true,
  },
  { title: "Terms", href: "/termsofservice" },
];

/* ===== SOCIAL MEDIA CONFIGURATION ===== */
const socialLinks = [
  {
    icon: (
      <Icon
        type="iconButton"
        name="twitter"
        weight="light"
        size="container1"
        color="neutral400"
        href="https://x.com/Stampchain"
        target="_blank"
      />
    ),
  },
  {
    icon: (
      <Icon
        type="iconButton"
        name="telegram"
        weight="light"
        size="container1"
        color="neutral400"
        href="https://t.me/BitcoinStamps"
        target="_blank"
      />
    ),
  },
  {
    icon: (
      <Icon
        type="iconButton"
        name="discord"
        weight="light"
        size="container1"
        color="neutral400"
        href="https://discord.gg/BRYRt4bH"
        target="_blank"
      />
    ),
  },
  {
    icon: (
      <Icon
        type="iconButton"
        name="github"
        weight="light"
        size="container1"
        color="neutral400"
        href="https://github.com/stampchain-io/"
        target="_blank"
      />
    ),
  },
];

/* ===== MAIN FOOTER COMPONENT ===== */
export function Footer() {
  /* Bitcoin returns each array itself. ECX drops gated and hidden links. */
  const chain = getClientChainId();
  const resources = navForChain(resourcesLinks, chain);
  const about = navForChain(aboutLinks, chain);
  const mobile = navForChain(mobileLinks, chain);

  /* ===== COMPONENT RENDER ===== */
  return (
    <footer class="
      flex flex-col desktop-sm:flex-row justify-between max-w-desktop w-full mx-auto
      px-shell-mobile tablet-sm:px-shell-tablet desktop-sm:px-shell-desktop
      pt-5 pb-shell-mobile tablet-sm:pb-shell-tablet desktop-sm:pb-shell-desktop
      gap-2 mobile-lg:gap-3 desktop-sm:gap-4
    ">
      {/* ===== MOBILE SMALL CENTER SECTION - MOBILE MEDIUM+ LEFT SECTION ===== */}
      <div
        class={`${containerBackground} !py-2.5 desktop-sm:flex-row justify-between`}
      >
        <div class="
        flex flex-col mobile-lg:flex-row desktop-sm:flex-col w-full
        justify-start mobile-lg:justify-between desktop-sm:justify-start
        items-center mobile-lg:items-end desktop-sm:items-start gap-1
      ">
          {/* ===== LOGO AND TAGLINE ===== */}
          <div class="flex flex-col items-center mobile-lg:items-start">
            <h5 class={logoFooter}>
              STAMP<span class="text-color-neutral-400">
                CHAIN
              </span>
            </h5>
            <h6 class={tagline}>
              {getClientChainId() === "ecx"
                ? "IMMORTALISED ART STORED ON ECASH"
                : "IMMORTALISED ART STORED ON BITCOIN"}
            </h6>
          </div>

          {/* ===== SOCIAL MEDIA ICONS ===== */}
          <div class="flex gap-2 desktop-sm:gap-1 mt-1.5 -mb-1 mobile-lg:mt-0 desktop-sm:mb-0">
            {socialLinks.map((link, index) => (
              <div key={index}>
                {link.icon}
              </div>
            ))}
          </div>
          <div class="hidden desktop-sm:flex w-full mt-3 mb-1 desktop-sm:mt-auto desktop-sm:mb-0">
            <h6 class={`${copyright}`}>
              <span class="italic">STAMPCHAIN</span> &copy; 2026
            </h6>
          </div>
        </div>

        {/* ===== DESKTOP RIGHT SECTION ===== */}
        <div class={`${navLinkFooterOverlay}`}>
          <div class="hidden desktop-sm:flex flex-row justify-end w-[300px] pt-1">
            {/* ===== RESOURCES LINKS ===== */}
            {resources.length > 0 && (
              <div class="flex w-1/2 ">
                <div class="flex flex-col w-full justify-start gap-1">
                  <h6 class={`${eyebrowNeutral}`}>RESOURCES</h6>
                  {resources.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      f-partial={link.isExternal ? "" : link.href}
                      class={`${navLinkFooter}`}
                      target={link.isExternal ? "_blank" : undefined}
                      rel={link.isExternal ? "noopener noreferrer" : undefined}
                    >
                      {link.title}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* ===== ABOUT LINKS  ===== */}
            <div class="flex w-1/2">
              <div class="flex flex-col w-full justify-start gap-1 text-right">
                <h6 class={`${eyebrowNeutral}`}>ABOUT</h6>
                {about.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    f-partial={link.isExternal ? "" : link.href}
                    class={`${navLinkFooter}`}
                    target={link.isExternal ? "_blank" : undefined}
                    rel={link.isExternal ? "noopener noreferrer" : undefined}
                  >
                    {link.title}
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* ===== MOBILE BOTTOM ROW SECTION ===== */}
          {/* ===== MIXED LINKS  ===== */}
          <div class="flex desktop-sm:hidden w-full justify-start mobile-lg:justify-start mx-auto mt-3 mobile-lg:mt-2 mb-2 mobile-lg:mb-0 overflow-hidden">
            {/* ===== BASE/MOBILESM: EVENLY DISTRIBUTED LINKS ===== */}
            <div class="flex mobile-lg:hidden flex-row flex-wrap w-full justify-center items-center mx-auto gap-6">
              {mobile.filter((link) => !link.hiddenOnMobile).map((
                link,
              ) => (
                <a
                  key={link.href}
                  href={link.href}
                  f-partial={link.isExternal ? "" : link.href}
                  class={`${navLinkFooter}`}
                  target={link.isExternal ? "_blank" : undefined}
                  rel={link.isExternal ? "noopener noreferrer" : undefined}
                >
                  {link.title}
                </a>
              ))}
            </div>

            {/* ===== MOBILEMD+: LEFT/RIGHT GROUPED LAYOUT ===== */}
            <div class="hidden mobile-lg:flex flex-row w-full justify-between">
              {/* ===== LEFT ALIGNED LINKS WITH GAP-5 ===== */}
              <div class="flex gap-5">
                {mobile.filter((link) => link.title !== "TERMS").map((
                  link,
                ) => (
                  <a
                    key={link.href}
                    href={link.href}
                    f-partial={link.isExternal ? "" : link.href}
                    class={`${navLinkFooter}`}
                    target={link.isExternal ? "_blank" : undefined}
                    rel={link.isExternal ? "noopener noreferrer" : undefined}
                  >
                    {link.title}
                  </a>
                ))}
              </div>

              {/* ===== RIGHT ALIGNED TERMS LINK AND COPYRIGHT ===== */}
              <div class="flex flex-row items-center text-right gap-5">
                {mobile.filter((link) => link.title === "TERMS").map((
                  link,
                ) => (
                  <a
                    key={link.href}
                    href={link.href}
                    f-partial={link.isExternal ? "" : link.href}
                    class={`${navLinkFooter}`}
                    target={link.isExternal ? "_blank" : undefined}
                    rel={link.isExternal ? "noopener noreferrer" : undefined}
                  >
                    {link.title}
                  </a>
                ))}

                {/* ===== COPYRIGHT SECTION - MOBILEMD + MOBILELG ===== */}
                <h6
                  class={`${copyright} hidden mobile-lg:inline desktop-sm:hidden`}
                >
                  <span class="italic">STAMPCHAIN</span> &copy; 2026
                </h6>
              </div>
            </div>
          </div>

          {/* ===== COPYRIGHT SECTION - BASE/MOBILESM ===== */}
          <div class="flex flex-row mobile-lg:hidden w-full justify-center  mt-3">
            <h6 class={`${copyright}`}>
              <span class="italic">STAMPCHAIN</span> &copy; 2026
            </h6>
          </div>
          <div class="hidden desktop-sm:flex justify-end mt-2">
            <CounterpartyVersion />
          </div>
        </div>
      </div>
    </footer>
  );
}

function CounterpartyVersion() {
  const [version, setVersion] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const fetchVersion = async () => {
      try {
        const res = await fetch("/api/v2/counterparty/version", {
          headers: { "X-CSRF-Token": "safe" },
        });
        const data = await res.json();
        if (!cancelled) {
          setVersion(data?.version ?? null);
        }
      } catch (_e) {
        if (!cancelled) setVersion(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchVersion();

    const interval = globalThis.setInterval(fetchVersion, 24 * 60 * 60 * 1000);
    return () => {
      cancelled = true;
      globalThis.clearInterval(interval);
    };
  }, []);

  return (
    <div class={copyright}>
      COUNTERPARTY {loading
        ? <span class="animate-pulse">vXX.X.X</span>
        : version
        ? <>v{version}</>
        : <>v N/A</>}
    </div>
  );
}

import type { ServicesHelp } from "@/components/sections/ServicesExplorer";
import { pages, site } from "@/data/site";
import { telHref, whatsappUrl } from "@/lib/site-helpers";

/** The "Not sure what you need?" card on /services and the hub pages */
export function buildServicesHelp(): ServicesHelp {
  const page = pages.services;
  return {
    eyebrow: page.help.eyebrow,
    chat: page.help.chat,
    title: page.help.title,
    text: page.help.text,
    whatsappLabel: page.help.whatsappLabel,
    whatsappHref: whatsappUrl(page.help.whatsappMessage) ?? site.onlineBooking,
    quickLabel: page.help.quickLabel,
    // each pill opens WhatsApp with its question prefilled; none while the WhatsApp number is TODO
    quick: page.help.quickQuestions.flatMap((q) => {
      const href = whatsappUrl(q);
      return href ? [{ label: q, href }] : [];
    }),
    call: telHref ? { href: telHref, label: `Call ${site.phone}` } : null,
  };
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cta } from "@/components/sections/Cta";
import { serviceRows } from "@/components/sections/Services";
import { ServicesGrid } from "@/components/sections/ServicesExplorer";
import { hubs, type HubKey } from "@/data/services";
import { pages } from "@/data/site";
import { buildHubJsonLd, jsonLdString } from "@/lib/seo";
import { buildServicesHelp } from "@/lib/services-help";

const pill =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/20 px-6 py-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none";

const hubLinks = [
  ...Object.values(hubs).map((h) => ({ label: h.title, href: `/${h.slug}` })),
  { label: pages.conditions.heading, href: "/conditions" },
];

/** Row of links to the hub pages (/services header); the current page is marked, not linked */
export function HubLinks({ current }: { current?: string }) {
  return (
    <nav aria-label="Service categories" className="mt-8">
      <ul className="flex flex-wrap gap-3">
        {hubLinks.map((l) => (
          <li key={l.href}>
            {l.href === current ? (
              <span aria-current="page" className={`${pill} bg-primary text-white hover:bg-primary`}>
                {l.label}
              </span>
            ) : (
              <Link href={l.href} className={pill}>
                {l.label}
                <ArrowRight aria-hidden className="size-4" strokeWidth={1.5} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Page header shared by /services hubs and /conditions (same pattern as /services) */
export function PageHeader({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: string; intro: string[] }) {
  return (
    <>
      <p className="flex items-center gap-3 text-xs font-medium tracking-[0.08em] text-primary uppercase">
        <span aria-hidden className="h-px w-6 bg-primary" />
        {eyebrow}
      </p>
      <h1 id={id} className="mt-6 font-heading text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-medium tracking-[-0.03em] text-primary">
        {title}
      </h1>
      <div className="mt-6 max-w-[60ch]">
        {intro.map((p, i) => (
          <p key={i} className="mt-4 text-[15px] leading-[1.65] text-ink/75 first:mt-0">
            {p}
          </p>
        ))}
      </div>
    </>
  );
}

/** /surgeries, /endoscopy, /allergy-clinic: header, cards (+ help card), optional "covers" list and related grid, CTA */
export function ServiceHub({ hub: key }: { hub: HubKey }) {
  const hub = hubs[key];
  const all = serviceRows();
  const pick = (slugs: string[]) => slugs.map((s) => all.find((r) => r.slug === s)).filter((r) => r !== undefined);
  const help = buildServicesHelp();
  const filterLabel = pages.services.filterLabel;

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(buildHubJsonLd(hub)) }} />
      <section aria-labelledby="hub-title" className="bg-base pt-36 pb-20 md:pb-24">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-16">
          <PageHeader id="hub-title" eyebrow={hub.eyebrow} title={hub.title} intro={hub.intro} />
          <HubLinks current={`/${hub.slug}`} />

          {hub.covers && (
            <section aria-labelledby="hub-covers" className="mt-16">
              <h2 id="hub-covers" className="font-heading text-[clamp(1.75rem,3.5vw,2.5rem)] leading-none font-medium tracking-[-0.03em] text-primary">
                {hub.covers.title}
              </h2>
              <ul className="mt-8 grid gap-3 md:grid-cols-2">
                {hub.covers.items.map((item, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-[1.65] text-ink/80">
                    <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ServicesGrid rows={pick(hub.services)} help={help} filterLabel={filterLabel} showFilters={false} cardHeading="h2" />

          {hub.related && (
            <section aria-labelledby="hub-related" className="mt-24">
              <h2 id="hub-related" className="font-heading text-[clamp(1.75rem,3.5vw,2.5rem)] leading-none font-medium tracking-[-0.03em] text-primary">
                {hub.related.title}
              </h2>
              <ServicesGrid
                rows={pick(hub.related.services)}
                help={help}
                filterLabel={filterLabel}
                showFilters={false}
                showHelp={false}
                cardHeading="h3"
              />
            </section>
          )}
        </div>
      </section>
      <Cta />
    </main>
  );
}

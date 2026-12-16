import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cta } from "@/components/sections/Cta";
import { HubLinks, PageHeader } from "@/components/sections/ServiceHub";
import { conditionGroups, conditions } from "@/data/services";
import { pages } from "@/data/site";
import { buildConditionsJsonLd, jsonLdString, pageMetadata } from "@/lib/seo";

const page = pages.conditions;

export const metadata = pageMetadata({ title: page.title, description: page.description, path: "/conditions" });

/** A–Z conditions grouped by area; each links to the service page that covers it */
export default function ConditionsPage() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(buildConditionsJsonLd()) }} />
      <section aria-labelledby="conditions-title" className="bg-base pt-36 pb-24">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-16">
          <PageHeader id="conditions-title" eyebrow={page.eyebrow} title={page.heading} intro={[page.intro]} />
          <HubLinks current="/conditions" />

          <div className="mt-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
            {conditionGroups.map((group) => {
              const items = conditions.filter((c) => c.group === group).sort((a, b) => a.name.localeCompare(b.name));
              const id = `group-${group.toLowerCase().replace(/[^a-z]+/g, "-")}`;
              return (
                <section key={group} aria-labelledby={id}>
                  <h2 id={id} className="font-heading text-2xl leading-none font-medium tracking-[-0.02em] text-primary">
                    {group}
                  </h2>
                  <ul className="mt-4 grid">
                    {items.map((c) => (
                      <li key={c.name}>
                        <Link
                          href={`/services/${c.service}`}
                          className="group/link flex min-h-11 items-center justify-between gap-3 border-b border-primary/10 py-2 text-[15px] leading-[1.4] text-ink/80 transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                        >
                          {c.name}
                          <ArrowRight
                            aria-hidden
                            strokeWidth={1.5}
                            className="size-4 shrink-0 text-primary/50 transition-transform duration-200 ease-out group-hover/link:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/link:translate-x-0"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      </section>
      <Cta />
    </main>
  );
}

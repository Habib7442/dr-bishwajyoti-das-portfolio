import { Suspense } from "react";
import { Cta } from "@/components/sections/Cta";
import { serviceRows } from "@/components/sections/Services";
import { ServicesFilterable, ServicesGrid } from "@/components/sections/ServicesExplorer";
import { HubLinks } from "@/components/sections/ServiceHub";
import { WhoWeHelp } from "@/components/sections/WhoWeHelp";
import { pages, servicesIntro } from "@/data/site";
import { pageMetadata } from "@/lib/seo";
import { buildServicesHelp } from "@/lib/services-help";

const page = pages.services;

export const metadata = pageMetadata({ title: page.title, description: page.description, path: "/services" });

export default function ServicesPage() {
  const rows = serviceRows();
  const help = buildServicesHelp();
  const grid = { rows, help, filterLabel: page.filterLabel };

  return (
    <main>
      <section aria-labelledby="services-page-title" className="bg-base pt-36 pb-20 md:pb-24">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-16">
          <p className="flex items-center gap-3 text-xs font-medium tracking-[0.08em] text-primary uppercase">
            <span aria-hidden className="h-px w-6 bg-primary" />
            {page.eyebrow}
          </p>
          <h1
            id="services-page-title"
            className="mt-6 font-heading text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-medium tracking-[-0.03em] text-primary"
          >
            {page.heading}
          </h1>
          <p className="mt-6 max-w-[46ch] text-[15px] leading-[1.65] text-ink/75">{servicesIntro}</p>
          <HubLinks />

          {/* ?type=… is read on the client; the prerendered fallback lists every service (good for SEO and no-JS) */}
          <Suspense fallback={<ServicesGrid {...grid} />}>
            <ServicesFilterable {...grid} />
          </Suspense>
        </div>
      </section>
      <WhoWeHelp />
      <Cta />
    </main>
  );
}

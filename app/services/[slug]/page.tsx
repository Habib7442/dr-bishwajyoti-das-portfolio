import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Cta } from "@/components/sections/Cta";
import { serviceRows } from "@/components/sections/Services";
import { Fallback } from "@/components/sections/ServicesMotion";
import { ScopeViewPoster } from "@/components/ScopeViewPoster";
import { scopeViewsFor } from "@/data/scopeViews";
import { services, shortName } from "@/data/services";
import { buildServiceJsonLd, jsonLdString, pageMetadata } from "@/lib/seo";
import { bookingPageHref } from "@/lib/scroll-to-booking";

// One static page per service (Cache Components needs at least one param here; the list is never empty).
export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const s = services.find((x) => x.slug === slug);
  if (!s) return {};
  // add the doctor + city when it still fits a search snippet (~155 chars)
  const tail = " Dr. Biswajyoti Das, ENT specialist in Silchar.";
  const description = s.short.length + tail.length <= 155 ? s.short + tail : s.short;
  return pageMetadata({ title: `${s.title} in Silchar`, description, path: `/services/${s.slug}` });
}

const h2 = "font-heading text-[clamp(2rem,4vw,3rem)] leading-none font-medium tracking-[-0.03em] text-primary";

/** Service detail: hero (title, short, book, image), intro, signs + visit, scope posters, related services, CTA */
export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const index = services.findIndex((x) => x.slug === slug);
  if (index < 0) notFound();
  const s = serviceRows()[index];
  const related = s.related.map((slug) => services.find((x) => x.slug === slug)).filter((x) => x !== undefined);
  const signsTitle = s.kind === "procedure" ? "When it's needed" : "When to see an ENT doctor";

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(buildServiceJsonLd(s)) }} />
      <article aria-labelledby="service-title" className="bg-base pt-36 pb-24">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-16">
          <Link href="/services" className="inline-flex h-11 items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
            All services
          </Link>
          <div className="mt-6 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1
                id="service-title"
                className="font-heading text-[clamp(2.5rem,5.5vw,4.25rem)] leading-none font-medium tracking-[-0.03em] text-primary"
              >
                {s.title}
              </h1>
              <p className="mt-6 max-w-[46ch] text-base leading-[1.7] text-ink/80">{s.short}</p>
              <Link
                href={bookingPageHref(s.problem)}
                className="mt-8 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2 text-[13px] font-medium text-white transition duration-200 ease-out hover:-translate-y-px hover:bg-primary-dark motion-reduce:hover:translate-y-0"
              >
                Book for {shortName(s)}
              </Link>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] lg:col-span-6">
              {s.hasImage ? (
                <Image src={s.image} alt={s.imageAlt} fill preload sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
              ) : (
                <Fallback s={s} index={index} />
              )}
            </div>
          </div>
          <section aria-label={`About ${s.title}`} className="mt-24 max-w-[65ch]">
            {s.intro.map((para, i) => (
              <p key={i} className="mt-4 text-base leading-[1.7] text-ink/80 first:mt-0">
                {para}
              </p>
            ))}
          </section>

          <div className="mt-24 grid grid-cols-1 gap-12 lg:grid-cols-12">
            <section aria-labelledby="signs-title" className="lg:col-span-6">
              <h2 id="signs-title" className={h2}>
                {signsTitle}
              </h2>
              <ul className="mt-8 flex flex-col gap-3">
                {s.signs.map((item, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-[1.65] text-ink/80">
                    <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="visit-title" className="lg:col-span-6">
              <h2 id="visit-title" className={h2}>
                What happens at your visit
              </h2>
              <ol className="mt-8 flex flex-col gap-4">
                {s.visit.map((step, i) => (
                  <li key={i} className="flex items-start gap-4 text-[15px] leading-[1.65] text-ink/80">
                    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-medium text-white">
                      {i + 1}
                    </span>
                    <span className="pt-1">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {scopeViewsFor(s.slug).map((v) => (
            <div key={v.slug} className="mt-24">
              <ScopeViewPoster view={v} compact />
            </div>
          ))}

          {related.length > 0 && (
            <nav aria-labelledby="related-title" className="mt-24">
              <h2 id="related-title" className={h2}>
                Related services
              </h2>
              <ul className="mt-8 flex flex-wrap gap-3">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/services/${r.slug}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/20 px-6 py-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                      {r.title}
                      <ArrowRight aria-hidden className="size-4" strokeWidth={1.5} />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </article>
      <Cta />
    </main>
  );
}

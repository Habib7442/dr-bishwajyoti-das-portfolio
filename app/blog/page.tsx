import { ArticleCard, ComingSoonCard } from "@/components/ArticleCard";
import { Cta } from "@/components/sections/Cta";
import { WhatsApp } from "@/components/icons/WhatsApp";
import { comingSoon, posts } from "@/data/posts";
import { pages, site } from "@/data/site";
import { pageMetadata } from "@/lib/seo";
import { whatsappUrl } from "@/lib/site-helpers";

const page = pages.blog;

export const metadata = pageMetadata({ title: page.title, description: posts.length ? page.description : page.descriptionEmpty, path: "/blog" });

const grid = "mt-12 grid grid-cols-1 gap-6 md:mt-16 md:grid-cols-2 lg:grid-cols-3";

/** /blog: published articles (from the admin panel), then the planned topics marked "Coming soon" */
export default function BlogPage() {
  const ask = whatsappUrl(page.askMessage) ?? site.onlineBooking;

  return (
    <main>
      <section aria-labelledby="blog-title" className="bg-base pt-36 pb-24">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-16">
          <p className="flex items-center gap-3 text-xs font-medium tracking-[0.08em] text-primary uppercase">
            <span aria-hidden className="h-px w-6 bg-primary" />
            {page.eyebrow}
          </p>
          <h1 id="blog-title" className="mt-6 font-heading text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-medium tracking-[-0.03em] text-primary">
            {page.heading}
          </h1>
          <p className="mt-6 max-w-[46ch] text-[15px] leading-[1.65] text-ink/75">{posts.length ? page.intro : page.introEmpty}</p>

          {posts.length > 0 && (
            <ul className={grid}>
              {posts.map((p) => (
                <li key={p.slug}>
                  <ArticleCard post={p} />
                </li>
              ))}
            </ul>
          )}

          {/* planned topics; the heading is only needed once there are real articles above */}
          {posts.length > 0 && comingSoon.length > 0 && (
            <h2 className="mt-24 font-heading text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15] font-medium tracking-[-0.01em] text-primary">
              {page.comingSoon}
            </h2>
          )}
          {comingSoon.length > 0 && (
            <ul className={posts.length > 0 ? "mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" : grid}>
              {comingSoon.map((p) => (
                <li key={p.slug}>
                  <ComingSoonCard post={p} headingAs={posts.length > 0 ? "h3" : "h2"} />
                </li>
              ))}
            </ul>
          )}

          {/* question prompt */}
          <div className="mt-12 flex flex-col gap-6 rounded-[28px] bg-primary p-8 md:flex-row md:items-center md:justify-between md:p-12">
            <div>
              <h2 className="font-heading text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15] font-medium tracking-[-0.01em] text-white">{page.askTitle}</h2>
              <p className="mt-2 max-w-[48ch] text-[15px] leading-[1.65] text-white/75">{page.askText}</p>
            </div>
            <a
              href={ask}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-accent px-6 text-[13px] font-medium text-primary transition-colors hover:bg-accent-dark focus-visible:outline-accent md:self-auto [&_svg]:size-4"
            >
              <WhatsApp aria-hidden />
              {page.askLabel}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </section>
      <Cta />
    </main>
  );
}

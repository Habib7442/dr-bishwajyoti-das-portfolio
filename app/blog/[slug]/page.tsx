import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleCard } from "@/components/ArticleCard";
import { Cta } from "@/components/sections/Cta";
import { formatPostDate, morePosts, posts, postService } from "@/data/posts";
import { footer, pages, site } from "@/data/site";
import { buildPostJsonLd, jsonLdString, pageMetadata } from "@/lib/seo";
import { isTodo } from "@/lib/site-helpers";

const page = pages.blog;

// With Cache Components an empty list is a build error, and there may be no article yet (or the only one was
// removed). The placeholder has no article, so it renders the 404; it is never linked or in the sitemap.
export function generateStaticParams() {
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const p = posts.find((x) => x.slug === slug);
  if (!p) return {};
  return pageMetadata({
    title: p.title,
    description: p.excerpt,
    path: `/blog/${p.slug}`,
    image: p.cover ?? undefined,
    article: { publishedTime: p.publishedAt, modifiedTime: p.contentUpdatedAt },
  });
}

const h2 = "font-heading text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15] font-medium tracking-[-0.01em] text-primary";

/** /blog/[slug]: one article written in the admin panel */
export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const p = posts.find((x) => x.slug === slug);
  if (!p) notFound();
  const service = postService(p);
  const more = morePosts(p);
  const published = formatPostDate(p.publishedAt);
  const updated = formatPostDate(p.contentUpdatedAt);

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(buildPostJsonLd(p)) }} />
      <div className="bg-base pt-36 pb-24">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-16">
          <article aria-labelledby="article-title">
            {/* cover first, then the text: both centred, the cover a little wider */}
            <div className={`mx-auto ${p.cover ? "max-w-[880px]" : "max-w-[65ch]"}`}>
              <Link href="/blog" className="inline-flex h-11 items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
                <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
                {page.backLabel}
              </Link>
              {p.cover && (
                <div className="relative mt-4 aspect-[16/10] w-full overflow-hidden rounded-[28px]">
                  <Image src={p.cover.url} alt={p.cover.alt} fill preload sizes="(min-width: 928px) 880px, 100vw" className="object-cover" />
                </div>
              )}
            </div>
            <div className={`mx-auto max-w-[65ch] ${p.cover ? "mt-12" : "mt-6"}`}>
              <header>
                <p className="text-xs font-medium tracking-[0.08em] text-ink/60 uppercase">{p.topic}</p>
                <h1
                  id="article-title"
                  className="mt-4 font-heading text-[clamp(2.5rem,4.5vw,3.25rem)] leading-[1.05] font-medium tracking-[-0.03em] break-words text-primary"
                >
                  {p.title}
                </h1>
                <p className="mt-6 text-base leading-[1.7] text-ink/80">{p.excerpt}</p>
                <p className="mt-6 text-xs leading-normal text-ink/70">
                  By{" "}
                  <Link href="/about" className="font-medium text-primary underline underline-offset-4">
                    {site.name}
                  </Link>
                  {!isTodo(site.qualifications) && `, ${site.qualifications}`} · <time dateTime={p.publishedAt}>{published}</time>
                  {updated !== published && (
                    <>
                      {" "}
                      · {page.updatedLabel} <time dateTime={p.contentUpdatedAt}>{updated}</time>
                    </>
                  )}
                </p>
              </header>
            </div>

            <div className="mx-auto mt-12 max-w-[65ch]">
              <ArticleBody body={p.body} />

              {p.sources.length > 0 && (
                <section aria-labelledby="sources-title" className="mt-12">
                  <h2 id="sources-title" className="text-xs font-medium tracking-[0.08em] text-ink/60 uppercase">
                    {page.sourcesTitle}
                  </h2>
                  <ul className="mt-4 flex flex-col gap-2 text-sm leading-[1.6]">
                    {p.sources.map((s) => (
                      <li key={s.url} className="break-words">
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
                          {s.name}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {service && (
                <Link
                  href={`/services/${service.slug}`}
                  className="mt-12 inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/20 px-6 py-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary/5"
                >
                  {page.serviceLabel} {service.title}
                  <ArrowRight aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />
                </Link>
              )}

              <p className="mt-12 border-t border-primary/15 pt-6 text-xs leading-[1.6] text-ink/70">{footer.disclaimer}</p>
            </div>
          </article>

          {more.length > 0 && (
            <section aria-labelledby="more-title" className="mt-24">
              <h2 id="more-title" className={h2}>
                {page.moreTitle}
              </h2>
              <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {more.map((m) => (
                  <li key={m.slug}>
                    <ArticleCard post={m} headingAs="h3" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <Cta />
    </main>
  );
}

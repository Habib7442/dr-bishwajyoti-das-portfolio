import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Baby, Clock, Ear, Flower2, Mic, Wind, type LucideIcon } from "lucide-react";
import { formatPostDate, type Post } from "@/data/posts";
import { pages, type BlogTopic } from "@/data/site";

const topicIcon: Record<BlogTopic, LucideIcon> = { Ear, Nose: Wind, Throat: Mic, Allergy: Flower2, Children: Baby };
// cool tints only (literal classes so Tailwind generates them)
const topicBg: Record<BlogTopic, string> = {
  Ear: "bg-tint-1",
  Nose: "bg-section",
  Throat: "bg-tint-3",
  Allergy: "bg-soft",
  Children: "bg-tint-1",
};

function TopicIcon({ topic }: { topic: BlogTopic }) {
  const Icon = topicIcon[topic];
  return (
    <span className={`grid size-12 place-items-center rounded-2xl text-primary ${topicBg[topic]}`}>
      <Icon aria-hidden className="size-6" strokeWidth={1.5} />
    </span>
  );
}

const titleClass = "mt-2 font-heading text-[22px] leading-[1.2] font-medium tracking-[-0.01em] text-primary";

/** A planned topic on /blog: not a link, marked "Coming soon" */
export function ComingSoonCard({ post: p, headingAs: H = "h2" }: { post: { slug: string; topic: BlogTopic; title: string; excerpt: string }; headingAs?: "h2" | "h3" }) {
  return (
    <article aria-labelledby={`post-${p.slug}`} className="flex h-full flex-col rounded-[28px] bg-white p-6 md:p-8">
      <div className="flex items-center justify-between gap-4">
        <TopicIcon topic={p.topic} />
        <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-primary/15 px-3 text-[11px] font-medium tracking-[0.04em] text-primary/70 uppercase">
          <Clock aria-hidden className="size-3.5" strokeWidth={1.5} />
          {pages.blog.comingSoon}
        </span>
      </div>
      <p className="mt-6 text-xs font-medium tracking-[0.08em] text-ink/60 uppercase">{p.topic}</p>
      <H id={`post-${p.slug}`} className={titleClass}>
        {p.title}
      </H>
      <p className="mt-3 text-[15px] leading-[1.65] text-ink/75">{p.excerpt}</p>
    </article>
  );
}

/** A published article: cover photo (or the topic icon), and the whole card is one link */
export function ArticleCard({ post: p, headingAs: H = "h2" }: { post: Post; headingAs?: "h2" | "h3" }) {
  return (
    <article
      aria-labelledby={`post-${p.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white focus-within:ring-2 focus-within:ring-primary"
    >
      {p.cover && (
        <div className="relative aspect-[16/10] w-full">
          <Image src={p.cover.url} alt={p.cover.alt} fill sizes="(min-width: 1024px) 350px, (min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6 md:p-8">
        {!p.cover && (
          <div className="mb-6">
            <TopicIcon topic={p.topic} />
          </div>
        )}
        <p className="text-xs font-medium tracking-[0.08em] text-ink/60 uppercase">{p.topic}</p>
        <H id={`post-${p.slug}`} className={`${titleClass} break-words`}>
          <Link href={`/blog/${p.slug}`} className="outline-none after:absolute after:inset-0">
            {p.title}
          </Link>
        </H>
        <p className="mt-3 text-[15px] leading-[1.65] text-ink/75">{p.excerpt}</p>
        <p className="mt-auto flex items-center justify-between gap-4 pt-6 text-xs text-ink/70">
          <time dateTime={p.publishedAt}>{formatPostDate(p.publishedAt)}</time>
          <ArrowRight aria-hidden className="size-4 text-primary transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" strokeWidth={1.5} />
        </p>
      </div>
    </article>
  );
}

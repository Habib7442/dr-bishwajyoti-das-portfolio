import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { Post } from "@/data/posts";
import type { ArticlePhoto } from "@/lib/content-schema";

const link = "font-medium text-primary underline underline-offset-4 hover:decoration-2";
const list = "mt-4 flex flex-col gap-2 pl-6 text-base leading-[1.7] text-ink/80 marker:text-primary [&_ol]:mt-2 [&_ul]:mt-2";

// only the formats lib/content-schema.ts lets through
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="mt-4 text-base leading-[1.7] text-ink/80">{children}</p>,
    h2: ({ children }) => (
      <h2 className="mt-12 font-heading text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15] font-medium tracking-[-0.01em] text-primary">{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className="mt-8 font-heading text-[20px] leading-[1.2] font-medium tracking-[-0.01em] text-primary md:text-[22px]">{children}</h3>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className={`list-disc ${list}`}>{children}</ul>,
    number: ({ children }) => <ol className={`list-decimal ${list}`}>{children}</ol>,
  },
  listItem: ({ children }) => <li>{children}</li>,
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
    link: ({ value, children }: { value?: { href?: string }; children: ReactNode }) => {
      const href = value?.href ?? "/";
      return href.startsWith("/") ? (
        <Link href={href} className={link}>
          {children}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
          {children}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      );
    },
  },
  types: {
    photo: ({ value }: { value: ArticlePhoto }) => (
      <Image
        src={value.url}
        alt={value.alt}
        width={value.width}
        height={value.height}
        sizes="(min-width: 768px) 65ch, 100vw"
        className="my-8 h-auto w-full rounded-3xl"
      />
    ),
  },
};

/** The text of an article. The first block has no top margin. */
export function ArticleBody({ body }: { body: Post["body"] }) {
  return (
    <div className="break-words [&>*:first-child]:mt-0">
      <PortableText value={body} components={components} />
    </div>
  );
}

/**
 * Articles written in the admin panel. `scripts/pull-content.ts` copies the published ones into
 * data/generated/posts.json before every build (newest first). Don't edit them here or in the JSON.
 */

import type { ContentPost } from "@/lib/content-schema";
import { services, upcomingPosts } from "./site";
import snapshot from "./generated/posts.json";

export type Post = ContentPost;

// checked by scripts/pull-content.ts; "unknown" because the JSON's inferred type changes with its content
export const posts = snapshot as unknown as Post[];

/** Planned topics that have no published article with the same web address yet */
export const comingSoon = upcomingPosts.filter((u) => !posts.some((p) => p.slug === u.slug));

export const postService = (post: Post) => services.find((s) => s.slug === post.service);

/** Up to `count` other articles: same topic first, then the newest */
export function morePosts(post: Post, count = 3) {
  const others = posts.filter((p) => p.slug !== post.slug);
  return [...others.filter((p) => p.topic === post.topic), ...others.filter((p) => p.topic !== post.topic)].slice(0, count);
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" });

/** "2026-12-15T…Z" → "15 December 2026" */
export const formatPostDate = (iso: string) => dateFormat.format(new Date(iso));

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const WORD_STAGGER = 0.08;
const WORD_START = 0.2;
const WORD_DURATION = 0.8;

/*
 * The hero's load animations run in CSS (.hero-rise / .hero-zoom / .hero-bar in app/globals.css), not Motion:
 * they start with the first paint of the prerendered HTML, so slow phones don't look at an empty hero while
 * JavaScript loads (Lighthouse Speed Index). Server components, no JS. Reduced motion is handled in the CSS.
 */
type Vars = CSSProperties & { "--delay"?: string; "--dur"?: string; "--rise"?: string };
const vars = (delay: number, duration?: number, rise?: string): Vars => ({
  "--delay": `${delay}s`,
  ...(duration !== undefined && { "--dur": `${duration}s` }),
  ...(rise !== undefined && { "--rise": rise }),
});

/** Background layer: gentle zoom 1.03 → 1 over 1.2s (no fade, so the image counts for LCP at once) */
export function HeroBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden className="hero-zoom absolute inset-0 -z-20">
      {children}
    </div>
  );
}

/** Generic fade-up with explicit delay (load sequence, not scroll) */
export function FadeIn({
  children,
  delay = 0,
  y = 16,
  duration = 0.7,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  duration?: number;
  className?: string;
}) {
  return (
    <div className={cn("hero-rise", className)} style={vars(delay, duration, `${y}px`)}>
      {children}
    </div>
  );
}

/** H1: words slide up (stagger 0.08s); the highlighted word gets an accent bar sweep after the last word */
export function HeroHeadline({ lines, highlight }: { lines: string[]; highlight: string }) {
  const words = lines.map((l) => l.split(" "));
  const total = words.flat().length;
  const highlightDelay = WORD_START + (total - 1) * WORD_STAGGER + WORD_DURATION * 0.6;
  let i = 0;

  return (
    <h1 className="font-heading text-[clamp(2.75rem,6.5vw,5.5rem)] leading-[0.95] font-medium tracking-[-0.04em] text-primary">
      {words.map((line, li) => (
        <span key={li} className="block">
          {line.map((word, wi) => {
            const delay = WORD_START + i++ * WORD_STAGGER;
            const isHighlight = word === highlight;
            return (
              <span key={wi}>
                <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
                  <span
                    className={cn("hero-rise inline-block", isHighlight && "relative isolate z-0")}
                    style={vars(delay, WORD_DURATION, "100%")}
                  >
                    {word}
                    {isHighlight && (
                      // same bar as components/ui/highlighter.tsx, animated in CSS
                      <span
                        aria-hidden
                        className="hero-bar absolute inset-x-[-0.05em] bottom-[0.08em] -z-10 h-[0.38em] origin-left -skew-x-2 rounded-sm bg-accent-light"
                        style={vars(highlightDelay)}
                      />
                    )}
                  </span>
                </span>
                {wi < line.length - 1 && " "}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

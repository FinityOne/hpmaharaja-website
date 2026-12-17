import type { Chapter } from "@/lib/marriage";

/**
 * The story told down a vertical rail — one chapter per step, each marked
 * with a phase rather than a year.
 *
 * A server component on purpose: the whole narrative is in the HTML, which
 * is the part of this page that has to read well without JavaScript. The
 * only motion is the shared `.reveal` fade, which `RevealOnScroll` drives
 * sitewide and which stills itself under `prefers-reduced-motion`.
 */
export default function StoryTimeline({ chapters }: { chapters: Chapter[] }) {
  return (
    <ol className="mp-story">
      {chapters.map((chapter) => (
        <li key={chapter.title} className="mp-story-step reveal">
          <span className="mp-story-dot" aria-hidden="true" />
          <p className="mp-story-marker">{chapter.marker}</p>
          <h3 className="mp-story-title">{chapter.title}</h3>
          <p className="mp-story-body">{chapter.body}</p>
        </li>
      ))}
    </ol>
  );
}

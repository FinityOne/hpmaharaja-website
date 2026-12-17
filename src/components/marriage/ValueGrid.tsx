import type { Value } from "@/lib/marriage";

/**
 * Line icons keyed by `Value.icon`, drawn at text weight so they read as
 * punctuation beside the heading rather than as decoration competing with
 * it. Stroked, never filled — same family as `HobbyGrid`'s set.
 */
const ICONS: Record<string, React.ReactNode> = {
  lotus: (
    <>
      <path d="M12 4c1.8 2 2.6 4 2.6 6.4 0 1.6-.9 3.1-2.6 4.6-1.7-1.5-2.6-3-2.6-4.6C9.4 8 10.2 6 12 4z" />
      <path d="M12 15c-2.6 1.6-5.3 1.4-8-.6 1.3-2.4 3.2-3.5 5.6-3.3M12 15c2.6 1.6 5.3 1.4 8-.6-1.3-2.4-3.2-3.5-5.6-3.3" />
      <path d="M4 14.4C5.4 18 8.1 19.8 12 19.8s6.6-1.8 8-5.4" />
    </>
  ),
  bowl: (
    <>
      <path d="M3 11h18a9 9 0 01-18 0z" />
      <path d="M8 8c0-1.5 1-2 1-3M12 7.5c0-1.5 1-2 1-3M16 8c0-1.5 1-2 1-3" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.5L12 4l8 6.5V20H4v-9.5z" />
      <path d="M9.5 20v-5h5v5" />
    </>
  ),
  diya: (
    <>
      <path d="M12 4c.9 1.2 1.3 2.2 1.3 3.1 0 1-.6 1.8-1.3 2.6-.7-.8-1.3-1.6-1.3-2.6 0-.9.4-1.9 1.3-3.1z" />
      <path d="M4.5 14.5h15c-.8 3-3.8 4.8-7.5 4.8s-6.7-1.8-7.5-4.8z" />
      <path d="M12 12.2v2.3" />
    </>
  ),
  spark: (
    <>
      <path d="M13 3l-7 10h5l-1 8 7-10h-5l1-8z" />
    </>
  ),
  pulse: (
    <>
      <path d="M3 12.5h4l2-5 3 10 2.5-6 1.5 3h5" />
    </>
  ),
  plane: <path d="M3 13l18-7-7 18-2.5-7.5L3 13z" />,
};

/**
 * The values section: seven cards, each a plain sentence about how the life
 * actually runs. Server-rendered — there is nothing here to interact with,
 * and the whole point is that a crawler or a parent reading with JavaScript
 * off still gets every word.
 */
export default function ValueGrid({ values }: { values: Value[] }) {
  return (
    <ul className="mp-values">
      {values.map((value) => (
        <li key={value.title} className="mp-value reveal">
          <span className="mp-value-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {ICONS[value.icon]}
            </svg>
          </span>
          <h3 className="mp-value-title">{value.title}</h3>
          <p className="mp-value-body">{value.body}</p>
        </li>
      ))}
    </ul>
  );
}

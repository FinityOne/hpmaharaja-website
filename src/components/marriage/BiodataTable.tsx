import type { BiodataRow } from "@/lib/marriage";

/**
 * The biodata as a definition list rather than a `<table>`: these are
 * label/value pairs, not a grid of data, and a screen reader reading
 * "Diet — pure vegetarian" is the behaviour wanted here.
 *
 * `tone="private"` is used on the invite-gated page, where the withheld
 * rows render; it only changes the styling, never what is passed in. What
 * is public and what is not is decided in `src/lib/marriage.ts`, so there
 * is exactly one place to look.
 */
export default function BiodataTable({
  rows,
  tone = "public",
}: {
  rows: BiodataRow[];
  tone?: "public" | "private";
}) {
  return (
    <dl className={`mp-biodata${tone === "private" ? " is-private" : ""}`}>
      {rows.map((row) => (
        <div key={row.label} className="mp-biodata-row">
          <dt className="mp-biodata-label">{row.label}</dt>
          <dd className="mp-biodata-value">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

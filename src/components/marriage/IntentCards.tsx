import { PUBLIC_CONTACT, type ConnectIntent } from "@/lib/marriage";

/**
 * The four ways in: express interest, ask for the detailed biodata, write a
 * proper message, or book a first conversation.
 *
 * Each card is one link with a pre-filled message, because an empty text
 * box is the most common reason a message never gets sent. Nothing is
 * posted anywhere by this page — every action hands off to her own mail or
 * messages app, where she decides whether to send it.
 *
 * The `slots` channel is the odd one out: it scrolls to the picker further
 * down the same section rather than opening an app, so it is an in-page
 * anchor and is passed through as one.
 */
export default function IntentCards({
  intents,
  slotsHref = "#slots",
}: {
  intents: ConnectIntent[];
  slotsHref?: string;
}) {
  const hrefFor = (intent: ConnectIntent) => {
    if (intent.channel === "slots") return slotsHref;

    if (intent.channel === "sms") {
      /* `?&body=` is the form that works on both iOS and Android — iOS
         treats the lone `?` as the separator and Android wants a query, so
         the pair satisfies both. The same shape is used in SlotPicker. */
      return intent.body
        ? `${PUBLIC_CONTACT.smsHref}?&body=${encodeURIComponent(intent.body)}`
        : PUBLIC_CONTACT.smsHref;
    }

    const params = [
      intent.subject ? `subject=${encodeURIComponent(intent.subject)}` : "",
      intent.body ? `body=${encodeURIComponent(intent.body)}` : "",
    ].filter(Boolean);

    return `mailto:${PUBLIC_CONTACT.email}${params.length ? `?${params.join("&")}` : ""}`;
  };

  return (
    <ul className="mp-intents">
      {intents.map((intent) => (
        <li key={intent.id} className="mp-intent reveal">
          <h3 className="mp-intent-title">{intent.title}</h3>
          <p className="mp-intent-line">{intent.line}</p>
          <a className="mp-intent-cta" href={hrefFor(intent)}>
            {intent.cta}
            <span aria-hidden="true">&rarr;</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

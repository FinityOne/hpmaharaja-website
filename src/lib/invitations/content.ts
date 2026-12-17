/**
 * Everything the invitation pages say.
 *
 * EDITING NOTE
 * ------------
 * Same rule as src/lib/marriage.ts: the pages render these strings and need no
 * changes to reword anything. The reader is one woman on a phone, who has been
 * sent a link by someone she trusts and is deciding in about four seconds
 * whether this is worth her evening. Write for her.
 *
 * Nothing here repeats the biodata. The invitation is a door, and the profile
 * at /marriage is the house — every fact about Heran lives there, once.
 */

/* --------------------------------------------------------- landing page */

export const INVITE_EYEBROW = "A personal invitation";

/** "Hey, Priya." — the name is appended by the page when the link carries one. */
export const INVITE_GREETING = "Hey";

/** Used when the invitation was created without a name. */
export const INVITE_GREETING_ANON = "Hello.";

export const INVITE_HEADLINE = "Some connections are worth exploring.";

export const INVITE_LEDE =
  "I wanted to introduce myself in a more meaningful way and share a little about who I am, what I value and the future I hope to build.";

/**
 * The "what is this" paragraph. It answers the three questions she is actually
 * asking — who sent this, why me, and what happens if I click — because a link
 * from a stranger that explains itself is the difference between curiosity and
 * a block.
 */
export const INVITE_EXPLAINER_HEADING = "What this is";

export const INVITE_EXPLAINER = [
  "This is a private page, made for one person. It isn't a profile on a site, there's no account to make, and nothing you do here is tracked or shared.",
  "If you'd like to know more, there's a longer page about me — my work, my family, what I'm looking for, and an honest list of who I'm not right for. Read as much or as little of it as you want.",
  "And if you'd rather not take it further, simply close the tab. No follow-up, no hard feelings.",
] as const;

export const INVITE_PROFILE_CTA = "Read more about me";
export const INVITE_PROFILE_NOTE = "The long version — about ten minutes.";

export const INVITE_CONNECT_CTA = "I'd like to connect";
export const INVITE_CONNECT_NOTE = "Tell me how to reach you. That's all it is.";

export const INVITE_BIODATA_CTA = "View the private biodata";
export const INVITE_BIODATA_NOTE =
  "The formal one, for you and your parents. Shared privately with you — it isn't public and isn't indexed.";

/** Shown when the referring person was recorded. */
export function invitePreamble(referredBy: string): string {
  return `${referredBy} suggested I get in touch.`;
}

/* ------------------------------------------------------------ dead links */

/**
 * One wording for expired, revoked and never-existed alike.
 *
 * Deliberately identical: telling the difference apart is exactly what
 * somebody guessing tokens wants, and the one person with a genuine dead link
 * is better served by "ask me for a new one" than by a status code.
 */
export const INVITE_CLOSED_HEADING = "This link isn't open any more.";

export const INVITE_CLOSED_BODY =
  "Invitations are personal and they don't stay open forever. If this was meant for you and you'd still like to read it, ask me for a fresh link and I'll send one over.";

/* -------------------------------------------------------- connect form */

export const CONNECT_EYEBROW = "Starting a conversation";

export const CONNECT_HEADING = "Tell me how to reach you.";

export const CONNECT_LEDE =
  "No questionnaire, no compatibility test, nothing you have to prove. Your name and a way to reach you is genuinely enough — the rest is only if you feel like it.";

export const CONNECT_FIELDS = {
  firstNameLabel: "Your first name",
  firstNamePlaceholder: "Priya",
  methodLabel: "How should I reach you?",
  contactLabel: "Where do I reach you?",
  locationLabel: "Roughly where are you?",
  locationPlaceholder: "Dallas, TX — city is plenty",
  locationNote: "A city is all I need, and all you should give a stranger.",
  introLabel: "Anything you'd like me to know",
  introPlaceholder: "Optional — a line or two is plenty",
  timeLabel: "A good time to talk",
  timePlaceholder: "Optional — evenings, weekends, after 7pm",
  consentLabel: "Yes, you can contact me about this.",
  consentNote:
    "Only Heran sees this. It isn't shared with anyone, added to any list, or used for anything but replying to you.",
} as const;

export const CONNECT_SUBMIT = "Send this to Heran";
export const CONNECT_SUBMITTING = "Sending…";

export const CONNECT_PRIVACY_HEADING = "What happens to this";

export const CONNECT_PRIVACY = [
  "It goes to Heran and nowhere else. He gets a note saying you've written; your contact details stay on a private page only he can open.",
  "You can take it back at any time with the link on the next screen — that deletes your details, and nobody has to have an awkward conversation about it.",
] as const;

/* ------------------------------------------------------------ confirmed */

export const CONNECT_DONE_HEADING = "That's with him.";

export function connectDoneBody(firstName: string): string {
  return `Thank you, ${firstName}. Heran has been told you'd like to connect, and he'll reach out the way you asked. He answers his own messages, so it'll be him.`;
}

export const CONNECT_DONE_WITHDRAW_HEADING = "Changed your mind?";

export const CONNECT_DONE_WITHDRAW =
  "This link withdraws your interest and removes your details. It works for as long as they're held — keep it if you'd like the option, or don't, and nothing happens.";

export const CONNECT_WITHDRAW_BUTTON = "Withdraw my interest";

export const CONNECT_WITHDRAWN_HEADING = "Withdrawn.";

export const CONNECT_WITHDRAWN_BODY =
  "Your details have been removed and Heran won't be getting in touch. No explanation needed, and none recorded. Wishing you every happiness.";

export const CONNECT_WITHDRAW_MISSING_HEADING = "Nothing to withdraw.";

export const CONNECT_WITHDRAW_MISSING_BODY =
  "This link has already been used, or there's nothing held against it any more. Either way, there is nothing of yours left here.";

/* ------------------------------------------------------------- biodata */

export const BIODATA_EYEBROW = "Shared privately";

export const BIODATA_HEADING = "The formal biodata.";

export const BIODATA_LEDE =
  "The version for your parents — the facts, set out plainly, on one page. It isn't public, it isn't indexed by search engines, and the link stops working when the invitation does.";

export const BIODATA_PRINT_NOTE =
  "Printing it is fine. Sharing it within your family is fine. I'd only ask that it doesn't go further than that.";

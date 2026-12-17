import { INTRO_VIDEO } from "@/lib/marriage";

/**
 * The optional personal introduction video.
 *
 * It renders nothing at all until there is a real film to play: no
 * placeholder, no empty frame, no "coming soon". `INTRO_VIDEO.src` being
 * empty is the off switch, and the section's heading lives in here too, so
 * the page never prints a heading over nothing.
 *
 * When it is switched on:
 * - `preload="none"` plus a poster frame means the section costs one still
 *   image until she actually presses play;
 * - `controls` is the browser's own, which is keyboard-operable and
 *   screen-reader-labelled for free, and needs no JavaScript from us — this
 *   stays a server component;
 * - the WebVTT caption track is rendered whenever `captions` is set, with
 *   `default`, so captions are on from the first frame rather than hidden
 *   behind a menu.
 */
export default function IntroVideo() {
  const { src, poster, captions, heading, line } = INTRO_VIDEO;

  if (!src) return null;

  return (
    <section id="video" className="mp-section mp-section-cream">
      <div className="mp-wrap mp-wrap-narrow">
        <header className="mp-head reveal">
          <p className="mp-eyebrow">A minute with me</p>
          <h2 className="mp-h2">{heading}</h2>
          <p className="mp-lede">{line}</p>
        </header>

        <figure className="mp-video reveal">
          <video
            className="mp-video-el"
            controls
            preload="none"
            playsInline
            poster={poster || undefined}
          >
            <source src={src} type="video/mp4" />
            {captions ? (
              <track kind="captions" src={captions} srcLang="en" label="English" default />
            ) : null}
            Your browser can&rsquo;t play this video.
          </video>
        </figure>
      </div>
    </section>
  );
}

import Link from "next/link";
import Countdown from "@/components/Countdown";
import ContactForm from "@/components/ContactForm";
import ImagePlaceholder from "@/components/ImagePlaceholder";
import StoryTimeline from "@/components/StoryTimeline";

const story: [string, string][] = [
  ["2016 - Druk Odyssey", "Our story began with Druk Odyssey, the first organized group ride, initiated by Leksol, Bhutan's Royal Enfield dealer. Until then, motorcycles were simply a way to get around. That ride awakened the true spirit of brotherhood and the joy of riding together."],
  ["Panbang Ride", "Our first ride was followed by a trip to Panbang in eastern Bhutan with over 20 fellow riders."],
  ["North East Riders Meet", "We ventured beyond our borders to the North East Riders Meet (NERM) in Pasighat, Arunachal Pradesh, India, experiencing the richness of riding culture and the bonds forged on the road."],
  ["2018 - The Club is Born", "Fuelled by passion, 23 riders from diverse backgrounds came together to establish a motorcycle club - the fourth motorcycle club in Bhutan. Since then we have ridden across Bhutan and into neighbouring states of India and Nepal."],
  ["2025 - A New Chapter", "Band of Brothers Motorcycle Club was founded in Thimphu, riding with a cause - charity rides, community service, four chapters across Bhutan, and now the first Bhutan Riders Meet."],
];
const values = [
  ["Brotherhood", "A supportive, inclusive community where every member is valued."],
  ["Adventure & exploration", "Discovering new horizons and building lasting bonds on the road."],
  ["Respect for nature", "Environmental awareness and care for the places we ride."],
  ["Service & compassion", "Responding to community needs with empathy and generosity."],
];
const valueIcons = [
  <><circle cx="12" cy="7.5" r="3.5" /><circle cx="4.8" cy="9" r="2.5" /><circle cx="19.2" cy="9" r="2.5" /><path d="M5.5 21v-1.5a6.5 6.5 0 0 1 13 0V21" /><path d="M1 20v-1a4 4 0 0 1 5-3.9m17 4.9v-1a4 4 0 0 0-5-3.9" /></>,
  <><circle cx="12" cy="12" r="9" /><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3 6.3-2.1Z" /></>,
  <><path d="M20.8 3.2C12.4 3.2 5 6.4 5 13.5A7.5 7.5 0 0 0 12.5 21c7.1 0 10.3-7.4 10.3-15.8a2 2 0 0 0-2-2Z" /><path d="M3 21c3.5-5 7.5-8.5 13-11" /></>,
  <><path d="M12 21s-8-4.4-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.6-8 11-8 11Z" /><path d="M8 13h2l1.2-2.3L13 16l1.2-3H16" /></>,
];
const wrap = "mx-auto max-w-[1320px] px-6";
const h2 = "font-display text-5xl uppercase leading-none";
const eyebrow = "mb-4 text-xs font-bold uppercase tracking-[.18em] text-stone";
const arrowIcon = <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-4"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function Home() {
  return (
    <main>
      <section className="hero-section relative flex min-h-[620px] items-end bg-coal">
        <ImagePlaceholder label="Hero image" className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className={`${wrap} hero-copy relative w-full pb-12`}>
          <h1 className="font-display text-6xl uppercase leading-none">Ride together<span className="block text-stone">Bond forever</span></h1>
          <p className="my-6 max-w-xs text-sm">We ride for the journey. We stand for each other. We give back to the place we call home.</p>
          <Link href="/join" className="inline-flex items-center gap-3 bg-bone px-6 py-4 text-xs font-bold text-ink">Apply to Join {arrowIcon}</Link>
        </div>
      </section>

      <div className="bg-ink py-4">
        <div className={wrap}>
          <div data-reveal className="reveal flex flex-wrap items-center justify-between gap-6 border-t-2 border-rust bg-stone p-7 text-ink">
            <ImagePlaceholder label="Meet image" className="aspect-[3/2] w-48" />
            <div>
              <p className="text-[10px] font-bold uppercase">1st edition Â· Band of Brothers MC</p>
              <h2 className="font-display text-3xl uppercase">Bhutan Riders Meet <span className="text-rust">2027</span></h2>
              <p className="text-xs">Panbang, Bhutan â€¢ 21â€“23 February</p>
            </div>
            <Countdown />
            <Link href="/register" className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-xs font-bold text-bone">Explore the meet {arrowIcon}</Link>
          </div>
        </div>
      </div>

      <section className={`${wrap} grid items-center gap-12 py-24 md:grid-cols-2`}>
        <div data-reveal className="reveal max-w-md">
          <p className={eyebrow}>More than a motorcycle club</p>
          <h2 className={h2}>Different riders.<br />One brotherhood.</h2>
          <p className="my-5 text-sm leading-7">Founded in Thimphu in 2025 by eleven riders, Band of Brothers Motorcycle Club is a community united by adventure, brotherhood and service.</p>
          <p className="mb-6 text-sm leading-7">Our journey began with shared rides in 2016. Today, we ride with a cause - caring for nature, supporting families and giving back to the communities along our routes.</p>
          <Link href="/about" className="inline-flex border border-white/25 px-5 py-3 text-xs font-bold hover:border-rust hover:bg-rust">Get to know us</Link>
        </div>
        <ImagePlaceholder label="About image" className="reveal-image aspect-[4/3] w-full" />
      </section>

      <section id="story" className={`${wrap} pb-20`}>
        <p className={eyebrow}>The journey before the patch</p>
        <h2 className={`${h2} mb-10`}>Our story</h2>
        <StoryTimeline items={story} />
      </section>

      <section className={`${wrap} grid gap-10 border-t border-white/10 py-16 lg:grid-cols-[1fr_2.5fr]`}>
        <div className="self-center"><p className={eyebrow}>Band of Brothers MC</p><h2 className={h2}>Our ride values</h2></div>
        <div className="grid gap-6 sm:grid-cols-2">
          {values.map(([title, text], i) => (
            <article key={title} data-reveal className="reveal value-card relative min-h-[245px] overflow-hidden border border-white/10 bg-gradient-to-br from-white/[0.035] to-ink/40 px-8 pb-8 pt-6">
              <span className="value-orbit" aria-hidden="true" />
              <span className="value-number absolute right-5 top-1 z-[1] font-display text-5xl text-white/15">0{i + 1}</span>
              <span className={`value-icon relative z-[1] mb-6 block h-[72px] w-28 ${i === 0 ? "text-bone" : "text-stone"}`} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="h-full w-full">{valueIcons[i]}</svg>
              </span>
              <h3 className="font-display text-3xl">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-stone">{text}</p>
              <span className="absolute bottom-0 left-7 h-0.5 w-10 bg-rust" />
            </article>
          ))}
        </div>
      </section>

      <section className={`${wrap} py-16`}>
        <p className={eyebrow}>Out on the road</p>
        <h2 className={`${h2} mb-8`}>The next adventure.</h2>
        <Link href="/register" data-reveal className="reveal adventure-card grid border border-white/15 md:grid-cols-[1.15fr_1fr]">
          <ImagePlaceholder label="Next adventure image" className="min-h-56 w-full" />
          <div className="p-9">
            <p className="text-xs font-bold uppercase">21-23 Feb 2027</p>
            <h3 className="my-2 font-display text-3xl">1st Bhutan Riders Meet</h3>
            <p className="text-sm text-stone">Thimphu - Panbang<br />Three days. A new destination. One riding community.</p>
          </div>
        </Link>
      </section>

      <section id="contact" className="bg-ink py-20">
        <div className={`${wrap} grid gap-12 md:grid-cols-2`}>
          <div data-reveal className="reveal">
            <p className={eyebrow}>Let's connect</p>
            <h2 className={h2}>Contact us</h2>
            <h3 className="mt-6 font-display text-2xl uppercase">The road starts with a hello.</h3>
            <p className="my-4 max-w-sm text-sm leading-6">Have a question about the club, a ride or Bhutan Riders Meet? Reach out - we would love to hear from you.</p>
            <ul className="divide-y divide-white/10 text-sm">
              <li className="py-3"><a href="tel:+97517864399">+975 17864399</a></li>
              <li className="py-3"><a href="mailto:bandofbrothersbhutan@gmail.com">bandofbrothersbhutan@gmail.com</a></li>
              <li className="py-3">Thimphu, Bhutan</li>
            </ul>
          </div>
          <div data-reveal className="reveal"><ContactForm /></div>
        </div>
      </section>
    </main>
  );
}

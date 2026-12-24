import Link from "next/link";
import Image from "next/image";
import Countdown from "@/components/Countdown";
import { meetPhase } from "@/lib/brm";
import ContactForm from "@/components/ContactForm";
import StoryTimeline from "@/components/StoryTimeline";
import LatestStories from "@/components/LatestStories";
import RevGauge from "@/components/RevGauge";
import CountUp from "@/components/CountUp";
import RideGame from "@/components/RideGame";

export const dynamic = "force-dynamic";

const story: [string, string, string][] = [
  ["2016 - Druk Odyssey", "Our story began with Druk Odyssey, the first organized group ride, initiated by Leksol, Bhutan's Royal Enfield dealer. Until then, motorcycles were simply a way to get around. That ride awakened the true spirit of brotherhood and the joy of riding together.", "/druk-odyssey-ride.jpeg"],
  ["Panbang Ride", "Our first ride was followed by a trip to Panbang in eastern Bhutan with over 20 fellow riders.", "/panbang-ride.jpeg"],
  ["North East Riders Meet", "We ventured beyond our borders to the North East Riders Meet (NERM) in Pasighat, Arunachal Pradesh, India, experiencing the richness of riding culture and the bonds forged on the road.", "/north-east-riders-meet-group.jpeg"],
  ["2018 - The Club is Born", "Fuelled by passion, 23 riders from diverse backgrounds came together to establish a motorcycle club - the fourth motorcycle club in Bhutan. Since then we have ridden across Bhutan and into neighbouring states of India and Nepal.", "/club-story-2018.jpeg"],
  ["2025 - A New Chapter", "Band of Brothers Motorcycle Club was founded in Thimphu, riding with a cause - charity rides, community service, four chapters across Bhutan, and now the first Bhutan Riders Meet.", "/band-of-brothers-club-photo.jpeg"],
];
const values = [
  ["Brotherhood", "A supportive, inclusive community where every member is valued."],
  ["Adventure & exploration", "Discovering new horizons and building lasting bonds on the road."],
  ["Respect for nature", "Environmental awareness and care for the places we ride."],
  ["Service & compassion", "Responding to community needs with empathy and generosity."],
];
const valueImages = ["/ride-value-brotherhood.png", "/ride-value-adventure.png", "/ride-value-nature_1.png", "/ride-value-compassion_2.png"];
const roadWords = ["Ride together", "Thimphu", "Bond forever", "Panbang", "Give back", "Pasighat"];
const clubNumbers: [value: number, from: number, label: string][] = [
  [2016, 1980, "The year of our first group ride"],
  [23, 0, "Riders who came together in 2018"],
  [11, 0, "Founding riders in Thimphu, 2025"],
  [4, 0, "Chapters across Bhutan"],
];
const wrap = "mx-auto max-w-[1320px] px-6";
const h2 = "font-display text-5xl uppercase leading-none";
const eyebrow = "mb-4 text-xs font-bold uppercase tracking-[.18em] text-stone";
const arrowIcon = <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-4"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function Home() {
  const now = Date.now();
  const over = meetPhase(now) === "over";
  return (
    <main>
      <section data-headlight className="hero-section relative flex min-h-[620px] items-center overflow-hidden bg-coal md:min-h-[min(760px,calc(100svh-92px))]">
        <div className="hero-media"><Image src="/band-of-brothers-club-photo.jpeg" alt="Band of Brothers Motorcycle Club members standing together" fill priority fetchPriority="high" sizes="100vw" className="hero-background object-cover" /></div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-black/10" />
        <div className="hero-headlight" aria-hidden="true" />
        <div className={`${wrap} hero-copy relative w-full translate-y-12 py-16 md:translate-y-16 md:py-24`}>
          <h1 className="max-w-xl font-display text-5xl uppercase leading-[.98] sm:text-6xl md:text-7xl">Ride together<span className="mt-2 block text-stone">Bond forever</span></h1>
          <p className="my-6 max-w-sm text-sm leading-6 md:text-base">We ride for the journey. We stand for each other.<br className="hidden sm:block" /> We give back to the place we call home.</p>
          <Link href="/join" className="inline-flex items-center gap-3 bg-bone px-6 py-4 text-xs font-bold text-ink">Apply to Join {arrowIcon}</Link>
          <RevGauge />
        </div>
      </section>

      <div className="bg-ink py-4">
        <div className={wrap}>
          <div data-reveal className="reveal flex flex-wrap items-center gap-6 border-t-2 border-rust bg-stone p-6 text-ink md:p-7">
            <Image src="/bhutan-riders-meet-logo.png" alt="Bhutan Riders Meet: Ride, Explore, Connect" width={1536} height={1024} sizes="(min-width: 640px) 208px, 176px" className="h-28 w-44 shrink-0 object-contain sm:h-32 sm:w-52" />
            <div className="min-w-[220px] flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[.14em] text-ink/70">1st edition · Band of Brothers MC</p>
              <h2 className="mt-1 font-display text-3xl uppercase">Bhutan Riders Meet <span className="text-rust">2027</span></h2>
              <p className="mt-1 text-xs text-ink/70">Panbang, Bhutan · 21–23 February</p>
            </div>
            <Countdown initialNow={now} />
            <Link href="/register" className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-xs font-bold text-bone hover:bg-rust">Explore the meet {arrowIcon}</Link>
          </div>
        </div>
      </div>

      <div className="road-strip" aria-hidden="true">
        {[0, 1].map((copy) => <ul key={copy}>{[...roadWords, ...roadWords].map((word, i) => <li key={i}>{word}</li>)}</ul>)}
      </div>

      <section className={`${wrap} grid items-center gap-12 py-24 md:grid-cols-2`}>
        <div data-reveal className="reveal max-w-md">
          <p className={eyebrow}>More than a motorcycle club</p>
          <h2 className={h2}>Different riders.<br />One brotherhood.</h2>
          <p className="my-5 text-sm leading-7">Founded in Thimphu in 2025 by eleven riders, Band of Brothers Motorcycle Club is a community united by adventure, brotherhood and service.</p>
          <p className="mb-6 text-sm leading-7">Our journey began with shared rides in 2016. Today, we ride with a cause - caring for nature, supporting families and giving back to the communities along our routes.</p>
          <Link href="/about" className="inline-flex border border-white/25 px-5 py-3 text-xs font-bold hover:border-rust hover:bg-rust">Get to know us</Link>
        </div>
        <Image src="/brotherhood-buddha-group.jpeg" alt="Band of Brothers members together at Buddha Dordenma in Bhutan" width={1280} height={960} sizes="(min-width: 1380px) 636px, (min-width: 768px) calc(50vw - 24px), calc(100vw - 48px)" className="reveal-image aspect-[4/3] w-full object-cover" />
      </section>

      <div className={`${wrap} pb-24`}>
        <dl className="club-numbers">
          {clubNumbers.map(([value, from, label]) => <div key={label}><dt>{label}</dt><dd><CountUp value={value} from={from} /></dd></div>)}
        </dl>
      </div>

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
              <span className="value-icon relative z-[1] mb-6 flex h-[72px] w-28 items-center" aria-hidden="true">
                <Image src={valueImages[i]} alt="" width={245} height={120} sizes="112px" className="h-full w-full object-contain object-left" />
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
        <h2 className={`${h2} mb-8`}>{over ? "Our last big ride." : "The next adventure."}</h2>
        <Link href="/register" data-reveal className="reveal adventure-card grid border border-white/15 md:grid-cols-[1.15fr_1fr]">
          <Image src="/brm-location-banner.jpg" alt="Panbang Riders Meet location collage with the venue, river and chorten" width={2400} height={900} sizes="(min-width: 1380px) 690px, (min-width: 768px) 50vw, calc(100vw - 48px)" className="block h-auto w-full object-contain" />
          <div className="p-9">
            <p className="text-xs font-bold uppercase">21-23 Feb 2027</p>
            <h3 className="my-2 font-display text-3xl">1st Bhutan Riders Meet</h3>
            <p className="text-sm text-stone">Thimphu - Panbang<br />Three days. A new destination. One riding community.</p>
          </div>
        </Link>
      </section>

      <section id="ride-game" className={`${wrap} pb-20 pt-4`}>
        <h2 className={`${h2} mb-3`}>Ride the mountains.</h2>
        <p className="mb-8 max-w-lg text-sm leading-6 text-stone">{over ? "Take a quick spin between rides." : "Take a quick spin while you wait for the real one."} Set a score, then send it to the group.</p>
        <RideGame />
      </section>

      <LatestStories />

      <section id="contact" className="contact-section relative isolate overflow-hidden border-y border-white/10 bg-ink py-20 md:py-24">
        <Image src="/contact-buddha-brotherhood.jpeg" alt="Band of Brothers members at Buddha Dordenma" fill sizes="100vw" className="absolute inset-0 z-0 h-full w-full scale-[1.22] object-cover object-[center_55%] grayscale opacity-70" />
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-ink/70 via-ink/35 to-ink/65" />
        <div className="absolute inset-0 z-10 bg-gradient-to-b from-ink/20 via-ink/25 to-ink/65" />
        <div className={`${wrap} relative z-20 grid gap-14 md:grid-cols-[.8fr_1.2fr] md:gap-20`}>
          <div data-reveal className="reveal">
            <p className={eyebrow}>Let's connect</p>
            <h2 className={h2}>Contact us</h2>
            <h3 className="mt-6 font-display text-2xl uppercase">The road starts with a hello.</h3>
            <p className="my-4 max-w-sm text-sm leading-6">Have a question about the club, a ride or Bhutan Riders Meet?<br />Reach out - we would love to hear from you.</p>
            <ul className="mt-8 divide-y divide-white/10 text-sm">
              <li className="flex items-center gap-4 py-4"><svg aria-hidden="true" className="size-5 shrink-0 text-stone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 3h4l2 5-2.5 1.7a15 15 0 0 0 5.8 5.8L16 13l5 2v4c0 1.1-.9 2-2 2A17 17 0 0 1 3 5c0-1.1.9-2 2-2Z" /></svg><a href="tel:+97517864399">+975 17864399</a></li>
              <li className="flex items-center gap-4 py-4"><svg aria-hidden="true" className="size-5 shrink-0 text-stone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="14" rx="1" /><path d="m4 7 8 6 8-6" /></svg><a href="mailto:bandofbrothersbhutan@gmail.com">bandofbrothersbhutan@gmail.com</a></li>
              <li className="flex items-center gap-4 py-4"><svg aria-hidden="true" className="size-5 shrink-0 text-stone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg><span>Thimphu, Bhutan</span></li>
            </ul>
          </div>
          <div data-reveal className="reveal"><ContactForm /></div>
        </div>
      </section>
    </main>
  );
}

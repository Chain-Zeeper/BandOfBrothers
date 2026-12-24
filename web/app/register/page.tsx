import Image from "next/image";
import Countdown from "@/components/Countdown";
import BRMRegistration, { RegisterButton } from "@/components/BRMRegistration";

// The countdown and registration form change with the date, so draw this page for each visit.
export const dynamic = "force-dynamic";

const days = [
  { date: "Day 1 · 21 Feb", title: "Arrival & welcome", items: [["12 pm", "Arrival, registration and safety briefing"], ["6 pm", "Proposed opening ceremony"], ["8 pm", "Welcome dinner"], ["9 pm", "Club introductions, open stage and bonfire"]] },
  { date: "Day 2 · 22 Feb", title: "Celebrate, give, play", items: [["8 am", "Breakfast and morning circle"], ["9 am", "Birth Anniversary celebration with cake and butter lamps"], ["10:30 am", "Collective donation to a local institution"], ["2:30 pm", "Motorcycle games; optional rafting or safari"]] },
  { date: "Day 3 · 23 Feb", title: "Closing & clean-up", items: [["8 am", "Breakfast"], ["9:30 am", "Closing ceremony and thanks"], ["10:30 am", "Venue clean-up by all participants"], ["Noon", "Staggered departure in groups"]] },
];
const faq = [
  ["Who can join this edition?", "The first Bhutan Riders Meet is open to Bhutanese riders only."],
  ["Where will future editions take place?", "Each edition will explore a new location in Bhutan."],
  ["Is the full schedule available?", "A tentative three-day programme is listed above. Timings, the meeting point and routes remain subject to approval and final confirmation."],
  ["What about fees and accommodation?", "The proposal includes own-tent camping, local partner tents and eco-lodge rooms. Fees, availability, booking arrangements and meal inclusions are not yet confirmed; the organisers will share final details."],
];

export default function RegisterPage() {
  const now = Date.now();
  return <main className="brm-page">
    <section className="brm-wrap brm-hero">
      <div className="brm-intro">
        <p className="brm-eyebrow">The first chapter · 21–23 February 2027</p>
        <h1 className="brm-title">1st Bhutan Riders Meet.</h1>
        <p className="brm-lead">Three days of riding, friendship and new beginnings. Panbang, Bhutan — a new destination, one riding community.</p>
      </div>
      <div className="brm-feature">
        <div className="brm-feature__visual">
          <Image src="/brm-location-banner.jpg" alt="Panbang Riders Meet location collage with the venue, river and chorten" width={2400} height={900} sizes="(min-width: 1000px) 60vw, 100vw" priority fetchPriority="high" className="brm-feature__image" />
        </div>
        <div className="brm-feature__copy">
          <Image src="/bhutan-riders-meet-logo.png" alt="Bhutan Riders Meet: Ride, Explore, Connect" width={1536} height={1024} sizes="(min-width: 801px) 260px, 180px" className="brm-feature__logo" />
          <h2>Panbang.<br />Where we come together.</h2>
          <p className="brm-date">21–23 February 2027 · Bhutan</p>
          <p className="brm-note">This first edition is open to Bhutanese riders only.</p>
          <div className="brm-countdown"><Countdown initialNow={now} label="The ride begins in" /></div>
          <RegisterButton initialNow={now} />
        </div>
      </div>
      <div className="brm-details">
      <h2 className="brm-heading brm-meet-heading">One meet. New roads, every edition.</h2>
      <p className="brm-paragraph">Hosted by Band of Brothers Motorcycle Club, the first Bhutan Riders Meet brings Bhutan’s motorcycle clubs and independent riders together in Panbang, Zhemgang, in celebration of the Birth Anniversary of His Majesty The Druk Gyalpo. Each edition will be held at a new location in Bhutan.</p>
      <p className="brm-disclaimer">The event plans below are drawn from our proposal to the Zhemgang Dzongkhag Administration. The programme, venue arrangements and activities remain subject to approval and final confirmation.</p>
      <div className="brm-goals">{[
        ["01 · Connect", "Bring riders together", "One national platform for clubs and independent riders from across Bhutan to share the joy of riding."],
        ["02 · Community", "Build friendship", "Friendship, respect and safe, responsible riding across clubs and Dzongkhags."],
        ["03 · Give back", "Support Panbang", "Plans include free stalls for local vendors, a collective donation to a local institution and any event surplus going to charity."],
      ].map(([tag, title, text]) => <article className="brm-card" key={tag}><span>{tag}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
          </div>
    </section>

    <section className="brm-wrap brm-two-col brm-context">
      <article><h2 className="brm-heading">Why Panbang?</h2><p>A meeting place for riders travelling from both western and eastern Bhutan, with a natural setting for camping and time together.</p><p>Optional river rafting and jungle safaris are proposed through local operators, subject to availability and the required clearances.</p></article>
      <article><h2 className="brm-heading">A local impact.</h2><p>The plan is to offer local residents free stalls to sell food, drinks and products, keeping their earnings. Riders can also support local lodging, fuel stops, produce and souvenirs.</p><p>A collective donation to a local institution is proposed, with the recipient to be chosen in coordination with the community.</p></article>
    </section>

    <section className="brm-wrap brm-programme">
      <p className="brm-eyebrow">Tentative programme</p><h2 className="brm-heading">The three-day journey</h2><p className="brm-paragraph">Proposed timings are shown below to help you plan. The organisers will share the final programme once confirmed.</p>
      <div className="brm-days">{days.map((day) => <article className="brm-card brm-day" key={day.date}><span>{day.date}</span><h3>{day.title}</h3><ul>{day.items.map(([time, item]) => <li key={time + item}><b>{time}</b><p>{item}</p></li>)}</ul></article>)}</div>
    </section>

    <section className="brm-wrap brm-guidance">
      <article><h2 className="brm-heading">Stay close to the gathering.</h2><p>Two nights in Panbang are planned. Proposed options include bringing your own tent, ready-made tents from a local partner, or rooms at an adjoining eco-lodge.</p><p>Availability, booking arrangements and any accommodation charges will be confirmed. Please do not assume a tent or room is included or reserved.</p></article>
      <article><h2 className="brm-heading">Care for the place we visit.</h2><p>The proposal calls for temporary bamboo facilities, segregated waste, less single-use plastic and a full clean-up on the final morning.</p><p>No off-road riding or disturbing wildlife. Respect local communities, culture and wildlife. Leave Panbang as welcoming as we found it.</p></article>
      <article><h2 className="brm-heading">Route & arrival</h2><p>Destination: Panbang. The meeting point, group route and road briefing will be announced before the event. Plan fuel stops and check road and weather conditions before travelling.</p><h3>What to bring</h3><ul><li>Helmet, protective riding gear and rain layers</li><li>Valid riding licence and motorcycle documents</li><li>Basic tool kit, first-aid kit and personal medicines</li><li>Water bottle and essentials for three days</li></ul></article>
      <article><h2 className="brm-heading">Ride safe. Respect our home.</h2><ul><li>Wear a helmet and appropriate protective gear.</li><li>Follow traffic laws and the ride captain’s briefing.</li><li>Never ride under the influence.</li><li>Respect local communities, culture and wildlife.</li><li>Keep a safe distance; do not overtake recklessly.</li><li>Leave no litter and look out for one another.</li></ul></article>
    </section>

    <section className="brm-wrap brm-register" id="register">
      <BRMRegistration initialNow={now} />
    </section>

    <section className="brm-wrap brm-bottom">
      <div><h2 className="brm-heading">Before you ride.</h2><div className="brm-faq">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div><a className="brm-contact" href="/#contact">Questions? Contact the organisers ↗</a></div>
      <div className="brm-location">
        <h2 className="brm-heading">Our meet-up location</h2>
        <div className="brm-location-card">
          <Image src="/brm-location-banner.jpg" alt="Scenes from the Bhutan Riders Meet location" width={2400} height={900} sizes="(min-width: 800px) 40vw, 100vw" className="brm-location-card__banner" />
          <div className="brm-location-card__map"><iframe title="Map centered on the exact Bhutan Riders Meet pin" src="https://maps.google.com/maps?q=26.8400254%2C90.9508019&z=17&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
          <div className="brm-location-card__footer"><div><span>Exact meet-up pin</span><strong>26.8400254, 90.9508019</strong></div><a href="https://maps.app.goo.gl/ZFFRm5LogJD7g9cS8?g_st=ic" target="_blank" rel="noreferrer">Open this location ↗</a></div>
        </div>
      </div>
    </section>
  </main>;
}

import Link from "next/link";
import Image from "next/image";
import AboutPrinciples from "@/components/AboutPrinciples";
import ChapterMap from "@/components/ChapterMap";
import LeadershipGrid from "@/components/LeadershipGrid";

const leaders: [string, string, string][] = [
  ["Chief", "Sonam Tshering", "Guides the club, chairs meetings and oversees approved ride plans."],
  ["Vice Chief", "Otoko", "Supports the Chief and carries out those duties in their absence."],
  ["Chief Advisor", "Sailesh", "Advises the club on key decisions, direction and the road ahead."],
  ["General Secretary", "Bhu", "Keeps meeting records, correspondence and club administration."],
  ["Sergeant-at-Arms", "Giant", "Upholds the club's code of conduct and group riding rules."],
  ["Treasurer", "SRK", "Maintains records of club funds and transactions."],
  ["Tail Gunner", "Pizza", "Rides at the rear, watching over the group and assisting riders on the road."],
];
const chapters = [
  ["East Chapter", "Apala", "East Chapter Head", "Member", "/apala-east.jpeg"],
  ["West Chapter", "Sonam Tshering", "West Chapter Head", "Club Chief", "/chief-leadership.jpeg"],
  ["Central Chapter", "Rigzin", "Central Chapter Head", "Member", "/rinzin-central.jpeg"],
  ["South Chapter", "Junior", "South Chapter Head", "Member", "/junior-south.png"],
];
const Arrow = () => <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-4"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Pin = () => <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" stroke="currentColor" strokeWidth="1.5"/><circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5"/></svg>;

export default function AboutPage() {
  return (
    <main className="about-page">
      <section id="story" className="about-hero about-wide">
        <p className="about-eyebrow">Our story</p>
        <h1 className="about-heading about-title">Bonded by the road.</h1>
        <p className="about-lead">A community of passionate riders united by adventure, brotherhood and service - with a mission that reaches beyond the ride.</p>
        <div className="about-intro-grid">
          <div>
            <h2 className="about-heading about-subtitle">A club. A community. A family.</h2>
            <p>Founded in Thimphu in 2025 by eleven riders, Band of Brothers MC now rides across four chapters in Bhutan.</p>
            <p>Our journeys bring together adventure and purpose: supporting families in need, caring for the environment and sharing joy with children along our routes.</p>
            <p>We believe in leadership that guides and mentors, equal respect for every member, and a peaceful brotherhood built through shared decisions and experiences.</p>
            <Link href="/#story" className="about-text-link">Read our story <Arrow /></Link>
          </div>
          <Image src="/club-gathering.jpeg" alt="Band of Brothers members gathered together" width={1440} height={1920} sizes="(min-width: 1320px) 620px, (min-width: 801px) 50vw, calc(100vw - 40px)" priority fetchPriority="high" className="about-group-photo object-cover object-center" />
        </div>
      </section>

      <section className="about-section about-wide">
        <h2 className="about-heading">The people leading the ride.</h2>
        <p className="about-section-lead">Leadership means guidance, mentorship and service.</p>
        <LeadershipGrid leaders={leaders} />
      </section>

      <AboutPrinciples />

      <section className="about-section about-wide">
        <h2 className="about-heading about-chapters-heading">Four chapters.<br />One brotherhood.</h2>
        <ChapterMap />
        <div className="chapter-grid">
          {chapters.map(([chapter, name, role, rank, image], i) => (
            <article key={chapter} id={`chapter-card-${i}`} className="chapter-card">
              <div className="chapter-meta"><span>{String(i + 1).padStart(2, "0")} / Bhutan</span><Pin /></div>
              <Image src={image} alt={`${name}, ${chapter} Chapter Head`} width={600} height={800} sizes="188px" className="chapter-photo object-cover object-top" />
              <h3>{chapter}</h3>
              <p className="chapter-name">{name}</p>
              <p className="chapter-role">{role}<br />{rank}</p>
              <Link href="/#contact" className="about-text-link">Connect with us <Arrow /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="about-cta about-wide">
        <div><p className="about-eyebrow">The next mile starts with you</p><h2 className="about-heading">Find your brotherhood.</h2><p>Come for the ride. Stay for the people.</p></div>
        <Link href="/join" className="about-join-button">Join the club <Arrow /></Link>
      </section>
    </main>
  );
}

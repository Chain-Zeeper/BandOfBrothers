import Link from "next/link";
import Image from "next/image";
import ImagePlaceholder from "@/components/ImagePlaceholder";

const Arrow = () => <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-4"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="charity-eyebrow">{children}</p>;

export default function CharityPage() {
  return (
    <main className="charity-page">
      <section className="charity-hero charity-wide">
        <Eyebrow>Riding with purpose</Eyebrow>
        <h1 className="charity-heading">A brotherhood that gives<br />back.</h1>
        <p className="charity-lead">The most meaningful journeys are the ones that make a difference to the people around us.</p>

        <div className="charity-intro">
          <div className="charity-intro__copy">
            <Eyebrow>Beyond the road</Eyebrow>
            <h2 className="charity-heading">Our home.<br />Our responsibility.</h2>
            <p>Service and compassion are part of who we are. We support people in need through fundraising, essential supplies and volunteering, bringing a spirit of solidarity to every ride.</p>
            <p>Sometimes it's a helping hand. Sometimes it's a bag of rice or a toy that brings a smile. These are the moments that give a ride its purpose.</p>
            <Link href="/#contact" className="charity-link">Talk to us about a community initiative <Arrow /></Link>
          </div>
          <figure className="charity-feature">
            <Image src="/kezang-family-home.jpeg" alt="Band of Brothers members helping rebuild a family home" width={1920} height={1280} sizes="(min-width: 801px) 55vw, calc(100vw - 40px)" priority fetchPriority="high" className="charity-feature__image object-cover" />
            <figcaption><span>Family & community</span><span>Rebuilding Kezang's family home</span></figcaption>
          </figure>
        </div>
      </section>

      <section className="charity-actions charity-wide">
        <div className="charity-actions__heading">
          <div><Eyebrow>Small acts. Shared purpose.</Eyebrow><h2 className="charity-heading">Compassion in action.</h2></div>
        </div>
        <div className="charity-stories">
          <article className="charity-story charity-story--school" data-reveal>
            <Image src="/school-charity-ride.jpeg" alt="Band of Brothers riders visiting school children" width={1080} height={720} sizes="(min-width: 801px) 50vw, calc(100vw - 40px)" className="charity-story__image object-cover" />
            <div className="charity-story__copy"><p className="charity-story__intro">People, places and moments<br />that stay with us.</p><span className="charity-index">01 / Connection</span><h3>A school visit.</h3><p>Time with students brings laughter, connection and a reminder that the people we meet matter just as much as the roads we travel.</p></div>
          </article>
          <article className="charity-story charity-story--care" data-reveal>
            <Image src="/shelter-rice.jpeg" alt="Band of Brothers members donating rice at a dog shelter" width={1080} height={720} sizes="(min-width: 801px) 50vw, calc(100vw - 40px)" className="charity-story__image object-cover" />
            <div className="charity-story__copy"><span className="charity-index">02 / Care</span><h3>Rice for a dog shelter.</h3><p>Care reaches beyond people, too. A rice donation for a dog shelter is a practical gesture of support for the animals and those looking after them.</p></div>
          </article>
          <article className="charity-story charity-story--community" data-reveal>
            <Image src="/community-stupa.jpeg" alt="Band of Brothers members at the 108 Stupa donation" width={1920} height={1080} sizes="(min-width: 801px) 50vw, calc(100vw - 40px)" className="charity-story__image object-cover" />
            <div className="charity-story__copy"><span className="charity-index">03 / Community</span><h3>108 Stupa donation for GMC.</h3><p>Coming together for the 108 Stupa donation for GMC: a shared contribution rooted in community, generosity and respect.</p></div>
          </article>
        </div>
      </section>

      <section className="charity-joy charity-wide" data-reveal>
        <div className="charity-joy__heading"><div><span className="charity-index">04 / Joy</span><h2 className="charity-heading">Little gifts.<br />Big smiles.</h2></div><p>Soft toys, playful moments and children's smiles. These photographs capture the simple joy of giving - and the connections made along the way.</p></div>
        <div className="charity-gallery">
          <figure><Image src="/children-toy-drive.jpeg" alt="Riders sharing toys with children" width={1920} height={1080} sizes="(min-width: 801px) 50vw, calc(100vw - 40px)" className="object-cover" /><figcaption>Toys for kids - sharing a moment of joy.</figcaption></figure>
          <figure><Image src="/children-toy-moment.jpeg" alt="A child receiving a small gift" width={1080} height={1920} sizes="(min-width: 801px) 25vw, calc(100vw - 40px)" className="object-cover" /><figcaption>A little gift, a happy moment.</figcaption></figure>
          <figure><Image src="/toys-ride.jpeg" alt="Band of Brothers riders carrying toys on a community ride" width={1080} height={1920} sizes="(min-width: 801px) 25vw, calc(100vw - 40px)" className="object-cover" /><figcaption>A journey with something to give.</figcaption></figure>
        </div>
      </section>

      <section className="charity-cta charity-wide">
        <Eyebrow>Let's make a difference</Eyebrow>
        <h2 className="charity-heading">A good cause<br />brings us together.</h2>
        <p>Have a community initiative in mind? Let's talk about how we can lend a hand.</p>
        <Link href="/#contact" className="charity-cta__button">Get in touch <Arrow /></Link>
      </section>
    </main>
  );
}

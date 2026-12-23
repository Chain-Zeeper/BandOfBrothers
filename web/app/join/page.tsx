import JoinRequestForm from "@/components/JoinRequestForm";

const values = [
  "Safe, sober and responsible riding",
  "Respect for fellow riders and all road users",
  "Care for Bhutan’s nature, culture and communities",
  "Supporting one another and contributing to club life",
];

export const metadata = { title: "Join the Club | Band of Brothers MC Bhutan" };

export default function JoinPage() {
  return <main className="join-page">
    <div className="join-page__wrap">
      <header className="join-page__intro"><p className="join-page__eyebrow">Your next chapter</p><h1>Find your brotherhood.</h1><p>Love the road. Respect the journey. Share our values. We would like to hear from you.</p></header>
      <div className="join-page__columns">
        <section className="join-page__copy">
          <h2>Come for the ride.<br />Stay for the people.</h2>
          <p>Our charter welcomes riders from all backgrounds who share the spirit of biker brotherhood. Every member helps uphold the club’s integrity, contributes to its activities and supports fellow riders.</p>
          <h3>The membership pathway</h3>
          <p><strong>Prospect Rider:</strong> Start by expressing interest. The charter describes at least three prospect rides with at least two club members, followed by a majority-vote membership decision.</p>
          <p><strong>Active Rider:</strong> A rider who holds the club patch and has more than a year of riding experience with the club. Mentorship supports newer riders as they develop their skills.</p>
          <p>Active members must hold a motorcycle endorsement on their driving licence and maintain insurance as required by law.</p>
          <h3>What we stand for</h3>
          <ul>{values.map((value) => <li key={value}>{value}</li>)}</ul>
          <h3>Our code of conduct</h3>
          <p>Uphold honour, respect, honesty, integrity and commitment. Follow group riding rules, speak respectfully and help identify unsafe conditions. We encourage skill improvement, not aggressive or competitive riding. The club jacket must not be worn while intoxicated or during antisocial or criminal activity.</p>
          <p className="join-page__note">This is an expression of interest, not automatic membership. The club will confirm current requirements, mentorship and fees directly.</p>
        </section>
        <JoinRequestForm />
      </div>
    </div>
  </main>;
}

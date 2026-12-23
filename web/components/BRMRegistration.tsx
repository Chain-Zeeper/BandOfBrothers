"use client";
import BRMRegistrationForm from "@/components/BRMRegistrationForm";
import useNow from "@/components/useNow";
import { isRegistrationOpen, meetPhase, registrationLastDay, whatsappUrl } from "@/lib/brm";

export function RegisterButton({ initialNow }: { initialNow: number }) {
  const now = useNow(initialNow);
  if (isRegistrationOpen(now)) return <a href="#register" className="brm-feature__cta">Register now <span aria-hidden="true">→</span></a>;
  return meetPhase(now) === "over" ? null : <p className="brm-feature__closed">Registration is closed</p>;
}

export default function BRMRegistration({ initialNow }: { initialNow: number }) {
  const now = useNow(initialNow);
  if (isRegistrationOpen(now)) return <>
    <p className="brm-eyebrow">Be part of the first chapter</p><h2 className="brm-heading">Register for BRM 2027</h2>
    <p className="brm-closing">Registration closes at the end of {registrationLastDay}.</p>
    <BRMRegistrationForm />
  </>;
  const over = meetPhase(now) === "over";
  return <div className="brm-closed" role="status">
    <p className="brm-eyebrow">BRM 2027</p><h2 className="brm-heading">Registration is closed.</h2>
    <p>{over ? "The first Bhutan Riders Meet has ended. Thank you to everyone who rode with us. Future editions will explore new locations in Bhutan." : `Registration closed at the end of ${registrationLastDay}. If you have registered or have a question, message the organisers.`}</p>
    <a className="brm-feature__cta" href={whatsappUrl} target="_blank" rel="noreferrer">Message us on WhatsApp <span aria-hidden="true">↗</span></a>
  </div>;
}

"use client";

import { useState, type FormEvent } from "react";
import SpamTrap from "@/components/SpamTrap";

const api = "";
const inputClass = "brm-input";

export default function BRMRegistrationForm() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus("");
    const data = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch(`${api}/api/brm-registration`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Registration could not be submitted.");
      form.reset();
      setStatus(result.emailSent
        ? "Your registration has been received. We’ve sent a confirmation to your email. If you don’t see it, check your spam folder."
        : "Your registration has been received. The organisers will contact you with updates.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Registration could not be submitted. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="brm-form">
      <p className="brm-form__intro">For Bhutanese riders · Panbang · 21-23 February 2027</p>
      <SpamTrap />
      <div className="brm-form__grid">
        <label>Full name<input className={inputClass} name="name" required maxLength={100} autoComplete="name" /></label>
        <label>Email<input className={inputClass} name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <label>Phone number<input className={inputClass} name="phone" type="tel" required maxLength={30} autoComplete="tel" /></label>
        <label>CID number<input className={inputClass} name="cidNumber" inputMode="numeric" pattern="[0-9]{11}" title="Enter the 11 digits of your CID number." required maxLength={11} /></label>
        <label>Dzongkhag<input className={inputClass} name="dzongkhag" required maxLength={80} /></label>
        <label>Motorcycle make / model<input className={inputClass} name="motorcycle" required maxLength={100} /></label>
        <label>Emergency contact (name & phone)<input className={inputClass} name="emergencyContact" required maxLength={160} /></label>
        <label>Riding experience<select className={inputClass} name="experience" required defaultValue=""><option value="" disabled>Choose experience</option><option>Under 1 year</option><option>1-3 years</option><option>4-7 years</option><option>8+ years</option></select></label>
        <label>Blood group <span className="brm-optional">(optional)</span><select className={inputClass} name="bloodGroup" defaultValue=""><option value="">Choose blood group</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"].map((type) => <option key={type}>{type}</option>)}</select></label>
        <label>Meal preference<select className={inputClass} name="mealPreference" required defaultValue=""><option value="" disabled>Choose meal</option><option>Vegetarian</option><option>Non-vegetarian</option><option>No preference</option></select></label>
        <label>T-shirt size<select className={inputClass} name="shirtSize" required defaultValue=""><option value="" disabled>Choose size</option>{["XS", "S", "M", "L", "XL", "XXL", "XXXL"].map((size) => <option key={size}>{size}</option>)}</select></label>
        <label>Club / affiliation<input className={inputClass} name="affiliation" maxLength={120} /></label>
      </div>
      <fieldset className="brm-pillion"><legend>Riding with a pillion?</legend><label><input type="radio" name="pillion" value="Yes" required /> Yes</label><label><input type="radio" name="pillion" value="No" /> No</label></fieldset>
      <div className="brm-consents">
        <label><input type="checkbox" name="bhutaneseRider" value="yes" required /> I confirm that I am a Bhutanese rider.</label>
        <label><input type="checkbox" name="safetyAgreement" value="yes" required /> I agree to follow the event safety rules and respect our communities.</label>
        <label><input type="checkbox" name="ownRisk" value="yes" required /> I ride at my own risk and hold a valid licence, registration and insurance.</label>
      </div>
      <button className="brm-submit" type="submit" disabled={busy}>{busy ? "Submitting..." : "Register for BRM"}<span aria-hidden="true">↗</span></button>
      <p className="brm-privacy">Your registration details are stored for event planning and will only be available to authorised club organisers. Blood group is optional and shared with organisers for event safety planning.</p>
      <p className="brm-status" role="status" aria-live="polite">{status}</p>
      <a className="brm-contact" href="/#contact"><span aria-hidden="true">◉</span> Questions? Contact the organisers</a>
    </form>
  );
}

"use client";
import Link from "next/link";
import useNow from "@/components/useNow";
import { meetPhase, meetStartsAt } from "@/lib/brm";

/** Counts down to the Riders Meet, then changes by itself during and after the event. */
export default function Countdown({ initialNow, label }: { initialNow: number; label?: string }) {
  const now = useNow(initialNow);
  const phase = meetPhase(now);
  if (phase === "live") return <div className="brm-moment"><strong>The ride is on!</strong></div>;
  if (phase === "over") return <div className="brm-moment"><strong>Thank you for riding with us.</strong><Link href="/gallery">See the gallery <span aria-hidden="true">→</span></Link></div>;
  const s = Math.max(0, Math.floor((meetStartsAt - now) / 1_000));
  const parts = [["Days", Math.floor(s / 86_400)], ["Hours", Math.floor(s / 3_600) % 24], ["Mins", Math.floor(s / 60) % 60], ["Secs", s % 60]] as const;
  return <>
    {label && <p>{label}</p>}
    <div className="flex gap-5 text-center">
      {parts.map(([name, v]) => (
        <div key={name}><b className="font-display text-4xl"><span key={v} className="countdown-digit">{String(v).padStart(2, "0")}</span></b><span className="block text-[10px] uppercase">{name}</span></div>
      ))}
    </div>
  </>;
}

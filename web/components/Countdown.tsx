"use client";
import { useEffect, useState } from "react";

const start = new Date("2027-02-21T00:00:00+06:00").getTime();

export default function Countdown({ showSeconds = true }: { showSeconds?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), showSeconds ? 1_000 : 60_000);
    return () => clearInterval(id);
  }, [showSeconds]);
  const s = now === null ? 0 : Math.max(0, Math.floor((start - now) / 1_000));
  const parts = [["Days", Math.floor(s / 86_400)], ["Hours", Math.floor(s / 3_600) % 24], ["Mins", Math.floor(s / 60) % 60], ["Secs", s % 60]] as const;
  return (
    <div className="flex gap-5 text-center">
      {parts.filter(([label]) => showSeconds || label !== "Secs").map(([label, v]) => (
        <div key={label}><b className="font-display text-4xl">{String(v).padStart(2, "0")}</b><span className="block text-[10px] uppercase">{label}</span></div>
      ))}
    </div>
  );
}

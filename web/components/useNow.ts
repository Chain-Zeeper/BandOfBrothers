"use client";
import { useEffect, useState } from "react";

/** The current time, updated while the page is open. Starts from the server's time so both draw the same thing. */
export default function useNow(initialNow: number, everyMs = 1_000) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

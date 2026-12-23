import type { Request, Response } from "express";
import { bumpLimit, signature } from "./store";

export const minute = 60;
export const hour = 60 * minute;
export const day = 24 * hour;

/** One visitor. An IPv6 home or phone owns a whole /64, so those addresses count together. */
function visitor(req: Request) {
  const ip = (req.ip ?? "unknown").replace(/^::ffff:/i, "");
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return groups.slice(0, 4).map((group) => group.toLowerCase().replace(/^0+(?=.)/, "")).join(":");
}

/** Keys are hashed, so the database never stores a visitor's IP address or a typed username. */
export const limitKey = (name: string, subject: string) => `${name}:${signature(`limit:${name}:${subject}`).slice(0, 32)}`;
export const visitorKey = (name: string, req: Request) => limitKey(name, visitor(req));

/** Counts one use. Returns 0 while within the limit, otherwise the seconds left to wait. */
export async function overLimit(key: string, max: number, windowSeconds: number) {
  const { count, secondsLeft } = await bumpLimit(key, windowSeconds);
  return count > max ? Math.max(1, secondsLeft) : 0;
}

export function sendTooMany(res: Response, seconds: number, what: string) {
  const minutes = Math.ceil(seconds / 60);
  res.setHeader("Retry-After", String(seconds));
  res.status(429).json({ error: `Too many ${what}. Please try again in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` });
}

/** People never see this field, so only an automated form filler puts something in it. */
export const isBot = (body: unknown) => Boolean((body as Record<string, unknown> | undefined)?.bob_extra);
export const botError = "This could not be sent. Please reload the page and try again.";

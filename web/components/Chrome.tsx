"use client";

import Link from "next/link";
import Image from "next/image";
import ActiveLink from "@/components/ActiveLink";
import RideProgress from "@/components/RideProgress";
import { usePathname } from "next/navigation";
import useNow from "@/components/useNow";
import { isRegistrationOpen } from "@/lib/brm";

const nav = [["Home","/"],["About us","/about"],["Charity & community","/charity"],["Gallery","/gallery"],["Stories","/stories"],["Contact","/#contact"]];

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <Image src="/bob-crest.png" alt="Band of Brothers Motorcycle Club Bhutan crest" width={596} height={597} sizes="56px" className="size-14 shrink-0 object-contain" />
      <span className="font-display text-xl uppercase leading-tight">Band of Brothers
        <span className="block font-sans text-[9px] font-bold tracking-[.2em] text-stone">Motorcycle Club · Bhutan</span>
      </span>
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const meetLabel = isRegistrationOpen(useNow(0, 60_000)) ? "Register for BRM" : "Bhutan Riders Meet";
  if (pathname.startsWith("/admin/") && pathname !== "/admin") return null;
  const links = nav.map(([t, h]) => <ActiveLink key={h} href={h} label={t} />);
  return (
    <header className="sticky top-0 z-20 flex h-[92px] items-center justify-between border-b border-white/15 bg-ink px-5 md:px-8">
      <Brand />
      <nav className="hidden items-center gap-6 text-sm font-semibold lg:flex">
        {links}
        <div className="flex items-center gap-3">
          <Link href="/register" className="border border-white/25 bg-white/10 px-5 py-3">{meetLabel} ↗</Link>
          <Link href="/admin" className="border border-white/25 px-5 py-3 transition-colors hover:border-white/60 hover:bg-white/10">Login</Link>
        </div>
      </nav>
      <details key={pathname} className="lg:hidden">
        <summary className="cursor-pointer list-none border border-white/25 px-3 py-2 text-sm">Menu</summary>
        <nav className="absolute inset-x-0 top-full flex flex-col gap-4 bg-ink p-5">{links}<Link href="/register">{meetLabel}</Link><Link href="/admin">Login</Link></nav>
      </details>
      <RideProgress />
    </header>
  );
}

const cols: [string, string[][]][] = [
  ["Explore", [["Our story","/#story"],["Charity & community","/charity"],["Gallery","/gallery"]]],
  ["Ride with us", [["Bhutan Riders Meet 2027","/register"],["Join the club","/join"],["Get in touch","/#contact"],["Club administration","/admin"]]],
];

export function Footer() {
  return (
    <footer className="bg-black px-6 py-12 text-sm text-stone md:px-24">
      <div className="grid gap-10 md:grid-cols-4">
        <div className="text-bone"><Brand /><p className="mt-5 text-stone">Different roads. One brotherhood.<br />Ride safe. Ride together.</p></div>
        {cols.map(([title, items]) => (
          <div key={title} className="flex flex-col items-start gap-3">
            <h2 className="font-bold text-bone">{title}</h2>
            {items.map(([t, h]) => <Link key={t} href={h}>{t}</Link>)}
          </div>
        ))}
        <div>
          <h2 className="mb-3 font-bold text-bone">Find us</h2>
          <p>Thimphu, Bhutan</p>
          <div className="footer-social-links" aria-label="Social media links">
            <a href="https://www.facebook.com/profile.php?id=61578159375531" target="_blank" rel="noreferrer" aria-label="Band of Brothers on Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2V10H7.5v3h2.8v8z" /></svg>
            </a>
            <a href="https://www.instagram.com/band_of_brothers_mc_official?utm_source=ig_web_button_share_sheet&amp;avpt=ZDNlZDc0MzIxNw==" target="_blank" rel="noreferrer" aria-label="Band of Brothers on Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.6" cy="6.7" r=".8" className="footer-social-dot" /></svg>
            </a>
            <a href="https://wa.me/97517864399" target="_blank" rel="noreferrer" aria-label="Contact Band of Brothers on WhatsApp">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.7a8.4 8.4 0 0 1-12.4 7.4L3 20.4l1.3-4.8a8.4 8.4 0 1 1 16.2-3.9Z" /><path d="M9 8.4c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.8 1.9c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .6.4.7 1.1 1.4 1.8 1.8.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.7-.1l1.7.8c.3.1.4.3.4.5 0 .4-.2 1.2-.6 1.5-.4.4-1 .6-1.7.5-1-.1-2.3-.7-3.6-1.8-1.1-1-2-2.3-2.2-3.3-.2-.8.1-1.6.4-2.1Z" /></svg>
            </a>
          </div>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap justify-between gap-2 border-t border-white/15 pt-6 text-xs">
        <span>© 2026 Band of Brothers MC Bhutan.</span><span>Brotherhood. Adventure. Service.</span>
      </div>
    </footer>
  );
}

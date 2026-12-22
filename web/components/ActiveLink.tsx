"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ActiveLink({ label, href }: { label: string; href: string }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : href !== "/#contact" && pathname.startsWith(href);
  return <Link href={href} aria-current={active ? "page" : undefined} className={`nav-link ${active ? "is-active" : ""}`}>{label}</Link>;
}

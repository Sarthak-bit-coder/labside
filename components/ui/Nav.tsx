"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [["/lab", "Start a lab"], ["/watch-test", "Try Color Watch"], ["/color", "What color is this?"], ["/about", "About"]];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main">
      {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>)}
    </nav>
  );
}

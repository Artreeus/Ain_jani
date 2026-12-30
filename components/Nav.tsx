"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOME } from "@/lib/memory";

const LINKS = [
  { href: "/", label: "শুরু" },
  { href: "/police", label: "পুলিশ" },
  { href: "/ain", label: "আইন" },
  { href: "/kagoj", label: "কাগজ" },
  { href: "/gd", label: "চিঠি" },
  { href: "/somoy", label: "সময়" },
  { href: "/jano", label: "যাচাই" },
];

const goHome = () => window.dispatchEvent(new Event(HOME));

export function Brand() {
  return <Link prefetch={false} href="/" className="brand" onClick={goHome}>আইন জানি</Link>;
}

export function Nav() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="পাতা">
      {LINKS.map(({ href, label }) => {
        const here = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
        return (
          <Link prefetch={false} key={href} href={href} aria-current={here ? "page" : undefined} onClick={href === "/" ? goHome : undefined}>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

"use client";
// Top navigation: one tab per module plus the public verifier. The active tab follows
// the current path. All tabs are visible to everyone; write actions inside a module are
// gated by role, not by hiding the tab.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MODULES } from "@/lib/modules";

export function Nav() {
  const pathname = usePathname();
  const items = [...MODULES.map((m) => ({ href: `/${m.slug}`, label: m.title })), { href: "/verify", label: "Public verifier" }];
  return (
    <nav className="flex flex-wrap gap-1 border-b border-line">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              active
                ? "border-b-2 border-accent px-3 py-2 text-sm font-medium text-ink"
                : "border-b-2 border-transparent px-3 py-2 text-sm text-muted hover:text-ink"
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

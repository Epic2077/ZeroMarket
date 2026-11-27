"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { navLinks, type NavEntry, type NavGroup } from "@/context/Header";

function isGroup(entry: NavEntry): entry is NavGroup {
  return "items" in entry;
}

export default function Bookmarks() {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  return (
    <nav className="hidden lg:flex items-center gap-1">
      {navLinks?.map((entry) => {
        if (isGroup(entry)) {
          const groupActive = entry.items.some(
            (item) =>
              pathname === item.href || pathname.startsWith(`${item.href}/`),
          );
          const open = openGroup === entry.label;
          return (
            <div
              key={`nav-${entry.label}`}
              className="relative"
              onMouseEnter={() => setOpenGroup(entry.label)}
              onMouseLeave={() => setOpenGroup(null)}
            >
              <button
                type="button"
                onClick={() => setOpenGroup(open ? null : entry.label)}
                aria-haspopup="menu"
                aria-expanded={open}
                className={`flex items-center gap-1 px-3 py-2 text-sm font-500 rounded-lg transition-colors duration-150 ${
                  groupActive || open
                    ? "text-foreground bg-muted"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {entry.label}
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
                />
              </button>

              <div
                className={`absolute right-0 top-full z-30 pt-2 transition-all duration-150 ${
                  open
                    ? "visible opacity-100 translate-y-0"
                    : "invisible opacity-0 -translate-y-1 pointer-events-none"
                }`}
              >
                <div className="min-w-56 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                  {entry.items.map((item) => {
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={`nav-${entry.label}-${item.href}`}
                        href={item.href}
                        onClick={() => setOpenGroup(null)}
                        className={`block rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                          active
                            ? "bg-primary/10 text-primary font-600"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        }

        const active = pathname === entry.href;
        return (
          <Link
            key={`nav-${entry.label}`}
            href={entry.href}
            className={`px-3 py-2 text-sm font-500 rounded-lg transition-colors duration-150 ${
              active
                ? "text-foreground bg-muted"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {entry.label}
          </Link>
        );
      })}
    </nav>
  );
}

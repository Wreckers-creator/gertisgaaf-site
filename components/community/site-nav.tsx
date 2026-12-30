"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { MORE_LINKS, NAV_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";

function useIsActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function DesktopNav() {
  const isActive = useIsActive();
  return (
    <nav aria-label="Hoofdmenu" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {NAV_ITEMS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-lg px-4 text-sm font-bold transition-colors",
                isActive(href)
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function BottomNav() {
  const isActive = useIsActive();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_LINKS.some((l) => isActive(l.href));
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    panelRef.current?.querySelector("a")?.focus();
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMoreOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <button
            type="button"
            aria-label="Menu sluiten"
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
            onClick={() => setMoreOpen(false)}
          />
          <div
            ref={panelRef}
            id="meer-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Meer"
            className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-border bg-card px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))]"
          >
            <ul className="mx-auto flex max-w-lg flex-col gap-2">
              {MORE_LINKS.map(({ href, label, description, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
                        active
                          ? "border-primary bg-primary/10"
                          : "border-border bg-background",
                      )}
                    >
                      <Icon
                        className="size-6 shrink-0 text-primary"
                        aria-hidden
                      />
                      <span className="flex flex-col">
                        <span className="font-bold text-foreground">
                          {label}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {description}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
      <nav
        aria-label="Hoofdmenu"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-6">
          {NAV_ITEMS.filter((i) => i.inBar).map(
            ({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold transition-colors",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <Icon className="size-6" aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            },
          )}
          <li>
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="meer-menu"
              onClick={() => setMoreOpen((o) => !o)}
              className={cn(
                "flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs font-bold transition-colors",
                moreOpen || moreActive
                  ? "text-primary"
                  : "text-muted-foreground",
              )}
            >
              {moreOpen ? (
                <X className="size-6" aria-hidden />
              ) : (
                <Menu className="size-6" aria-hidden />
              )}
              Meer
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

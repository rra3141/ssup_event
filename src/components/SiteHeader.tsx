"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, Globe, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useI18n } from "@/lib/i18n";

export function SiteHeader() {
  const { lang, toggleLang, t } = useI18n();
  const [open, setOpen] = useState(false);

  const navItems = [
    { href: "/#home", label: t.navHome },
    { href: "/#about", label: t.navAbout },
    { href: "/#venue", label: t.navVenue },
    { href: "/#seat-map", label: t.navSeats },
    { href: "/#contact", label: t.contactHeading },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-ivory-line shadow-sm no-print">
      <div className="sudan-accent-bar" aria-hidden>
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 sm:h-[72px] items-center justify-between gap-3">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" variant="light" />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-serif font-bold text-navy text-base sm:text-lg tracking-wide">
                  {t.orgShort}
                </span>
                <span className="hidden sm:inline-block h-3.5 w-px bg-gold" />
                <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-widest text-gold-dark">
                  2027
                </span>
              </div>
              <p className="truncate text-[11px] text-navy/70 max-w-[190px] sm:max-w-[320px] xl:max-w-none">
                {t.orgFull}
              </p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-navy/80 hover:text-navy transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ivory-line bg-ivory px-2.5 py-1.5 text-xs font-semibold text-navy hover:border-gold hover:bg-gold-pale/40 transition-colors"
              aria-label="Switch language"
            >
              <Globe className="h-3.5 w-3.5 text-gold-dark" />
              <span>{lang === "en" ? "العربية" : "English"}</span>
            </button>

            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy/80 hover:border-navy hover:text-navy transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.navAdmin}</span>
            </Link>

            <Link
              href="/#seat-map"
              className="hidden sm:inline-flex items-center rounded-lg bg-navy px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-navy-light transition-colors shadow-sm"
            >
              {t.ctaReserve}
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center rounded-lg border border-ivory-line p-2 text-navy hover:bg-ivory"
              aria-label="Toggle navigation menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="lg:hidden border-t border-ivory-line bg-white px-4 py-4 shadow-lg">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-ivory"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-ivory-line" />
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-navy/80 hover:bg-ivory"
            >
              <ShieldCheck className="h-4 w-4 text-gold-dark" />
              <span>{t.navAdmin}</span>
            </Link>
            <Link
              href="/#seat-map"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex justify-center rounded-lg bg-navy px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white"
            >
              {t.ctaReserve}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

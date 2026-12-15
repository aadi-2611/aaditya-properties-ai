import { useState } from 'react';
import { Phone, Shield, Menu, X } from 'lucide-react';
import { AGENCY_NAME, BROKER_PHONE_DISPLAY, BROKER_PHONE_RAW } from '../lib/security';
import { AdminSession } from '../types/realEstate';

interface NavbarProps {
  onNavigateBuy: () => void;
  onNavigateRent: () => void;
  onOpenAdmin: () => void;
  adminSession: AdminSession | null;
  pendingCount: number;
}

export function Navbar({
  onNavigateBuy,
  onNavigateRent,
  onOpenAdmin,
  adminSession,
  pendingCount,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (callback?: () => void) => {
    setMobileMenuOpen(false);
    callback?.();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] rounded-md"
        >
          <span
            className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-bold text-sm tracking-tight"
            aria-hidden="true"
          >
            <span className="text-[#D97706]">A</span>P
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#0F172A]">
            {AGENCY_NAME}
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#listings"
            onClick={(e) => {
              e.preventDefault();
              onNavigateBuy();
            }}
            className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#D97706]"
          >
            Buy
          </a>
          <a
            href="#listings"
            onClick={(e) => {
              e.preventDefault();
              onNavigateRent();
            }}
            className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#D97706]"
          >
            Rent
          </a>
          <a
            href="#post-property"
            className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#D97706]"
          >
            Post Property
          </a>
          <a
            href="#emi-calculator"
            className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#D97706]"
          >
            EMI Calculator
          </a>
        </nav>

        {/* Zone 3: Direct Call & Admin Login */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <a
            href={`tel:+${BROKER_PHONE_RAW}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#0F172A] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="w-4 h-4 text-[#059669]" aria-hidden="true" />
            <span>{BROKER_PHONE_DISPLAY}</span>
          </a>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
          >
            <Shield className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
            <span>{adminSession ? 'Admin Panel' : 'Admin Login'}</span>
            {adminSession && pendingCount > 0 && (
              <span className="ml-0.5 text-xs font-bold text-[#F59E0B] tabular-nums">
                ({pendingCount})
              </span>
            )}
          </button>
        </div>

        {/* Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2">
          <a
            href={`tel:+${BROKER_PHONE_RAW}`}
            aria-label={`Call Aaditya at ${BROKER_PHONE_DISPLAY}`}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#059669]/10 text-[#059669]"
          >
            <Phone className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <a
            href="#listings"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick(onNavigateBuy);
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]"
          >
            Buy Properties
          </a>
          <a
            href="#listings"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick(onNavigateRent);
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]"
          >
            Rent Properties
          </a>
          <a
            href="#post-property"
            onClick={() => handleLinkClick()}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]"
          >
            Post Property
          </a>
          <a
            href="#emi-calculator"
            onClick={() => handleLinkClick()}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]"
          >
            EMI Calculator
          </a>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <a
              href={`tel:+${BROKER_PHONE_RAW}`}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 text-sm font-semibold text-[#0F172A] tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#059669]" />
              <span>Call {BROKER_PHONE_DISPLAY}</span>
            </a>
            <button
              type="button"
              onClick={() => handleLinkClick(onOpenAdmin)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-sm font-semibold text-white cursor-pointer"
            >
              <Shield className="w-4 h-4 text-[#D97706]" />
              <span>{adminSession ? 'Open Admin Panel' : 'Admin Login'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

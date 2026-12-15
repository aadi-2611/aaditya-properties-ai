import { Phone, Mail, MessageCircle } from 'lucide-react';
import {
  AGENCY_NAME,
  AUTHORIZED_ADMIN_EMAIL,
  BROKER_PHONE_DISPLAY,
  BROKER_PHONE_RAW,
  PRINCIPAL_BROKER,
  buildWhatsAppUrl,
} from '../lib/security';
import { FEATURED_LOCATIONS } from '../data/properties';

interface FooterProps {
  onNavigateBuy: () => void;
  onNavigateRent: () => void;
  onSelectLocation: (loc: string) => void;
  onOpenAdmin: () => void;
}

export function Footer({
  onNavigateBuy,
  onNavigateRent,
  onSelectLocation,
  onOpenAdmin,
}: FooterProps) {
  const generalWhatsapp = buildWhatsAppUrl(
    BROKER_PHONE_RAW,
    `Hi ${PRINCIPAL_BROKER}, I visited Aaditya Properties and would like to discuss a property requirement in Delhi NCR.`
  );

  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand & Principal Broker Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 text-white flex items-center justify-center font-display font-bold text-sm"
                aria-hidden="true"
              >
                <span className="text-[#F59E0B]">A</span>P
              </span>
              <span className="font-display text-lg font-bold text-white tracking-tight">
                {AGENCY_NAME}
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Trusted Indian real estate advisory led by Principal Broker{' '}
              <span className="text-white font-medium">{PRINCIPAL_BROKER}</span>. Verified
              residential flats, luxury builder floors, independent houses, RERA plots, and
              commercial spaces across Delhi NCR.
            </p>
            <div className="space-y-2 pt-1 text-sm">
              <a
                href={`tel:+${BROKER_PHONE_RAW}`}
                className="flex items-center gap-2.5 text-white hover:text-[#F59E0B] transition-colors tabular-nums w-fit"
              >
                <Phone className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                <span>{BROKER_PHONE_DISPLAY}</span>
              </a>
              <a
                href={`mailto:${AUTHORIZED_ADMIN_EMAIL}`}
                className="flex items-center gap-2.5 text-slate-300 hover:text-[#F59E0B] transition-colors w-fit"
              >
                <Mail className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>{AUTHORIZED_ADMIN_EMAIL}</span>
              </a>
              <a
                href={generalWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-[#34D399] hover:text-emerald-300 transition-colors w-fit"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Direct Inquiry</span>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-bold text-white">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="#listings"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateBuy();
                  }}
                  className="hover:text-white transition-colors"
                >
                  Buy Properties
                </a>
              </li>
              <li>
                <a
                  href="#listings"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateRent();
                  }}
                  className="hover:text-white transition-colors"
                >
                  Rent Properties
                </a>
              </li>
              <li>
                <a href="#post-property" className="hover:text-white transition-colors">
                  Post Your Property
                </a>
              </li>
              <li>
                <a href="#emi-calculator" className="hover:text-white transition-colors">
                  Home Loan EMI Calculator
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-[#F59E0B] transition-colors cursor-pointer"
                >
                  Principal Broker Admin Login
                </button>
              </li>
            </ul>
          </div>

          {/* Core Delhi NCR Service Zones */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-white">Service Localities</h3>
            <ul className="grid grid-cols-2 gap-2.5 text-sm">
              {FEATURED_LOCATIONS.map((loc) => (
                <li key={loc}>
                  <button
                    type="button"
                    onClick={() => onSelectLocation(loc)}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    Properties in {loc}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} {AGENCY_NAME}. All rights reserved. Principal Broker:{' '}
            {PRINCIPAL_BROKER}.
          </p>
          <p>Direct Phone &amp; WhatsApp: {BROKER_PHONE_DISPLAY}</p>
        </div>
      </div>
    </footer>
  );
}

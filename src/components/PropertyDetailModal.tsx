import { FormEvent, useEffect, useState } from 'react';
import {
  X,
  MapPin,
  ShieldCheck,
  Check,
  Phone,
  MessageCircle,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { PropertyListing, SiteVisitLead } from '../types/realEstate';
import {
  BROKER_PHONE_DISPLAY,
  BROKER_PHONE_RAW,
  PRINCIPAL_BROKER,
  buildWhatsAppUrl,
  formatIndianPrice,
  getCooldownRemainingSeconds,
  isValidIndianPhone,
  normalizeIndianPhone,
  recordSubmissionCooldown,
  sanitizeText,
} from '../lib/security';
import { SmartPropertyImage } from './SmartPropertyImage';

interface PropertyDetailModalProps {
  property: PropertyListing | null;
  onClose: () => void;
  onBookSiteVisit: (lead: SiteVisitLead) => Promise<void>;
}

const TIME_SLOTS = [
  '10:00 AM – 12:00 PM',
  '12:00 PM – 02:00 PM',
  '03:00 PM – 05:00 PM',
  '05:00 PM – 07:00 PM',
];

function getTomorrowIsoDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
}

function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

export function PropertyDetailModal({
  property,
  onClose,
  onBookSiteVisit,
}: PropertyDetailModalProps) {
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTomorrowIsoDate());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [honeypot, setHoneypot] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedLead, setSubmittedLead] = useState<SiteVisitLead | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    if (!property) return;
    setBuyerName('');
    setBuyerPhone('');
    setPreferredDate(getTomorrowIsoDate());
    setTimeSlot(TIME_SLOTS[0]);
    setHoneypot('');
    setErrorMsg('');
    setSubmittedLead(null);
    setActivePhotoIndex(0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [property, onClose]);

  if (!property) return null;

  const isSale = property.listingType === 'sale';
  const formattedPrice = formatIndianPrice(property.priceInr, property.listingType);

  const whatsappInquiry = buildWhatsAppUrl(
    BROKER_PHONE_RAW,
    `Hi ${PRINCIPAL_BROKER}, I viewed "${property.title}" in ${property.locality} (${formattedPrice}) on Aaditya Properties and would like to schedule a site visit.`
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Silent bot rejection if hidden honeypot field is filled
    if (honeypot.trim().length > 0) {
      return;
    }

    const cooldownLeft = getCooldownRemainingSeconds('site_visit');
    if (cooldownLeft > 0) {
      setErrorMsg(
        `Please wait ${cooldownLeft} seconds before submitting another site visit request.`
      );
      return;
    }

    const cleanName = sanitizeText(buyerName, 80);
    const normalizedPhone = normalizeIndianPhone(buyerPhone);

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!isValidIndianPhone(normalizedPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    if (!preferredDate || preferredDate < getTodayIsoDate()) {
      setErrorMsg('Please choose today or an upcoming preferred visit date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const lead: SiteVisitLead = {
        id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        propertyId: property.id,
        propertyTitle: property.title,
        propertyLocality: property.locality,
        listingType: property.listingType,
        buyerName: cleanName,
        buyerPhone: normalizedPhone,
        preferredDate,
        timeSlot: sanitizeText(timeSlot, 40),
        createdAt: new Date().toISOString(),
      };

      await onBookSiteVisit(lead);
      recordSubmissionCooldown('site_visit');
      setSubmittedLead(lead);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your visit request to Supabase.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0F172A]/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl">
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider text-white shrink-0 ${
                isSale ? 'bg-[#059669]' : 'bg-[#1D4ED8]'
              }`}
            >
              {isSale ? 'FOR SALE' : 'FOR RENT'}
            </span>
            <h2
              id="property-modal-title"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] truncate"
            >
              {property.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details modal"
            className="w-9 h-9 rounded-lg border border-slate-200 text-slate-500 hover:text-[#0F172A] hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: 2-Column Responsive Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Visual, Overview & Amenities */}
          <div className="lg:col-span-7 p-5 sm:p-7 space-y-6 border-b lg:border-b-0 lg:border-r border-slate-200">
            <div className="space-y-3">
              <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden">
                <SmartPropertyImage
                  src={
                    property.galleryUrls && property.galleryUrls[activePhotoIndex]
                      ? property.galleryUrls[activePhotoIndex]
                      : property.imageUrl
                  }
                  fallbackSrc={property.fallbackImageUrl}
                  alt={property.title}
                />
                {property.verifiedByAaditya && (
                  <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A]/85 text-white text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                    <span>Physically Verified by {PRINCIPAL_BROKER}</span>
                  </div>
                )}
              </div>

              {property.galleryUrls && property.galleryUrls.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {property.galleryUrls.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      aria-label={`View property photo ${idx + 1}`}
                      className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-colors cursor-pointer ${
                        activePhotoIndex === idx ? 'border-[#D97706]' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <SmartPropertyImage
                        src={url}
                        fallbackSrc={property.fallbackImageUrl}
                        alt={`${property.title} thumbnail ${idx + 1}`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Price & Location Summary */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-3xl font-extrabold text-[#0F172A] tabular-nums">
                  {formattedPrice}
                </p>
                <span className="text-sm font-medium text-slate-500">{property.category}</span>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                <span>
                  {property.locality}
                  {property.subLocality ? ` · ${property.subLocality}` : ''}
                </span>
              </p>
            </div>

            {/* Key Specifications Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Area</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                  {property.area.toLocaleString('en-IN')} {property.areaUnit}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Configuration</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                  {property.bhk || property.category}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Possession</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                  {property.possession || 'Ready to Move'}
                </p>
              </div>
              {property.facing && (
                <div>
                  <p className="text-xs text-slate-500">Facing</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{property.facing}</p>
                </div>
              )}
              {property.furnishing && (
                <div>
                  <p className="text-xs text-slate-500">Furnishing</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {property.furnishing}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-slate-500">Listing Status</p>
                <p className="text-sm font-semibold text-[#059669] mt-0.5">Approved &amp; Active</p>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] mb-2">
                Property Overview
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{property.description}</p>
            </div>

            {/* Amenities */}
            {property.amenities.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-bold text-[#0F172A] mb-3">
                  Key Amenities &amp; Highlights
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {property.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <Check className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Broker Card & Free Site Visit Booking Form */}
          <div className="lg:col-span-5 p-5 sm:p-7 bg-[#F8FAFC] flex flex-col justify-between space-y-6">
            {/* Broker Card */}
            <div className="bg-[#0F172A] text-white rounded-xl p-5">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center font-display text-lg font-bold text-[#F59E0B] shrink-0">
                  A
                </div>
                <div>
                  <p className="text-xs text-slate-300">Principal Broker</p>
                  <h3 className="font-display text-base font-bold text-white">
                    {PRINCIPAL_BROKER} · Aaditya Properties
                  </h3>
                  <p className="text-sm font-medium text-[#34D399] tabular-nums mt-0.5">
                    {BROKER_PHONE_DISPLAY}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:+${BROKER_PHONE_RAW}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white text-[#0F172A] hover:bg-slate-100 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Call Now</span>
                </a>
                <a
                  href={whatsappInquiry}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Book a Free Site Visit Form */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                Book a Free Site Visit
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Schedule a guided in-person tour with Aaditya. Zero brokerage charge for visits.
              </p>

              {submittedLead ? (
                <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">
                        Site Visit Confirmed for {submittedLead.buyerName}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Scheduled for <span className="font-semibold">{submittedLead.preferredDate}</span>{' '}
                        ({submittedLead.timeSlot}). Aaditya will reach out on{' '}
                        <span className="font-semibold tabular-nums">+91 {submittedLead.buyerPhone}</span>.
                      </p>
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      BROKER_PHONE_RAW,
                      `Hi Aaditya, I just booked a site visit for "${property.title}" on ${submittedLead.preferredDate} (${submittedLead.timeSlot}). My name is ${submittedLead.buyerName} (${submittedLead.buyerPhone}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send Confirmation on WhatsApp</span>
                  </a>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
                  {/* Hidden Honeypot Anti-Spam Field */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="visit-website-field">Website</label>
                    <input
                      id="visit-website-field"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="visit-buyer-name"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Your Full Name *
                    </label>
                    <input
                      id="visit-buyer-name"
                      type="text"
                      required
                      maxLength={80}
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="e.g., Rohit Sharma"
                      className="w-full h-10 px-3.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="visit-buyer-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      10-Digit Indian Mobile Number *
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 text-sm font-medium text-slate-600 bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg tabular-nums">
                        +91
                      </span>
                      <input
                        id="visit-buyer-phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="98XXXXXXXX"
                        className="w-full h-10 px-3.5 text-sm rounded-r-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="visit-date"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Preferred Date *
                      </label>
                      <div className="relative">
                        <Calendar
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="visit-date"
                          type="date"
                          required
                          min={getTodayIsoDate()}
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full h-10 pl-9 pr-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="visit-slot"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Time Slot *
                      </label>
                      <div className="relative">
                        <Clock
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <select
                          id="visit-slot"
                          value={timeSlot}
                          onChange={(e) => setTimeSlot(e.target.value)}
                          className="w-full h-10 pl-9 pr-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none cursor-pointer"
                        >
                          {TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isSubmitting ? 'Booking Site Visit...' : 'Confirm Free Site Visit'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

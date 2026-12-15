import { MapPin, ShieldCheck, MessageCircle, ArrowUpRight } from 'lucide-react';
import { PropertyListing } from '../types/realEstate';
import { BROKER_PHONE_RAW, buildWhatsAppUrl, formatIndianPrice } from '../lib/security';
import { SmartPropertyImage } from './SmartPropertyImage';

interface PropertyCardProps {
  property: PropertyListing;
  onSelectProperty: (property: PropertyListing) => void;
}

export function PropertyCard({ property, onSelectProperty }: PropertyCardProps) {
  const isSale = property.listingType === 'sale';
  const formattedPrice = formatIndianPrice(property.priceInr, property.listingType);

  const whatsappMessage = `Hi Aaditya, I am interested in "${property.title}" (${
    isSale ? 'For Sale' : 'For Rent'
  }) in ${property.locality} listed at ${formattedPrice}. Please share details and site visit availability.`;

  const whatsappHref = buildWhatsAppUrl(BROKER_PHONE_RAW, whatsappMessage);

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5">
      {/* 4:3 Image Header */}
      <div
        onClick={() => onSelectProperty(property)}
        className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer"
      >
        <SmartPropertyImage
          src={property.imageUrl}
          fallbackSrc={property.fallbackImageUrl}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />

        {/* Measured subtle scrim for overlay legibility */}
        <div
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/25 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        {/* Listing Type Badge (Emerald for Sale, Royal Blue for Rent) */}
        <span
          className={`absolute top-3.5 left-3.5 px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider text-white shadow-sm ${
            isSale ? 'bg-[#059669]' : 'bg-[#1D4ED8]'
          }`}
        >
          {isSale ? 'FOR SALE' : 'FOR RENT'}
        </span>

        {/* Verified by Aaditya Tag */}
        {property.verifiedByAaditya && (
          <span className="absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <ShieldCheck className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
            <span>Verified by Aaditya</span>
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Price & Category Line */}
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-2xl font-extrabold text-[#0F172A] tabular-nums tracking-tight">
            {formattedPrice}
          </p>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
            {property.category}
          </span>
        </div>

        {/* Title */}
        <h3 className="mt-2 font-display text-base font-bold text-[#0F172A] leading-snug line-clamp-2 group-hover:text-[#D97706] transition-colors">
          <button
            type="button"
            onClick={() => onSelectProperty(property)}
            className="text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {property.title}
          </button>
        </h3>

        {/* Location */}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
          <span className="truncate">
            {property.locality}
            {property.subLocality ? ` · ${property.subLocality}` : ''}
          </span>
        </p>

        {/* Clean Unboxed Specs Metadata Row */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600 tabular-nums">
          {property.bhk && <span>{property.bhk}</span>}
          {property.bhk && <span aria-hidden="true" className="text-slate-300">·</span>}
          <span>
            {property.area.toLocaleString('en-IN')} {property.areaUnit}
          </span>
          {property.possession && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{property.possession}</span>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-5 pt-1 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectProperty(property)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Details &amp; Visit</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#059669]/30 bg-[#059669]/5 hover:bg-[#059669] text-[#059669] hover:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp Aaditya</span>
          </a>
        </div>
      </div>
    </article>
  );
}

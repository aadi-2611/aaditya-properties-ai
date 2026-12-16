import { FormEvent, useState } from 'react';
import { CheckCircle2, AlertCircle, ShieldCheck, Upload, Loader2 } from 'lucide-react';
import {
  AreaUnit,
  ListingType,
  PropertyCategory,
  PropertyListing,
} from '../types/realEstate';
import {
  FEATURED_LOCATIONS,
  LOCAL_CATEGORY_IMAGES,
  PROPERTY_CATEGORIES,
} from '../data/properties';
import {
  formatIndianPrice,
  getCooldownRemainingSeconds,
  isValidIndianPhone,
  normalizeIndianPhone,
  parsePositiveNumber,
  recordSubmissionCooldown,
  sanitizeText,
} from '../lib/security';
import { uploadPropertyImagesToSupabase } from '../lib/supabaseClient';
import { PropertyPhotoUploader, SelectedPhotoItem } from './PropertyPhotoUploader';

interface PostPropertySectionProps {
  onSubmitPendingProperty: (listing: PropertyListing) => Promise<void>;
}

export function PostPropertySection({ onSubmitPendingProperty }: PostPropertySectionProps) {
  const [listingType, setListingType] = useState<ListingType>('sale');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('Flat/Apartment');
  const [locality, setLocality] = useState('Pitampura');
  const [priceInput, setPriceInput] = useState('');
  const [areaInput, setAreaInput] = useState('');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sq. ft.');
  const [bhk, setBhk] = useState('3 BHK');
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhotoItem[]>([]);
  const [description, setDescription] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState('');
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsedPricePreview = parsePositiveNumber(priceInput);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Silently block automated spam bots that populate hidden honeypot field
    if (honeypot.trim().length > 0) {
      return;
    }

    const cooldownLeft = getCooldownRemainingSeconds('post_property');
    if (cooldownLeft > 0) {
      setErrorMsg(
        `Please wait ${cooldownLeft} seconds before submitting another property listing.`
      );
      return;
    }

    const cleanTitle = sanitizeText(title, 120);
    const cleanLocality = sanitizeText(locality, 80);
    const cleanBhk = sanitizeText(bhk, 40);
    const cleanDesc = sanitizeText(
      description ||
        `Owner-submitted ${category} in ${cleanLocality}. Pending physical inspection and title verification by Aaditya.`,
      450
    );
    const cleanOwnerName = sanitizeText(ownerName, 80);
    const normalizedPhone = normalizeIndianPhone(ownerPhone);

    if (cleanTitle.length < 6) {
      setErrorMsg('Please enter a descriptive property title (at least 6 characters).');
      return;
    }

    if (cleanLocality.length < 2) {
      setErrorMsg('Please enter a valid locality or sector name.');
      return;
    }

    const validPrice = parsePositiveNumber(priceInput);
    if (!validPrice) {
      setErrorMsg('Please enter a valid positive price in ₹ (numbers only).');
      return;
    }

    const validArea = parsePositiveNumber(areaInput, 1_000_000);
    if (!validArea) {
      setErrorMsg('Please enter a valid positive area value.');
      return;
    }

    if (selectedPhotos.length === 0) {
      setErrorMsg('Please choose at least one property photo from your gallery.');
      return;
    }

    if (cleanOwnerName.length < 2) {
      setErrorMsg('Please enter the property owner name.');
      return;
    }

    if (!isValidIndianPhone(normalizedPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    const fallbackImg = LOCAL_CATEGORY_IMAGES[category];

    setIsSubmitting(true);
    setIsUploadingPhotos(true);
    try {
      const uploadResult = await uploadPropertyImagesToSupabase(
        selectedPhotos.map((item) => item.file)
      );
      setIsUploadingPhotos(false);

      if (!uploadResult.ok || uploadResult.urls.length === 0) {
        setErrorMsg(
          uploadResult.error || 'Could not upload property photos. Please try again.'
        );
        return;
      }

      const newListing: PropertyListing = {
        id: `prop-owner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        listingType,
        title: cleanTitle,
        category,
        locality: cleanLocality,
        priceInr: validPrice,
        area: validArea,
        areaUnit,
        bhk: cleanBhk || category,
        possession: 'Subject to Verification',
        description: cleanDesc,
        amenities: [
          'Direct Owner Listing',
          'Title Verification Scheduled',
          'Site Visit via Aaditya',
        ],
        imageUrl: uploadResult.urls[0],
        fallbackImageUrl: fallbackImg,
        galleryUrls: uploadResult.urls,
        verifiedByAaditya: false,
        status: 'pending', // Strictly pending until approved by Admin
        ownerName: cleanOwnerName,
        ownerPhone: normalizedPhone,
        createdAt: new Date().toISOString(),
      };

      await onSubmitPendingProperty(newListing);
      recordSubmissionCooldown('post_property');
      selectedPhotos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setSelectedPhotos([]);
      setSubmittedTitle(cleanTitle);
      setTitle('');
      setPriceInput('');
      setAreaInput('');
      setDescription('');
      setOwnerName('');
      setOwnerPhone('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your listing to Supabase.'
      );
    } finally {
      setIsUploadingPhotos(false);
      setIsSubmitting(false);
    }
  };

  return (
    <section id="post-property" className="py-16 sm:py-24 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Editorial Verification Process */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#D97706] tracking-wide mb-2">
                For Property Owners · Zero Spam Guarantee
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight [text-wrap:balance]">
                List Your Property Directly with Aaditya Properties
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Reach verified buyers and corporate tenants across Delhi NCR. Every owner submission
                goes through a mandatory verification review before going live.
              </p>
            </div>

            <ol className="space-y-5 pt-2">
              <li className="flex gap-4">
                <span className="font-display text-sm font-extrabold text-[#D97706] tabular-nums pt-0.5">
                  01.
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Submit Property Details
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Share pricing, area, locality, and owner contact details. New listings enter a
                    private pending queue immediately.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="font-display text-sm font-extrabold text-[#D97706] tabular-nums pt-0.5">
                  02.
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Verification by Principal Broker Aaditya
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Aaditya reviews ownership documents, verifies asking price against local circle
                    rates, and screens out duplicate brokers.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="font-display text-sm font-extrabold text-[#D97706] tabular-nums pt-0.5">
                  03.
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Published Live with Verified Seal
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Once approved in the Admin Panel, your listing publishes live with the
                    &ldquo;Verified by Aaditya&rdquo; seal and qualified site visits begin.
                  </p>
                </div>
              </li>
            </ol>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 leading-relaxed">
                Your owner phone number is never exposed publicly on the storefront. Only Principal
                Broker Aaditya can view owner contact details during verification.
              </p>
            </div>
          </div>

          {/* Right Column: Validated Post Property Form */}
          <div className="lg:col-span-7 bg-[#F8FAFC] rounded-2xl border border-slate-200 p-6 sm:p-8">
            {submittedTitle ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#059669] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  Property Submitted for Admin Approval
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  &ldquo;<span className="font-semibold text-[#0F172A]">{submittedTitle}</span>&rdquo;
                  has been saved with status <span className="font-semibold text-[#D97706]">Pending</span>.
                  It remains hidden from public listings until Principal Broker Aaditya approves and
                  publishes it from the Admin Panel.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedTitle('')}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Submit Another Property
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Hidden Honeypot Anti-Spam Input */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="post-company-website">Company Website</label>
                  <input
                    id="post-company-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Listing Type Toggle */}
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-2">
                    Listing Type *
                  </span>
                  <div className="grid grid-cols-2 gap-2.5 p-1 bg-white border border-slate-200 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setListingType('sale')}
                      className={`py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                        listingType === 'sale'
                          ? 'bg-[#059669] text-white'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      For Sale
                    </button>
                    <button
                      type="button"
                      onClick={() => setListingType('rent')}
                      className={`py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                        listingType === 'rent'
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      For Rent
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label
                    htmlFor="post-title"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Property Title *
                  </label>
                  <input
                    id="post-title"
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., 3 BHK Park-Facing Builder Floor with Lift in Pitampura"
                    className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none"
                  />
                </div>

                {/* Category & Locality */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="post-category"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Property Category *
                    </label>
                    <select
                      id="post-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none cursor-pointer"
                    >
                      {PROPERTY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="post-locality"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Locality / Sector *
                    </label>
                    <input
                      id="post-locality"
                      type="text"
                      list="post-locality-options"
                      required
                      maxLength={80}
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="e.g., Rohini Sector 13"
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                    <datalist id="post-locality-options">
                      {FEATURED_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Price, Area, Unit & Config */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="post-price"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {listingType === 'sale' ? 'Expected Price (₹) *' : 'Monthly Rent (₹) *'}
                    </label>
                    <input
                      id="post-price"
                      type="number"
                      min={1}
                      required
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value)}
                      placeholder={listingType === 'sale' ? '13500000' : '42000'}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                    />
                    {parsedPricePreview && (
                      <p className="text-[11px] font-semibold text-[#059669] mt-1 tabular-nums">
                        Displays as {formatIndianPrice(parsedPricePreview, listingType)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="post-area"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Area *
                    </label>
                    <div className="flex">
                      <input
                        id="post-area"
                        type="number"
                        min={1}
                        required
                        value={areaInput}
                        onChange={(e) => setAreaInput(e.target.value)}
                        placeholder="1850"
                        className="w-full h-11 px-3 text-sm rounded-l-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                      />
                      <select
                        aria-label="Area Unit"
                        value={areaUnit}
                        onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                        className="h-11 px-2 text-xs font-medium rounded-r-xl border border-l-0 border-slate-200 bg-slate-100 text-[#0F172A] cursor-pointer"
                      >
                        <option value="sq. ft.">sq. ft.</option>
                        <option value="sq. yds.">sq. yds.</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="post-bhk"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      BHK / Spec
                    </label>
                    <input
                      id="post-bhk"
                      type="text"
                      maxLength={40}
                      value={bhk}
                      onChange={(e) => setBhk(e.target.value)}
                      placeholder="e.g., 3 BHK, Corner Plot"
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Direct Gallery Photo Upload (Supabase Storage) */}
                <PropertyPhotoUploader
                  photos={selectedPhotos}
                  onChangePhotos={setSelectedPhotos}
                  onError={setErrorMsg}
                  isUploading={isUploadingPhotos}
                  disabled={isSubmitting}
                />

                {/* Optional Brief Description */}
                <div>
                  <label
                    htmlFor="post-description"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Key Highlights (Optional)
                  </label>
                  <textarea
                    id="post-description"
                    rows={2}
                    maxLength={400}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Floor number, parking, metro distance, freehold status..."
                    className="w-full p-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none resize-none"
                  />
                </div>

                {/* Owner Details */}
                <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="post-owner-name"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Owner Full Name *
                    </label>
                    <input
                      id="post-owner-name"
                      type="text"
                      required
                      maxLength={80}
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g., Suresh Aggarwal"
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="post-owner-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Owner 10-Digit Mobile *
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 text-sm font-medium text-slate-600 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl tabular-nums">
                        +91
                      </span>
                      <input
                        id="post-owner-phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        value={ownerPhone}
                        onChange={(e) =>
                          setOwnerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="98XXXXXXXX"
                        className="w-full h-11 px-3.5 text-sm rounded-r-xl border border-slate-200 bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isUploadingPhotos ? (
                    <>
                      <Loader2 className="w-4 h-4 text-[#F59E0B] animate-spin" aria-hidden="true" />
                      <span>Uploading photos...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                      <span>
                        {isSubmitting
                          ? 'Submitting for Verification...'
                          : 'Submit Property for Verification'}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

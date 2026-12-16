import { FormEvent, useEffect, useState } from 'react';
import {
  X,
  Shield,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Trash2,
  Phone,
  MessageCircle,
  LogOut,
  AlertCircle,
  Clock,
  Building2,
  Users,
  PlusCircle,
  Loader2,
} from 'lucide-react';
import {
  AdminSession,
  AreaUnit,
  ListingType,
  PropertyCategory,
  PropertyListing,
  SiteVisitLead,
} from '../types/realEstate';
import {
  AUTHORIZED_ADMIN_EMAIL,
  PRINCIPAL_BROKER,
  buildWhatsAppUrl,
  formatIndianPrice,
  isAuthorizedAdminEmail,
  parsePositiveNumber,
  sanitizeText,
} from '../lib/security';
import {
  signInAdminWithPassword,
  uploadPropertyImagesToSupabase,
} from '../lib/supabaseClient';
import { FEATURED_LOCATIONS, LOCAL_CATEGORY_IMAGES, PROPERTY_CATEGORIES } from '../data/properties';
import { SmartPropertyImage } from './SmartPropertyImage';
import { PropertyPhotoUploader, SelectedPhotoItem } from './PropertyPhotoUploader';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: AdminSession | null;
  onAuthenticated: (session: AdminSession) => void;
  onSignOut: () => void;
  properties: PropertyListing[];
  leads: SiteVisitLead[];
  onApproveProperty: (id: string) => Promise<void>;
  onRejectProperty: (id: string) => Promise<void>;
  onDeleteProperty: (id: string) => Promise<void>;
  onAddApprovedProperty: (listing: PropertyListing) => Promise<void>;
}

type AdminTab = 'pending' | 'live' | 'leads' | 'add';

export function AdminPanelModal({
  isOpen,
  onClose,
  session,
  onAuthenticated,
  onSignOut,
  properties,
  leads,
  onApproveProperty,
  onRejectProperty,
  onDeleteProperty,
  onAddApprovedProperty,
}: AdminPanelModalProps) {
  const [emailInput, setEmailInput] = useState(AUTHORIZED_ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('pending');
  const [liveFilter, setLiveFilter] = useState<'all' | 'sale' | 'rent'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState('');
  const [actionErrorBanner, setActionErrorBanner] = useState('');

  // Admin "Add Property" form state
  const [newListingType, setNewListingType] = useState<ListingType>('sale');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<PropertyCategory>('Builder Floor');
  const [newLocality, setNewLocality] = useState('Pitampura');
  const [newPriceInput, setNewPriceInput] = useState('');
  const [newAreaInput, setNewAreaInput] = useState('');
  const [newAreaUnit, setNewAreaUnit] = useState<AreaUnit>('sq. ft.');
  const [newBhk, setNewBhk] = useState('3 BHK');
  const [newDescription, setNewDescription] = useState('');
  const [newPhotos, setNewPhotos] = useState<SelectedPhotoItem[]>([]);
  const [adminAddError, setAdminAddError] = useState('');
  const [isAdminUploadingPhotos, setIsAdminUploadingPhotos] = useState(false);
  const [isAdminSavingProperty, setIsAdminSavingProperty] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const pendingProperties = properties.filter((p) => p.status === 'pending');
  const liveProperties = properties.filter((p) => p.status === 'approved');
  const liveSaleCount = liveProperties.filter((p) => p.listingType === 'sale').length;
  const liveRentCount = liveProperties.filter((p) => p.listingType === 'rent').length;
  const filteredLiveProperties =
    liveFilter === 'all'
      ? liveProperties
      : liveProperties.filter((p) => p.listingType === liveFilter);

  const handlePasswordSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!isAuthorizedAdminEmail(emailInput)) {
      setAuthError('Unauthorized Admin Email');
      return;
    }

    if (!passwordInput || passwordInput.length < 6) {
      setAuthError('Please enter your admin password (at least 6 characters).');
      return;
    }

    setIsLoadingAuth(true);
    try {
      const result = await signInAdminWithPassword(emailInput, passwordInput);
      if (!result.ok || !result.session) {
        setAuthError(result.message);
        return;
      }
      onAuthenticated(result.session);
      setPasswordInput('');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const triggerBanner = (msg: string) => {
    setActionErrorBanner('');
    setActionBanner(msg);
    setTimeout(() => {
      setActionBanner((prev) => (prev === msg ? '' : prev));
    }, 4000);
  };

  const triggerErrorBanner = (err: unknown, fallback: string) => {
    setActionBanner('');
    setActionErrorBanner(err instanceof Error && err.message ? err.message : fallback);
  };

  const handleApprove = async (item: PropertyListing) => {
    try {
      await onApproveProperty(item.id);
      triggerBanner(`Approved & published "${item.title}" to the live Supabase portal.`);
    } catch (err) {
      triggerErrorBanner(err, 'Failed to approve property in Supabase.');
    }
  };

  const handleReject = async (item: PropertyListing) => {
    try {
      await onRejectProperty(item.id);
      triggerBanner(`Rejected pending listing "${item.title}".`);
    } catch (err) {
      triggerErrorBanner(err, 'Failed to reject property in Supabase.');
    }
  };

  const handleDelete = async (item: PropertyListing) => {
    try {
      await onDeleteProperty(item.id);
      setConfirmDeleteId(null);
      triggerBanner(`Removed "${item.title}" from live listings.`);
    } catch (err) {
      triggerErrorBanner(err, 'Failed to delete property in Supabase.');
    }
  };

  const handleAdminAddProperty = async (e: FormEvent) => {
    e.preventDefault();
    setAdminAddError('');

    const cleanTitle = sanitizeText(newTitle, 120);
    const cleanLocality = sanitizeText(newLocality, 80);
    const cleanBhk = sanitizeText(newBhk, 40);
    const cleanDesc = sanitizeText(
      newDescription ||
        `Verified ${newCategory} in ${cleanLocality}, inspected and listed directly by Principal Broker ${PRINCIPAL_BROKER}.`,
      450
    );

    if (cleanTitle.length < 6) {
      setAdminAddError('Please enter a property title (at least 6 characters).');
      return;
    }

    if (cleanLocality.length < 2) {
      setAdminAddError('Please enter a valid locality or sector name.');
      return;
    }

    const validPrice = parsePositiveNumber(newPriceInput);
    if (!validPrice) {
      setAdminAddError('Please enter a valid positive price in ₹.');
      return;
    }

    const validArea = parsePositiveNumber(newAreaInput, 1_000_000);
    if (!validArea) {
      setAdminAddError('Please enter a valid positive area.');
      return;
    }

    if (newPhotos.length === 0) {
      setAdminAddError('Please choose at least one property photo from your gallery.');
      return;
    }

    const fallbackImg = LOCAL_CATEGORY_IMAGES[newCategory];
    setIsAdminSavingProperty(true);
    setIsAdminUploadingPhotos(true);

    try {
      const uploadResult = await uploadPropertyImagesToSupabase(
        newPhotos.map((item) => item.file)
      );
      setIsAdminUploadingPhotos(false);

      if (!uploadResult.ok || uploadResult.urls.length === 0) {
        setAdminAddError(
          uploadResult.error || 'Failed to upload property photos. Please try again.'
        );
        return;
      }

      const createdListing: PropertyListing = {
        id: `prop-admin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        listingType: newListingType,
        title: cleanTitle,
        category: newCategory,
        locality: cleanLocality,
        priceInr: validPrice,
        area: validArea,
        areaUnit: newAreaUnit,
        bhk: cleanBhk || newCategory,
        possession: 'Ready to Move',
        description: cleanDesc,
        amenities: [
          'Verified by Aaditya',
          'Direct Site Visit Available',
          'Clear Title Documentation',
        ],
        imageUrl: uploadResult.urls[0],
        fallbackImageUrl: fallbackImg,
        galleryUrls: uploadResult.urls,
        verifiedByAaditya: true,
        status: 'approved',
        createdAt: new Date().toISOString(),
      };

      await onAddApprovedProperty(createdListing);
      newPhotos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setNewPhotos([]);
      setNewTitle('');
      setNewPriceInput('');
      setNewAreaInput('');
      setNewDescription('');
      setActiveTab('live');
      triggerBanner(`Published "${cleanTitle}" directly to live Supabase listings.`);
    } catch (err) {
      setAdminAddError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to publish property to Supabase.'
      );
    } finally {
      setIsAdminUploadingPhotos(false);
      setIsAdminSavingProperty(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0F172A]/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-[#F8FAFC] rounded-2xl border border-slate-200 shadow-2xl">
        {/* Top Modal Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-[#0F172A] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <Shield className="w-5 h-5 text-[#F59E0B] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="admin-panel-title"
                className="font-display text-base sm:text-lg font-bold truncate"
              >
                Aaditya Properties · Admin Control Center
              </h2>
              {session && (
                <p className="text-xs text-slate-300 truncate">
                  Signed in as {session.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {session && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Unauthenticated: Supabase Email & Password Admin Login Screen */}
        {!session ? (
          <div className="p-6 sm:p-12 flex items-center justify-center">
            <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-[#0F172A] text-[#F59E0B] flex items-center justify-center mb-5">
                <Lock className="w-6 h-6" />
              </div>

              <h3 className="font-display text-xl font-extrabold text-[#0F172A]">
                Principal Broker Admin Sign In
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Supabase Email &amp; Password authentication restricted strictly to Principal Broker{' '}
                <span className="font-semibold text-[#0F172A]">{PRINCIPAL_BROKER}</span>.
              </p>

              <form onSubmit={handlePasswordSignIn} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-email-input"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Authorized Admin Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-email-input"
                      type="email"
                      autoComplete="username"
                      required
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="jhaa70250@gmail.com"
                      className="w-full h-11 pl-10 pr-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password-input"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Admin Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Enter your Supabase Auth password"
                      className="w-full h-11 pl-10 pr-11 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoadingAuth}
                  className="w-full h-11 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isLoadingAuth ? 'Signing In...' : 'Sign In to Admin Panel'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* Authenticated Admin Dashboard */
          <div className="p-5 sm:p-7 space-y-6">
            {/* Stats Overview Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-medium text-slate-500">Pending Approvals</p>
                <p className="font-display text-2xl font-extrabold text-[#D97706] mt-1 tabular-nums">
                  {pendingProperties.length}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-medium text-slate-500">Live For Sale</p>
                <p className="font-display text-2xl font-extrabold text-[#059669] mt-1 tabular-nums">
                  {liveSaleCount}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-medium text-slate-500">Live For Rent</p>
                <p className="font-display text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
                  {liveRentCount}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-medium text-slate-500">Site Visit Leads</p>
                <p className="font-display text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
                  {leads.length}
                </p>
              </div>
            </div>

            {actionBanner && (
              <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                <span>{actionBanner}</span>
              </div>
            )}

            {actionErrorBanner && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-700"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{actionErrorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionErrorBanner('')}
                  aria-label="Dismiss error"
                  className="text-red-500 hover:text-red-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Dashboard Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab('pending')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'pending'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Clock className="w-4 h-4 text-[#F59E0B]" />
                <span>Pending Approvals ({pendingProperties.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('live')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'live'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Building2 className="w-4 h-4 text-[#34D399]" />
                <span>Manage Live Listings ({liveProperties.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('leads')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'leads'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Users className="w-4 h-4 text-sky-400" />
                <span>Site Visit Leads ({leads.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('add')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'add'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <PlusCircle className="w-4 h-4 text-[#F59E0B]" />
                <span>Add Property</span>
              </button>
            </div>

            {/* Tab 1: Pending Approvals */}
            {activeTab === 'pending' && (
              <div className="space-y-4">
                {pendingProperties.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                    <p className="font-display text-base font-bold text-[#0F172A]">
                      All caught up — zero pending property submissions
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      New owner listings submitted via &ldquo;Post Property&rdquo; will appear here
                      for verification before going live.
                    </p>
                  </div>
                ) : (
                  pendingProperties.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row gap-5 items-start lg:items-center justify-between"
                    >
                      <div className="flex flex-col sm:flex-row gap-4 items-start min-w-0 flex-1">
                        <div className="w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden shrink-0">
                          <SmartPropertyImage
                            src={item.imageUrl}
                            fallbackSrc={item.fallbackImageUrl}
                            alt={item.title}
                          />
                        </div>
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <span
                              className={`px-2 py-0.5 rounded text-white ${
                                item.listingType === 'sale' ? 'bg-[#059669]' : 'bg-[#1D4ED8]'
                              }`}
                            >
                              {item.listingType === 'sale' ? 'FOR SALE' : 'FOR RENT'}
                            </span>
                            <span className="text-[#D97706]">Pending Review</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">{item.category}</span>
                          </div>

                          <h4 className="font-display text-base font-bold text-[#0F172A]">
                            {item.title}
                          </h4>

                          <p className="text-sm text-slate-600 tabular-nums">
                            <span className="font-bold text-[#0F172A]">
                              {formatIndianPrice(item.priceInr, item.listingType)}
                            </span>{' '}
                            · {item.area.toLocaleString('en-IN')} {item.areaUnit} · {item.locality}
                          </p>

                          <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span>
                              Owner:{' '}
                              <strong className="text-[#0F172A]">
                                {item.ownerName || 'Not provided'}
                              </strong>
                            </span>
                            {item.ownerPhone && (
                              <a
                                href={`tel:+91${item.ownerPhone}`}
                                className="inline-flex items-center gap-1 font-semibold text-[#059669] hover:underline tabular-nums"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>+91 {item.ownerPhone}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 w-full lg:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApprove(item)}
                          className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve &amp; Publish</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(item)}
                          className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-600 text-red-700 hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 2: Manage Live Listings */}
            {activeTab === 'live' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {(['all', 'sale', 'rent'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setLiveFilter(type)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        liveFilter === type
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {type === 'all' ? 'All Live' : type === 'sale' ? 'For Sale' : 'For Rent'}
                    </button>
                  ))}
                </div>

                {filteredLiveProperties.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    No active listings in this category.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredLiveProperties.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0">
                            <SmartPropertyImage
                              src={item.imageUrl}
                              fallbackSrc={item.fallbackImageUrl}
                              alt={item.title}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span
                                className={`font-bold ${
                                  item.listingType === 'sale'
                                    ? 'text-[#059669]'
                                    : 'text-[#1D4ED8]'
                                }`}
                              >
                                {item.listingType === 'sale' ? 'FOR SALE' : 'FOR RENT'}
                              </span>
                              <span className="text-slate-300">·</span>
                              <span className="text-slate-500">{item.locality}</span>
                            </div>
                            <h4 className="font-display text-sm font-bold text-[#0F172A] truncate mt-0.5">
                              {item.title}
                            </h4>
                            <p className="text-xs font-semibold text-slate-600 tabular-nums mt-0.5">
                              {formatIndianPrice(item.priceInr, item.listingType)} ·{' '}
                              {item.area.toLocaleString('en-IN')} {item.areaUnit}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {confirmDeleteId === item.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-3 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Site Visit Leads */}
            {activeTab === 'leads' && (
              <div className="space-y-3">
                {leads.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    No buyer site visit bookings recorded yet.
                  </div>
                ) : (
                  leads.map((lead) => {
                    const replyHref = buildWhatsAppUrl(
                      lead.buyerPhone,
                      `Hello ${lead.buyerName}, this is ${PRINCIPAL_BROKER} from Aaditya Properties confirming your site visit request for "${lead.propertyTitle}" (${lead.propertyLocality}) on ${lead.preferredDate} (${lead.timeSlot}).`
                    );
                    return (
                      <div
                        key={lead.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-[#0F172A] text-sm">
                              {lead.buyerName}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-[#059669] tabular-nums">
                              +91 {lead.buyerPhone}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-700 truncate">
                            Property: <span className="text-[#0F172A]">{lead.propertyTitle}</span> (
                            {lead.propertyLocality})
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Preferred Visit: <strong className="text-slate-700">{lead.preferredDate}</strong> ·{' '}
                            {lead.timeSlot}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <a
                            href={`tel:+91${lead.buyerPhone}`}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#34D399]" />
                            <span>Call Buyer</span>
                          </a>
                          <a
                            href={replyHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 4: Admin Direct Add Property (Supabase Storage Upload) */}
            {activeTab === 'add' && (
              <form
                onSubmit={handleAdminAddProperty}
                className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5"
                noValidate
              >
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">
                    Add &amp; Publish Verified Property
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Properties added here publish immediately with the &ldquo;Verified by
                    Aaditya&rdquo; seal.
                  </p>
                </div>

                {/* Listing Type */}
                <div className="grid grid-cols-2 gap-2.5 p-1 bg-slate-50 border border-slate-200 rounded-xl max-w-sm">
                  <button
                    type="button"
                    onClick={() => setNewListingType('sale')}
                    className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      newListingType === 'sale'
                        ? 'bg-[#059669] text-white'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    For Sale
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewListingType('rent')}
                    className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      newListingType === 'rent'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    For Rent
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label
                      htmlFor="admin-add-title"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Property Title *
                    </label>
                    <input
                      id="admin-add-title"
                      type="text"
                      required
                      maxLength={120}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g., 4 BHK Newly Constructed Builder Floor in Pitampura"
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-add-category"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Property Category *
                    </label>
                    <select
                      id="admin-add-category"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as PropertyCategory)}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none cursor-pointer"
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
                      htmlFor="admin-add-locality"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Locality / Sector *
                    </label>
                    <input
                      id="admin-add-locality"
                      type="text"
                      list="admin-add-localities"
                      required
                      maxLength={80}
                      value={newLocality}
                      onChange={(e) => setNewLocality(e.target.value)}
                      placeholder="e.g., South Delhi"
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                    <datalist id="admin-add-localities">
                      {FEATURED_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="admin-add-price"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {newListingType === 'sale' ? 'Asking Price (₹) *' : 'Monthly Rent (₹) *'}
                    </label>
                    <input
                      id="admin-add-price"
                      type="number"
                      min={1}
                      required
                      value={newPriceInput}
                      onChange={(e) => setNewPriceInput(e.target.value)}
                      placeholder={newListingType === 'sale' ? '24500000' : '55000'}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-add-area"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Area *
                    </label>
                    <div className="flex">
                      <input
                        id="admin-add-area"
                        type="number"
                        min={1}
                        required
                        value={newAreaInput}
                        onChange={(e) => setNewAreaInput(e.target.value)}
                        placeholder="2250"
                        className="w-full h-11 px-3 text-sm rounded-l-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
                      />
                      <select
                        aria-label="Area Unit"
                        value={newAreaUnit}
                        onChange={(e) => setNewAreaUnit(e.target.value as AreaUnit)}
                        className="h-11 px-2 text-xs font-medium rounded-r-xl border border-l-0 border-slate-200 bg-slate-100 text-[#0F172A] cursor-pointer"
                      >
                        <option value="sq. ft.">sq. ft.</option>
                        <option value="sq. yds.">sq. yds.</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-add-bhk"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      BHK / Spec
                    </label>
                    <input
                      id="admin-add-bhk"
                      type="text"
                      maxLength={40}
                      value={newBhk}
                      onChange={(e) => setNewBhk(e.target.value)}
                      placeholder="e.g., 4 BHK"
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Direct Gallery Photo Upload (Supabase Storage) */}
                <PropertyPhotoUploader
                  photos={newPhotos}
                  onChangePhotos={setNewPhotos}
                  onError={setAdminAddError}
                  isUploading={isAdminUploadingPhotos}
                  disabled={isAdminSavingProperty}
                />

                <div>
                  <label
                    htmlFor="admin-add-desc"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Property Description
                  </label>
                  <textarea
                    id="admin-add-desc"
                    rows={2}
                    maxLength={400}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Highlights, floor, lift, parking, facing, freehold status..."
                    className="w-full p-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none resize-none"
                  />
                </div>

                {adminAddError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{adminAddError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isAdminSavingProperty}
                  className="inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isAdminUploadingPhotos ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Uploading photos...</span>
                    </>
                  ) : (
                    <>
                      <PlusCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isAdminSavingProperty
                          ? 'Publishing Property...'
                          : 'Publish Verified Property'}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

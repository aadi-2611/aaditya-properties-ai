import { AdminSession, PropertyListing, SiteVisitLead } from '../types/realEstate';
import { AUTHORIZED_ADMIN_EMAIL, isAuthorizedAdminEmail } from './security';
import {
  isSupabaseConfigured,
  requireSupabaseClient,
  SUPABASE_MISSING_CONFIG_ERROR,
  supabase,
} from './supabase';

export { isSupabaseConfigured, SUPABASE_MISSING_CONFIG_ERROR, supabase };

/**
 * Auth: Sign in Principal Broker using Supabase Email & Password (`supabase.auth.signInWithPassword`).
 * Strictly restricted to `jhaa70250@gmail.com`. Never uses any hardcoded password.
 */
export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; session?: AdminSession; message: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isAuthorizedAdminEmail(normalizedEmail)) {
    return {
      ok: false,
      message: 'Unauthorized Admin Email. Access is restricted strictly to the Principal Broker.',
    };
  }

  if (!password || password.length < 6) {
    return {
      ok: false,
      message: 'Please enter your admin password (at least 6 characters).',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      message: SUPABASE_MISSING_CONFIG_ERROR,
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.session || !data.user) {
      return {
        ok: false,
        message: error?.message || 'Invalid email or password.',
      };
    }

    // Double-check authenticated JWT email strictly matches authorized Principal Broker email
    if (!isAuthorizedAdminEmail(data.user.email || '')) {
      await supabase.auth.signOut();
      return {
        ok: false,
        message: 'Unauthorized Admin Email.',
      };
    }

    return {
      ok: true,
      session: {
        email: AUTHORIZED_ADMIN_EMAIL,
        accessToken: data.session.access_token,
        mode: 'supabase',
        authenticatedAt: new Date().toISOString(),
      },
      message: 'Signed in securely via Supabase Auth.',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error contacting Supabase Auth.',
    };
  }
}

/**
 * Sign out from Supabase Auth and clear in-memory session.
 */
export async function signOutAdmin(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

/**
 * RLS-Compatible Public Read: ALWAYS fetches `status = 'approved'` rows from live Supabase `properties` table.
 * Throws exact `error.message` if Supabase is unconfigured or the query fails.
 */
export async function fetchApprovedPropertiesFromSupabase(): Promise<PropertyListing[]> {
  const client = requireSupabaseClient();

  const { data, error } = await client
    .from('properties')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => mapRowToProperty(row as Record<string, unknown>));
}

/**
 * RLS-Compatible Admin Read: fetches all properties (including pending) from live Supabase `properties` table.
 * Throws exact `error.message` on failure.
 */
export async function fetchAllPropertiesForAdminFromSupabase(
  session: AdminSession
): Promise<PropertyListing[]> {
  if (session.mode !== 'supabase' || !session.accessToken) {
    throw new Error('Admin authentication session required.');
  }

  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => mapRowToProperty(row as Record<string, unknown>));
}

/**
 * RLS-Compatible Admin Read: fetches site visit leads from live Supabase `site_visit_leads` table.
 * Throws exact `error.message` on failure.
 */
export async function fetchLeadsForAdminFromSupabase(
  session: AdminSession
): Promise<SiteVisitLead[]> {
  if (session.mode !== 'supabase' || !session.accessToken) {
    throw new Error('Admin authentication session required.');
  }

  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('site_visit_leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => mapRowToLead(row as Record<string, unknown>));
}

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Uploads selected property image files directly to the Supabase Storage bucket `property-images`
 * using `Date.now() + '-' + sanitizedFileName`, and returns their public URLs via `getPublicUrl`.
 * Throws/returns the exact Supabase error.message on failure without local fallback.
 */
export async function uploadPropertyImagesToSupabase(
  files: File[]
): Promise<{ ok: boolean; urls: string[]; error?: string }> {
  if (!files || files.length === 0) {
    return { ok: true, urls: [] };
  }

  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      return { ok: false, urls: [], error: `"${file.name}" is not a supported image file.` };
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return {
        ok: false,
        urls: [],
        error: `"${file.name}" exceeds the 10 MB photo size limit.`,
      };
    }
  }

  if (!supabase) {
    return { ok: false, urls: [], error: SUPABASE_MISSING_CONFIG_ERROR };
  }

  const uploadedUrls: string[] = [];

  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('property-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      return {
        ok: false,
        urls: uploadedUrls,
        error: uploadError.message,
      };
    }

    const { data: publicUrlData } = supabase.storage
      .from('property-images')
      .getPublicUrl(filePath);

    if (!publicUrlData?.publicUrl) {
      return {
        ok: false,
        urls: uploadedUrls,
        error: `Uploaded "${file.name}", but failed to retrieve public URL.`,
      };
    }

    uploadedUrls.push(publicUrlData.publicUrl);
  }

  return { ok: true, urls: uploadedUrls };
}

/**
 * Builds an insert payload matching the exact column names of the Supabase `properties` table.
 */
function buildPropertyDbPayload(
  listing: PropertyListing,
  overrides: { status: 'pending' | 'approved'; verifiedByAaditya: boolean }
) {
  return {
    id: listing.id,
    listing_type: listing.listingType,
    title: listing.title,
    category: listing.category,
    locality: listing.locality,
    sub_locality: listing.subLocality || '',
    price_inr: listing.priceInr,
    area: listing.area,
    area_unit: listing.areaUnit,
    bhk: listing.bhk || '',
    description: listing.description,
    amenities: listing.amenities,
    image_url: listing.imageUrl,
    fallback_image_url: listing.fallbackImageUrl,
    verified_by_aaditya: overrides.verifiedByAaditya,
    status: overrides.status,
    owner_name: listing.ownerName || '',
    owner_phone: listing.ownerPhone || '',
    created_at: listing.createdAt,
  };
}

/**
 * RLS-Compatible Public Insert: strictly forces `status: 'pending'` and `verified_by_aaditya: false`.
 * Throws exact `error.message` if Supabase insert fails.
 */
export async function submitPendingPropertyToSupabase(listing: PropertyListing): Promise<void> {
  const client = requireSupabaseClient();

  const payload = buildPropertyDbPayload(listing, {
    status: 'pending',
    verifiedByAaditya: false,
  });

  const { error } = await client.from('properties').insert(payload);

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * RLS-Compatible Admin Insert: allows authenticated Principal Broker (jhaa70250@gmail.com)
 * to publish a verified property directly to Supabase `properties`.
 * Throws exact `error.message` if insert fails.
 */
export async function submitApprovedPropertyByAdminToSupabase(
  listing: PropertyListing,
  session: AdminSession
): Promise<void> {
  if (session.mode !== 'supabase' || !session.accessToken) {
    throw new Error('Admin authentication session required.');
  }

  const client = requireSupabaseClient();
  const payload = buildPropertyDbPayload(listing, {
    status: 'approved',
    verifiedByAaditya: true,
  });

  const { error } = await client.from('properties').insert(payload);

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * RLS-Compatible Public Insert for Site Visit Leads.
 * Throws exact `error.message` if insert fails.
 */
export async function submitSiteVisitLeadToSupabase(lead: SiteVisitLead): Promise<void> {
  const client = requireSupabaseClient();

  const { error } = await client.from('site_visit_leads').insert({
    id: lead.id,
    property_id: lead.propertyId,
    property_title: lead.propertyTitle,
    property_locality: lead.propertyLocality,
    listing_type: lead.listingType,
    buyer_name: lead.buyerName,
    buyer_phone: lead.buyerPhone,
    preferred_date: lead.preferredDate,
    time_slot: lead.timeSlot,
    created_at: lead.createdAt,
  });

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * RLS-Compatible Admin Mutation: Update property status (approve/reject) in Supabase `properties`.
 * Throws exact `error.message` if update fails.
 */
export async function updatePropertyStatusInSupabase(
  propertyId: string,
  status: 'approved' | 'rejected',
  session: AdminSession
): Promise<void> {
  if (session.mode !== 'supabase' || !session.accessToken) {
    throw new Error('Admin authentication session required.');
  }

  const client = requireSupabaseClient();
  const { error } = await client
    .from('properties')
    .update({
      status,
      verified_by_aaditya: status === 'approved',
    })
    .eq('id', propertyId);

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * RLS-Compatible Admin Mutation: Delete a property listing from Supabase `properties`.
 * Throws exact `error.message` if delete fails.
 */
export async function deletePropertyInSupabase(
  propertyId: string,
  session: AdminSession
): Promise<void> {
  if (session.mode !== 'supabase' || !session.accessToken) {
    throw new Error('Admin authentication session required.');
  }

  const client = requireSupabaseClient();
  const { error } = await client.from('properties').delete().eq('id', propertyId);

  if (error) {
    throw new Error(error.message);
  }
}

function mapRowToProperty(row: Record<string, unknown>): PropertyListing {
  return {
    id: String(row.id ?? ''),
    listingType: row.listing_type === 'rent' ? 'rent' : 'sale',
    title: String(row.title ?? ''),
    category: (row.category as PropertyListing['category']) || 'Flat/Apartment',
    locality: String(row.locality ?? ''),
    subLocality: row.sub_locality ? String(row.sub_locality) : undefined,
    priceInr: Number(row.price_inr ?? 0),
    area: Number(row.area ?? 0),
    areaUnit: row.area_unit === 'sq. yds.' ? 'sq. yds.' : 'sq. ft.',
    bhk: row.bhk ? String(row.bhk) : undefined,
    description: String(row.description ?? ''),
    amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
    imageUrl: String(row.image_url ?? ''),
    fallbackImageUrl: String(row.fallback_image_url ?? ''),
    verifiedByAaditya: Boolean(row.verified_by_aaditya),
    status: (row.status as PropertyListing['status']) || 'approved',
    ownerName: row.owner_name ? String(row.owner_name) : undefined,
    ownerPhone: row.owner_phone ? String(row.owner_phone) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapRowToLead(row: Record<string, unknown>): SiteVisitLead {
  return {
    id: String(row.id ?? ''),
    propertyId: String(row.property_id ?? ''),
    propertyTitle: String(row.property_title ?? ''),
    propertyLocality: String(row.property_locality ?? ''),
    listingType: row.listing_type === 'rent' ? 'rent' : 'sale',
    buyerName: String(row.buyer_name ?? ''),
    buyerPhone: String(row.buyer_phone ?? ''),
    preferredDate: String(row.preferred_date ?? ''),
    timeSlot: String(row.time_slot ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

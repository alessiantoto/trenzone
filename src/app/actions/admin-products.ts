'use server';

import { createClient } from '@/utils/supabase/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { revalidatePath, revalidateTag } from 'next/cache';
import { Product } from '@/lib/api';
import { isAdminAuthorized } from './admin-auth';
import { uploadToR2, deleteFromR2, getR2PublicBaseUrl } from '@/lib/r2';
import { DIGITAL_PROGRAM_PRODUCTS, PROGRAM_UUIDS, isDigitalProgramId } from '@/lib/programs';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LEGACY_TRAINING_UUID = '7a1n0004-4444-4444-8444-000000000004';

/** Maps the legacy non-hex Training Program ID to its valid RFC 4122 UUID. */
function normalizeProductUuid(id?: string | null): string {
  const trimmed = String(id || '').trim();
  return trimmed.toLowerCase() === LEGACY_TRAINING_UUID ? PROGRAM_UUIDS.TRAINING_PROGRAM : trimmed;
}

async function purgeCloudflareProductUrls(slug?: string | null): Promise<void> {
  const cfZoneId = process.env.CLOUDFLARE_ZONE_ID;
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!cfZoneId || !cfApiToken) return;

  const files = [
    'https://www.trenzone.fit/api/products',
    'https://www.trenzone.fit/api/products?v=3',
    'https://trenzone.fit/api/products',
    'https://trenzone.fit/api/products?v=3',
    'https://www.trenzone.fit/ro',
    'https://www.trenzone.fit/en',
    'https://www.trenzone.fit/ro/shop',
    'https://www.trenzone.fit/en/shop',
    'https://www.trenzone.fit/ro/programs',
    'https://www.trenzone.fit/en/programs',
    'https://www.trenzone.fit/ro/about',
    'https://www.trenzone.fit/en/about',
    'https://www.trenzone.fit/api/feeds/google-merchant',
  ];
  if (slug) {
    files.push(
      `https://www.trenzone.fit/ro/product/${slug}`,
      `https://www.trenzone.fit/en/product/${slug}`
    );
  }

  try {
    await fetch(`https://api.cloudflare.com/client/v4/zones/${cfZoneId}/purge_cache`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cfApiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ files }),
    });
  } catch (err) {
    console.warn('Cloudflare product cache purge skipped:', err);
  }
}

export async function getAdminProductBySlug(slugOrId: string): Promise<any | null> {
  const isAuthorized = await isAdminAuthorized();
  if (!isAuthorized) throw new Error('Neautorizat');

  if (!slugOrId) return null;
  const decoded = decodeURIComponent(slugOrId);
  if (decoded === 'new' || decoded === 'nou') return null;
  const normalized = normalizeProductUuid(decoded);
  const isUUID = UUID_REGEX.test(normalized);

  let query = supabaseAdmin.from('products').select('*');
  if (isUUID) {
    query = query.or(`slug.eq.${normalized},id.eq.${normalized}`);
  } else {
    query = query.eq('slug', decoded);
  }

  const { data, error } = await query.maybeSingle();

  const fallbackDigital = DIGITAL_PROGRAM_PRODUCTS.find(
    (p) => p.slug === decoded || p.id === decoded
  );

  if (error || !data) {
    if (fallbackDigital) {
      return {
        ...fallbackDigital,
        is_digital: true,
        price: Number(fallbackDigital.price) || 49,
        originalPrice: fallbackDigital.originalPrice ? Number(fallbackDigital.originalPrice) : undefined,
        badge: fallbackDigital.badge || null,
        image: fallbackDigital.image,
        images:
          fallbackDigital.images && fallbackDigital.images.length > 0
            ? fallbackDigital.images
            : [fallbackDigital.image],
        variants: fallbackDigital.variants || { type: 'flavor', options: [] },
        advantages: fallbackDigital.advantages || fallbackDigital.benefits || { ro: [], en: [] },
        usage_signs: fallbackDigital.usage_signs || { ro: [], en: [] },
        stock_quantity: fallbackDigital.stock_quantity ?? 9999,
        weight: 0,
        length_mm: 0,
        width_mm: 0,
        height_mm: 0,
        is_active: fallbackDigital.is_active ?? true,
      };
    }
    if (error) {
      console.error('Error fetching admin product:', error);
    }
    return null;
  }

  const parseJsonSafe = (val: any) => {
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch (e) { return val; }
    }
    return val;
  };

  const parsedSpecsSummary = parseJsonSafe(data.specs_summary) || undefined;
  const isDigital =
    Boolean(parsedSpecsSummary?.is_digital) || isDigitalProgramId(data.id || data.slug);

  return {
    ...data,
    is_digital: isDigital,
    name: parseJsonSafe(data.name),
    description: parseJsonSafe(data.description),
    long_description: parseJsonSafe(data.long_description),
    price: data.price_numeric !== null && data.price_numeric !== undefined ? Number(data.price_numeric) : 0,
    originalPrice: data.original_price_numeric !== null && data.original_price_numeric !== undefined ? Number(data.original_price_numeric) : undefined,
    badge: data.badge || null,
    image: data.main_image || fallbackDigital?.image || '/images/placeholder.jpg',
    images: data.images && Array.isArray(data.images) && data.images.length > 0 ? data.images : (data.main_image ? [data.main_image] : (fallbackDigital?.images || ['/images/placeholder.jpg'])),
    variants: parseJsonSafe(data.variants) || fallbackDigital?.variants || { type: 'flavor', options: [] },
    bundleVariants: parseJsonSafe(data.bundlevariants || data.bundleVariants),
    advantages: parseJsonSafe(data.advantages) || fallbackDigital?.benefits,
    usage_signs: parseJsonSafe(data.usage_signs),
    specs_summary: parsedSpecsSummary,
    stock_quantity: data.stock_quantity ?? (isDigital ? 9999 : 0),
    weight: isDigital ? 0 : (data.weight ?? 0.5),
    length_mm: isDigital ? 0 : (data.length_mm ?? 100),
    width_mm: isDigital ? 0 : (data.width_mm ?? 100),
    height_mm: isDigital ? 0 : (data.height_mm ?? 100),
    is_active: data.is_active ?? true,
  };
}

export async function updateProductAdmin(product: Partial<Product> & { id: string }) {
  const isAuthorized = await isAdminAuthorized();
  if (!isAuthorized) throw new Error('Neautorizat');

  // Format the product for the DB
  const updateData: any = {};

  if (product.name !== undefined) updateData.name = typeof product.name === 'string' ? { ro: product.name, en: product.name } : product.name;
  if (product.slug !== undefined) updateData.slug = product.slug;
  if (product.price !== undefined) updateData.price_numeric = product.price;
  if (product.originalPrice !== undefined) updateData.original_price_numeric = product.originalPrice;
  if (product.description !== undefined) updateData.description = typeof product.description === 'string' ? { ro: product.description, en: product.description } : product.description;
  if ((product as any).long_description !== undefined) {
    const rawLong = (product as any).long_description;
    updateData.long_description =
      typeof rawLong === 'string'
        ? rawLong
        : rawLong && typeof rawLong === 'object'
          ? JSON.stringify(rawLong)
          : null;
  }
  if ((product as any).meta_title !== undefined) updateData.meta_title = (product as any).meta_title;
  if ((product as any).meta_description !== undefined) updateData.meta_description = (product as any).meta_description;
  if ((product as any).badge !== undefined) updateData.badge = (product as any).badge;
  if (product.image !== undefined) updateData.main_image = product.image;
  if (product.images !== undefined) {
    updateData.images = product.images;
    if (product.images.length > 0) {
      updateData.main_image = product.images[0];
    } else {
      updateData.main_image = null;
    }
  } 
  if (product.stock_quantity !== undefined) updateData.stock_quantity = product.stock_quantity;
  if (product.weight !== undefined) updateData.weight = product.weight;
  if (product.length_mm !== undefined) updateData.length_mm = product.length_mm;
  if (product.width_mm !== undefined) updateData.width_mm = product.width_mm;
  if (product.height_mm !== undefined) updateData.height_mm = product.height_mm;
  if (product.is_active !== undefined) updateData.is_active = product.is_active;
  if (product.variants !== undefined) updateData.variants = product.variants;
  if (product.bundleVariants !== undefined) updateData.bundlevariants = product.bundleVariants;
  if ((product as any).bundlevariants !== undefined) updateData.bundlevariants = (product as any).bundlevariants;
  if (product.advantages !== undefined) updateData.advantages = product.advantages;
  if (product.usage_signs !== undefined) updateData.usage_signs = product.usage_signs;
  if ((product as any).metadata !== undefined) updateData.metadata = (product as any).metadata;
  if ((product as any).specs_summary !== undefined || (product as any).is_digital !== undefined) {
    const baseSpecs =
      (product as any).specs_summary && typeof (product as any).specs_summary === 'object'
        ? { ...(product as any).specs_summary }
        : {};
    if ((product as any).is_digital !== undefined) {
      baseSpecs.is_digital = Boolean((product as any).is_digital);
    }
    updateData.specs_summary = baseSpecs;
  }

  const rawId = String(product.id || '').trim();
  const isNewProduct = !rawId || rawId === 'new' || rawId === 'nou';
  const normalizedId = normalizeProductUuid(rawId);

  const fallbackDigital = DIGITAL_PROGRAM_PRODUCTS.find(
    (p) => p.id === normalizedId || p.id === rawId || (product.slug && p.slug === product.slug)
  );
  const lookupSlug = product.slug || fallbackDigital?.slug;

  // Check for deleted images to prevent ghost files (skip lookup when creating a brand-new product)
  let oldProduct: { id: string; images: string[] | null } | null = null;
  if (!isNewProduct && UUID_REGEX.test(normalizedId)) {
    const res = await supabaseAdmin
      .from('products')
      .select('id, images')
      .eq('id', normalizedId)
      .maybeSingle();
    oldProduct = res.data;
  }
  if (!isNewProduct && !oldProduct && lookupSlug) {
    const res = await supabaseAdmin
      .from('products')
      .select('id, images')
      .eq('slug', lookupSlug)
      .maybeSingle();
    oldProduct = res.data;
  }

  let data: any = null;
  let error: any = null;

  if (oldProduct) {
    const res = await supabaseAdmin
      .from('products')
      .update(updateData)
      .eq('id', oldProduct.id)
      .select()
      .single();
    data = res.data;
    error = res.error;
  } else {
    const resolvedId =
      !isNewProduct && UUID_REGEX.test(normalizedId)
        ? normalizedId
        : fallbackDigital?.id && UUID_REGEX.test(fallbackDigital.id)
        ? fallbackDigital.id
        : crypto.randomUUID();
    const rawTitleForSlug =
      typeof updateData.name === 'object'
        ? updateData.name?.ro || updateData.name?.en || 'produs'
        : String(updateData.name || 'produs');
    let baseSlug =
      String(updateData.slug || fallbackDigital?.slug || product.slug || rawTitleForSlug)
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '') || `produs-${Date.now()}`;
    if (isNewProduct) {
      const { data: conflict } = await supabaseAdmin
        .from('products')
        .select('id')
        .eq('slug', baseSlug)
        .maybeSingle();
      if (conflict) {
        baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
      }
    }
    const isDigitalProd = Boolean(updateData.specs_summary?.is_digital);
    const insertPayload: any = {
      ...updateData,
      id: resolvedId,
      slug: baseSlug,
      name: updateData.name || fallbackDigital?.name || { ro: 'Produs Nou', en: 'New Product' },
      description: updateData.description || fallbackDigital?.description || { ro: '', en: '' },
      price_numeric: updateData.price_numeric ?? fallbackDigital?.price ?? 99.99,
      original_price_numeric: updateData.original_price_numeric ?? fallbackDigital?.originalPrice ?? null,
      main_image: updateData.main_image ?? fallbackDigital?.image ?? null,
      images: updateData.images ?? fallbackDigital?.images ?? (fallbackDigital?.image ? [fallbackDigital.image] : []),
      variants: updateData.variants ?? fallbackDigital?.variants ?? null,
      advantages: updateData.advantages ?? fallbackDigital?.benefits ?? { ro: [], en: [] },
      usage_signs: updateData.usage_signs ?? { ro: [], en: [] },
      stock_quantity: updateData.stock_quantity ?? fallbackDigital?.stock_quantity ?? (isDigitalProd ? 9999 : 50),
      weight: updateData.weight ?? fallbackDigital?.weight ?? (isDigitalProd ? 0 : 0.3),
      length_mm: updateData.length_mm ?? (isDigitalProd ? 0 : 100),
      width_mm: updateData.width_mm ?? (isDigitalProd ? 0 : 100),
      height_mm: updateData.height_mm ?? (isDigitalProd ? 0 : 100),
      is_active: updateData.is_active ?? true,
    };
    const res = await supabaseAdmin
      .from('products')
      .upsert(insertPayload, { onConflict: 'id' })
      .select()
      .single();
    data = res.data;
    error = res.error;
  }

  if (error) {
    console.error('Error updating product:', error);
    throw new Error(error.message);
  }

  // Delete ghost files from storage
  if (oldProduct && oldProduct.images && updateData.images) {
    const deletedImages = oldProduct.images.filter((oldImg: string) => !updateData.images.includes(oldImg));
    if (deletedImages.length > 0) {
      await deleteFilesFromStorage(deletedImages);
    }
  }

  // Revalidate caching
  revalidateTag('products', 'max');
  revalidatePath('/ro', 'page');
  revalidatePath('/en', 'page');
  revalidatePath('/api/products');
  revalidatePath('/api/feeds/google-merchant');
  revalidatePath('/sitemap.xml');
  revalidatePath('/en/product/[slug]', 'page');
  revalidatePath('/ro/product/[slug]', 'page');
  revalidatePath('/en/programs', 'page');
  revalidatePath('/ro/programs', 'page');
  revalidatePath('/en/shop', 'page');
  revalidatePath('/ro/shop', 'page');
  revalidatePath('/en/about', 'page');
  revalidatePath('/ro/about', 'page');
  revalidatePath('/admin/products');
  revalidatePath('/admin/fulfillment');
  revalidatePath('/admin/orders');
  const resolvedSlug = product.slug || data?.slug;
  if (resolvedSlug) {
    revalidatePath(`/ro/product/${resolvedSlug}`, 'page');
    revalidatePath(`/en/product/${resolvedSlug}`, 'page');
    revalidatePath(`/admin/products/${resolvedSlug}`);
  }
  await purgeCloudflareProductUrls(resolvedSlug);

  return { success: true, data };
}

export async function uploadProductImage(formData: FormData) {
  const isAuthorized = await isAdminAuthorized();
  if (!isAuthorized) throw new Error('Neautorizat');

  const file = formData.get('file') as File;
  if (!file) {
    throw new Error('No file provided');
  }

  const ALLOWED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'];
  const fileExt = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!ALLOWED_IMAGE_EXTS.includes(fileExt) || file.type === 'image/svg+xml') {
    throw new Error('Format de imagine nepermis. Folosește JPG, PNG, WebP sau AVIF.');
  }
  const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;

  const rawFolderId = (formData.get('folderId') as string) || 'uncategorized';
  const folderId = rawFolderId.replace(/[^a-zA-Z0-9_-]/g, '') || 'uncategorized';
  const filePath = `products/${folderId}/${fileName}`;

  // 1. Prefer Cloudflare R2 if configured (0 egress, unlimited storage)
  const r2Base = getR2PublicBaseUrl();
  if (process.env.R2_BUCKET_NAME && r2Base) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const r2Url = await uploadToR2(buffer, filePath, file.type || 'image/webp');
    return {
      success: true,
      url: r2Url
    };
  }

  // 2. Fallback to Supabase Storage if R2 is not configured
  const { data, error } = await supabaseAdmin.storage
    .from('products')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'image/png' // Setează explicit tipul pentru a păstra transparența
    });

  if (error) {
    console.error('Upload error:', error);
    throw new Error(error.message);
  }

  const { data: publicUrlData } = supabaseAdmin.storage
    .from('products')
    .getPublicUrl(filePath);

  return {
    success: true,
    url: publicUrlData.publicUrl
  };
}

export async function deleteFilesFromStorage(urls: string[]) {
  try {
    const isAuthorized = await isAdminAuthorized();
    if (!isAuthorized) throw new Error('Neautorizat');

    const r2Base = getR2PublicBaseUrl();
    for (const url of urls) {
      if (!url) continue;
      // Delete from R2 if R2 URL
      if (url.includes('r2.dev') || (r2Base && url.includes(r2Base))) {
        await deleteFromR2(url).catch(e => console.error('Failed to delete from R2:', e));
      } else if (url.includes('/public/products/')) {
        let path = url.split('/public/products/')[1];
        path = path.split('#')[0].split('?')[0];
        if (path) {
          await supabaseAdmin.storage.from('products').remove([path]);
        }
      }
    }
  } catch (e) {
    console.error('Failed to parse URLs for deletion', e);
  }
}

export async function deleteProductAdmin(id: string, imageUrls?: string[]) {
  const isAuthorized = await isAdminAuthorized();
  if (!isAuthorized) throw new Error('Neautorizat');

  const normalizedId = normalizeProductUuid(id);

  // 1. Delete the product from the database
  const { error: dbError } = await supabaseAdmin
    .from('products')
    .delete()
    .eq('id', normalizedId);

  if (dbError) {
    console.error('Error deleting product:', dbError);
    throw new Error(dbError.message);
  }

  // 2. Delete the associated image from storage
  if (imageUrls && imageUrls.length > 0) {
    await deleteFilesFromStorage(imageUrls);
  }

  revalidateTag('products', 'max');
  revalidatePath('/ro', 'page');
  revalidatePath('/en', 'page');
  revalidatePath('/api/products');
  revalidatePath('/api/feeds/google-merchant');
  revalidatePath('/sitemap.xml');
  revalidatePath('/en/shop', 'page');
  revalidatePath('/ro/shop', 'page');
  revalidatePath('/en/programs', 'page');
  revalidatePath('/ro/programs', 'page');
  revalidatePath('/en/about', 'page');
  revalidatePath('/ro/about', 'page');
  revalidatePath('/admin/products');
  revalidatePath('/admin/fulfillment');
  revalidatePath('/admin/orders');
  await purgeCloudflareProductUrls();
  return { success: true };
}

export async function toggleProductStatus(id: string, isActive: boolean) {
  const isAuthorized = await isAdminAuthorized();
  if (!isAuthorized) throw new Error('Neautorizat');

  const normalizedId = normalizeProductUuid(id);

  const { data: existing } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', normalizedId)
    .maybeSingle();

  let error: any = null;
  if (existing) {
    const res = await supabaseAdmin
      .from('products')
      .update({ is_active: isActive })
      .eq('id', normalizedId);
    error = res.error;
  } else {
    const fallbackDigital = DIGITAL_PROGRAM_PRODUCTS.find((p) => p.id === normalizedId);
    if (fallbackDigital) {
      const res = await supabaseAdmin.from('products').upsert(
        {
          id: fallbackDigital.id,
          slug: fallbackDigital.slug,
          name: fallbackDigital.name,
          description: fallbackDigital.description,
          price_numeric: Number(fallbackDigital.price) || 49,
          original_price_numeric: fallbackDigital.originalPrice ? Number(fallbackDigital.originalPrice) : null,
          main_image: fallbackDigital.image,
          images: fallbackDigital.images || [fallbackDigital.image],
          variants: fallbackDigital.variants,
          advantages: fallbackDigital.benefits,
          stock_quantity: 9999,
          weight: 0,
          length_mm: 0,
          width_mm: 0,
          height_mm: 0,
          is_active: isActive,
        },
        { onConflict: 'id' }
      );
      error = res.error;
    } else {
      const res = await supabaseAdmin
        .from('products')
        .update({ is_active: isActive })
        .eq('id', id);
      error = res.error;
    }
  }

  if (error) {
    console.error('Error toggling product status:', error);
    throw new Error(error.message);
  }

  revalidateTag('products', 'max');
  revalidatePath('/ro', 'page');
  revalidatePath('/en', 'page');
  revalidatePath('/api/products');
  revalidatePath('/api/feeds/google-merchant');
  revalidatePath('/sitemap.xml');
  revalidatePath('/admin/products');
  revalidatePath('/admin/fulfillment');
  revalidatePath('/admin/orders');
  revalidatePath('/en/programs', 'page');
  revalidatePath('/ro/programs', 'page');
  revalidatePath('/en/shop', 'page');
  revalidatePath('/ro/shop', 'page');
  revalidatePath('/en/about', 'page');
  revalidatePath('/ro/about', 'page');
  await purgeCloudflareProductUrls();

  return { success: true };
}

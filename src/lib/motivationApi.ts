import { supabase } from './supabase';
import { compressImageToJpeg } from './imageUtils';
import type {
  MotivationLink,
  NewMotivationLink,
  PhotoPose,
  ProgressPhoto,
} from '../types/motivation';

const PHOTO_BUCKET = 'progress-photos';
const SIGNED_URL_TTL_SECONDS = 3600;

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase ist noch nicht konfiguriert.');
  }
  return supabase;
}

export async function fetchProgressPhotos(userId: string): Promise<ProgressPhoto[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('progress_photos')
    .select('*')
    .eq('user_id', userId)
    .order('taken_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  const rows = (data ?? []).map((row) => ({
    ...row,
    weight_kg: row.weight_kg != null ? Number(row.weight_kg) : null,
    body_fat_pct: row.body_fat_pct != null ? Number(row.body_fat_pct) : null,
  })) as ProgressPhoto[];

  if (rows.length === 0) return [];

  const paths = rows.map((r) => r.storage_path);
  const { data: signedList, error: signedError } = await client.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

  if (signedError || !signedList) {
    return rows;
  }

  const urlMap = new Map<string, string>();
  for (const entry of signedList) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    }
  }

  return rows.map((row) => ({
    ...row,
    signedUrl: urlMap.get(row.storage_path),
  }));
}

export async function uploadProgressPhoto(
  userId: string,
  file: File,
  meta: {
    takenAt: string;
    pose: PhotoPose;
    weightKg: number | null;
    bodyFatPct: number | null;
    notes: string | null;
  },
): Promise<ProgressPhoto> {
  const client = requireClient();
  const compressed = await compressImageToJpeg(file);
  const randomId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `${userId}/${Date.now()}-${randomId}.jpg`;

  const { error: uploadError } = await client.storage
    .from(PHOTO_BUCKET)
    .upload(storagePath, compressed, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data, error: insertError } = await client
    .from('progress_photos')
    .insert({
      user_id: userId,
      storage_path: storagePath,
      taken_at: meta.takenAt,
      pose: meta.pose,
      weight_kg: meta.weightKg,
      body_fat_pct: meta.bodyFatPct,
      notes: meta.notes,
    })
    .select('*')
    .single();

  if (insertError) {
    // Cleanup falls DB-Eintrag fehlschlägt
    await client.storage.from(PHOTO_BUCKET).remove([storagePath]);
    throw insertError;
  }

  const { data: signed } = await client.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

  return {
    ...data,
    weight_kg: data.weight_kg != null ? Number(data.weight_kg) : null,
    body_fat_pct: data.body_fat_pct != null ? Number(data.body_fat_pct) : null,
    signedUrl: signed?.signedUrl,
  } as ProgressPhoto;
}

export async function deleteProgressPhoto(userId: string, photo: ProgressPhoto): Promise<void> {
  const client = requireClient();
  await client.storage.from(PHOTO_BUCKET).remove([photo.storage_path]);
  const { error } = await client
    .from('progress_photos')
    .delete()
    .eq('id', photo.id)
    .eq('user_id', userId);

  if (error) throw error;
}

const STORAGE_PREFIX = 'storage:';

export async function uploadIdolImage(userId: string, file: File): Promise<string> {
  const client = requireClient();
  const compressed = await compressImageToJpeg(file);
  const randomId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `${userId}/idols/${Date.now()}-${randomId}.jpg`;

  const { error } = await client.storage.from(PHOTO_BUCKET).upload(storagePath, compressed, {
    contentType: 'image/jpeg',
    upsert: false,
  });

  if (error) throw error;
  return `${STORAGE_PREFIX}${storagePath}`;
}

async function resolveLinkThumbnails(links: MotivationLink[]): Promise<MotivationLink[]> {
  const client = requireClient();
  const storagePaths: string[] = [];

  for (const link of links) {
    if (link.thumbnail_url?.startsWith(STORAGE_PREFIX)) {
      storagePaths.push(link.thumbnail_url.slice(STORAGE_PREFIX.length));
    }
  }

  const signedMap = new Map<string, string>();
  if (storagePaths.length > 0) {
    const { data: signedList } = await client.storage
      .from(PHOTO_BUCKET)
      .createSignedUrls(storagePaths, SIGNED_URL_TTL_SECONDS);

    if (signedList) {
      for (const entry of signedList) {
        if (entry.path && entry.signedUrl) {
          signedMap.set(entry.path, entry.signedUrl);
        }
      }
    }
  }

  return links.map((link) => {
    if (link.thumbnail_url?.startsWith(STORAGE_PREFIX)) {
      const path = link.thumbnail_url.slice(STORAGE_PREFIX.length);
      return {
        ...link,
        resolvedThumbnailUrl: signedMap.get(path) ?? null,
      };
    }
    return {
      ...link,
      resolvedThumbnailUrl: link.thumbnail_url,
    };
  });
}

export async function fetchMotivationLinks(userId: string): Promise<MotivationLink[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('motivation_links')
    .select('*')
    .eq('user_id', userId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;
  return resolveLinkThumbnails((data ?? []) as MotivationLink[]);
}

export async function addMotivationLink(
  userId: string,
  link: NewMotivationLink,
  imageFile?: File | null,
): Promise<MotivationLink> {
  const client = requireClient();
  let thumbnailUrl = link.thumbnail_url;
  if (imageFile) {
    thumbnailUrl = await uploadIdolImage(userId, imageFile);
  }

  const { data, error } = await client
    .from('motivation_links')
    .insert({
      ...link,
      thumbnail_url: thumbnailUrl,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  const [resolved] = await resolveLinkThumbnails([data as MotivationLink]);
  return resolved;
}

export async function updateMotivationLink(
  userId: string,
  existing: MotivationLink,
  patch: Partial<NewMotivationLink>,
  imageFile?: File | null,
): Promise<MotivationLink> {
  const client = requireClient();
  let nextThumbnailUrl = patch.thumbnail_url !== undefined ? patch.thumbnail_url : existing.thumbnail_url;

  if (imageFile) {
    const uploadedRef = await uploadIdolImage(userId, imageFile);
    // Altes gespeichertes Vorbild-Bild aufräumen
    if (existing.thumbnail_url?.startsWith(STORAGE_PREFIX)) {
      await client.storage
        .from(PHOTO_BUCKET)
        .remove([existing.thumbnail_url.slice(STORAGE_PREFIX.length)]);
    }
    nextThumbnailUrl = uploadedRef;
  }

  const { data, error } = await client
    .from('motivation_links')
    .update({
      ...patch,
      thumbnail_url: nextThumbnailUrl,
    })
    .eq('id', existing.id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  const [resolved] = await resolveLinkThumbnails([data as MotivationLink]);
  return resolved;
}

export async function togglePinMotivationLink(
  userId: string,
  id: string,
  isPinned: boolean,
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('motivation_links')
    .update({ is_pinned: isPinned })
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function deleteMotivationLink(userId: string, link: MotivationLink): Promise<void> {
  const client = requireClient();
  if (link.thumbnail_url?.startsWith(STORAGE_PREFIX)) {
    await client.storage
      .from(PHOTO_BUCKET)
      .remove([link.thumbnail_url.slice(STORAGE_PREFIX.length)]);
  }
  const { error } = await client
    .from('motivation_links')
    .delete()
    .eq('id', link.id)
    .eq('user_id', userId);

  if (error) throw error;
}

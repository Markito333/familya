import Storage from 'expo-sqlite/kv-store';

export type GalleryImages = Record<string, string[]>;

const STORAGE_KEY = 'familapp.gallery.images';

function parseImages(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

export async function loadGalleryImages(): Promise<GalleryImages> {
  const stored = await Storage.getItem(STORAGE_KEY);
  if (!stored) return {};

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).map(([key, value]) => [key, parseImages(value)])
    );
  } catch {
    return {};
  }
}

export async function saveGalleryImages(images: GalleryImages): Promise<void> {
  await Storage.setItem(STORAGE_KEY, JSON.stringify(images));
}

export function dayKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

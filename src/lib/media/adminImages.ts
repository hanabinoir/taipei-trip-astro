import type { MediaImage } from './types';
import { withDisplayNames } from './displayName';
import { imageMap, type ImageData } from '../../data/gallery';
import {
  isGallerySectionManaged,
  readGalleryManifest,
} from '../gallery/manifest';
import spotsBase from '../../data/spots/base.json';
import { isSpotManaged, readSpotsManifest } from '../spots/manifest';

function toMediaImageList(images: ImageData[]): MediaImage[] {
  return withDisplayNames(images);
}

export async function getGalleryImagesForAdmin(sectionId: string): Promise<MediaImage[]> {
  const manifest = await readGalleryManifest();
  if (isGallerySectionManaged(manifest, sectionId)) {
    return withDisplayNames(manifest[sectionId] ?? []);
  }
  return toMediaImageList(imageMap[sectionId] ?? []);
}

export async function getGalleryImagesMerged(sectionId: string): Promise<MediaImage[]> {
  const manifest = await readGalleryManifest();
  if (isGallerySectionManaged(manifest, sectionId)) {
    return withDisplayNames(manifest[sectionId] ?? []);
  }
  return toMediaImageList(imageMap[sectionId] ?? []);
}

export async function getSpotImagesForAdmin(slug: string): Promise<MediaImage[]> {
  const manifest = await readSpotsManifest();
  if (isSpotManaged(manifest, slug)) {
    return withDisplayNames(manifest[slug] ?? []);
  }
  const baseSpot = spotsBase.spots.find((s) => s.slug === slug);
  if (!baseSpot) return [];
  return toMediaImageList(baseSpot.photos.map((url) => ({ url })));
}

export async function getSpotPhotosMerged(slug: string): Promise<MediaImage[]> {
  const images = await getSpotImagesForAdmin(slug);
  return images;
}
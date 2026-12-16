import { getImagesMerged, sectionsList } from '../../data/gallery';
import { spots } from '../../data/spots';
import { getSpotPhotosMerged } from '../media/adminImages';

export type AdminOverviewStats = {
  gallerySectionCount: number;
  galleryPhotoCount: number;
  spotCount: number;
  spotPhotoCount: number;
};

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const galleryCounts = await Promise.all(
    sectionsList.map((section) => getImagesMerged(section.id).then((images) => images.length)),
  );
  const spotCounts = await Promise.all(
    spots.map((spot) => getSpotPhotosMerged(spot.slug).then((images) => images.length)),
  );

  return {
    gallerySectionCount: sectionsList.length,
    galleryPhotoCount: galleryCounts.reduce((sum, n) => sum + n, 0),
    spotCount: spots.length,
    spotPhotoCount: spotCounts.reduce((sum, n) => sum + n, 0),
  };
}
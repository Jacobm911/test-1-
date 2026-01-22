
import { Metadata } from '../types';

declare const EXIF: any;

export const extractMetadata = async (file: File): Promise<Metadata> => {
  const lastMod = new Date(file.lastModified).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const metadata: Metadata = {
    fileName: file.name,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
    date: lastMod,
  };

  if (file.type.startsWith('image/')) {
    try {
      const exifData = await new Promise<any>((resolve) => {
        EXIF.getData(file, function(this: any) {
          resolve(EXIF.getAllTags(this));
        });
      });

      if (exifData) {
        metadata.rawExif = exifData;
        
        // Extract Original Date Taken
        if (exifData.DateTimeOriginal) {
          const [datePart] = exifData.DateTimeOriginal.split(' ');
          const [year, month, day] = datePart.split(':');
          metadata.creationDate = new Date(year, month - 1, day).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });
        }

        // Extract GPS
        if (exifData.GPSLatitude && exifData.GPSLongitude) {
          const lat = convertToDecimal(exifData.GPSLatitude, exifData.GPSLatitudeRef);
          const lon = convertToDecimal(exifData.GPSLongitude, exifData.GPSLongitudeRef);
          metadata.gps = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
        }
      }
    } catch (e) {
      console.warn("Could not extract EXIF data:", e);
    }
  }

  return metadata;
};

function convertToDecimal(pos: any[], ref: string) {
  const decimal = pos[0] + pos[1] / 60 + pos[2] / 3600;
  return (ref === "S" || ref === "W") ? decimal * -1 : decimal;
}

import sharp from "sharp";

/** Three times the 48px square thumbnails are shown at, for sharp phone screens. */
const THUMBNAIL_PIXELS = 144;
/** Well past any phone photo, but short of an image built to exhaust memory. */
const MAX_INPUT_PIXELS = 100_000_000;

/** A small square WebP of an image, or null when the file is not one. */
export async function attachmentThumbnail(file: Blob) {
  try {
    const bytes = await sharp(await file.arrayBuffer(), {
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .rotate()
      .resize(THUMBNAIL_PIXELS, THUMBNAIL_PIXELS, { fit: "cover" })
      .webp({ quality: 75 })
      .toBuffer();
    return new Uint8Array(bytes);
  } catch {
    return null;
  }
}

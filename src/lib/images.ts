const ALIEXPRESS_IMAGE =
  /^https:\/\/ae-pic-[^/]+\.aliexpress-media\.com\/.+\.(?:jpe?g|png|webp)$/i;

const toBaseImage = (url: string) => url.replace(/_\d+x\d+\.[a-z]+$/i, "");

/** Build an AliExpress CDN thumbnail URL; leave local/unknown images untouched. */
export const imageVariant = (url: string, size: number): string => {
  if (!url) return url;
  const base = toBaseImage(url);
  if (!ALIEXPRESS_IMAGE.test(base)) return url;
  const extension = base.slice(base.lastIndexOf("."));
  return `${base}_${size}x${size}${extension}`;
};

/** Responsive srcset using AliExpress CDN's resized variants. */
export const imageSrcSet = (url: string, sizes: number[] = [220, 300, 640]): string | undefined => {
  if (!url) return undefined;
  const base = toBaseImage(url);
  if (!ALIEXPRESS_IMAGE.test(base)) return undefined;
  return sizes.map((size) => `${imageVariant(base, size)} ${size}w`).join(", ");
};

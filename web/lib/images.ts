/** Ask Cloudinary for a compressed copy no wider than `width`. Other URLs pass through unchanged. */
export function sized(url: string, width: number) {
  const marker = "/image/upload/";
  return url.startsWith("https://res.cloudinary.com/") && url.includes(marker)
    ? url.replace(marker, `${marker}f_auto,q_auto,c_limit,w_${width}/`)
    : url;
}

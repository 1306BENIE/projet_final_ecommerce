// Images Cloudinary redimensionnées et compressées à la volée (format WebP/AVIF
// selon le navigateur) : une vignette de 300 px ne télécharge pas l'original.
export const imageUrl = (url, width) => {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
};

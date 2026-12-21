import { FiImage } from "react-icons/fi";
import { imageUrl } from "../../utils/images";

// Image produit optimisée (Cloudinary), chargée seulement à l'approche de l'écran.
const ProductImage = ({ image, alt, width = 400, className = "", eager = false }) => {
  if (!image?.url) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-4xl text-slate-300 ${className}`}>
        <FiImage aria-hidden="true" />
        <span className="sr-only">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={imageUrl(image.url, width)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`bg-slate-100 object-cover ${className}`}
    />
  );
};

export default ProductImage;

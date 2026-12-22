import { imageUrl } from "../../utils/images";

// Photo de la boutique (ou son initiale) et pastille verte si elle est en ligne.
const ShopAvatar = ({ seller, online = false, className = "h-10 w-10" }) => {
  const name = seller?.shopName || "?";
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {seller?.image ? (
        <img src={imageUrl(seller.image, 96)} alt="" className="h-full w-full rounded-full object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center rounded-full bg-brand-light font-bold uppercase text-brand-dark"
        >
          {name.charAt(0)}
        </span>
      )}
      {online && (
        <span aria-hidden="true" className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
      )}
    </span>
  );
};

export default ShopAvatar;

import { FaStar, FaStarHalfAlt, FaRegStar } from "react-icons/fa";

// Étoiles de 0 à 5 (demi-étoiles). Une seule annonce pour les lecteurs d'écran.
const Rating = ({ value = 0, className = "" }) => {
  const label = `Note : ${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} sur 5`;
  return (
    <span role="img" aria-label={label} title={label} className={`inline-flex gap-0.5 text-amber-400 ${className}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        if (value >= star) return <FaStar key={star} aria-hidden="true" />;
        if (value >= star - 0.5) return <FaStarHalfAlt key={star} aria-hidden="true" />;
        return <FaRegStar key={star} aria-hidden="true" className="text-slate-300" />;
      })}
    </span>
  );
};

export default Rating;

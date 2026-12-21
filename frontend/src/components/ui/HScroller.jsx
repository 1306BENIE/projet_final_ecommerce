import { useRef } from "react";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";

// Carrousel horizontal en CSS natif (scroll-snap) : glisser au doigt sur mobile,
// flèches sur ordinateur. Aucune bibliothèque, aucun timer à nettoyer.
const arrow =
  "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md hover:bg-brand hover:text-white sm:flex";

const HScroller = ({ label, children }) => {
  const trackRef = useRef(null);

  const scroll = (direction) => {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <button type="button" onClick={() => scroll(-1)} aria-label={`${label} : défiler vers la gauche`} className={`${arrow} -left-3`}>
        <IoIosArrowBack aria-hidden="true" />
      </button>
      <ul
        ref={trackRef}
        aria-label={label}
        className="scrollbar-none flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2"
      >
        {children}
      </ul>
      <button type="button" onClick={() => scroll(1)} aria-label={`${label} : défiler vers la droite`} className={`${arrow} -right-3`}>
        <IoIosArrowForward aria-hidden="true" />
      </button>
    </div>
  );
};

export default HScroller;

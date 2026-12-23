import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay } from "react-icons/fi";
import { imageUrl } from "../../utils/images";

const DELAY = 6000; // ms par diapositive
const WIDTHS = [640, 960, 1280, 1600];

// Destination d'une bannière dans la boutique (jamais une adresse externe).
const hrefOf = ({ kind, slug }) => {
  if (kind === "product") return `/product/${slug}`;
  if (kind === "category") return `/shop?category=${encodeURIComponent(slug)}`;
  return "/shop";
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const controlClass =
  "flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

// Carrousel de l'accueil, selon le modèle « carrousel à rotation automatique »
// du W3C (WAI-ARIA APG) :
// - le bouton pause/lecture vient en premier ; la rotation s'arrête au survol et
//   dès que le focus clavier entre dans le carrousel ;
// - aucune rotation automatique si l'utilisateur demande moins d'animations ;
// - diapositives annoncées « 2 sur 5 » ; les diapositives masquées sont hors de
//   l'ordre de tabulation et invisibles des lecteurs d'écran.
const BannerCarousel = ({ banners }) => {
  const count = banners.length;
  const [selected, setIndex] = useState(0);
  // Liste rechargée avec moins de bannières : rester dans les bornes.
  const index = selected < count ? selected : 0;
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const touchStart = useRef(null);

  const running = playing && !hovered && !focused && count > 1;

  const go = useCallback((next) => setIndex((next + count) % count), [count]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => go(index + 1), DELAY);
    return () => clearTimeout(timer);
  }, [running, index, go]);

  if (count === 0) return null;

  const onTouchEnd = (e) => {
    if (touchStart.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      aria-roledescription="carrousel"
      aria-label="Offres du moment"
      className="page mt-2"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <div className="relative overflow-hidden rounded-xl bg-slate-100">
        {/* Contrôles d'abord dans l'ordre de tabulation (recommandation APG). */}
        {count > 1 && (
          <div className="absolute bottom-2 left-2 z-10 flex gap-2 sm:bottom-3 sm:left-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Arrêter le défilement des offres" : "Lancer le défilement des offres"}
              className={controlClass}
            >
              {playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}
            </button>
          </div>
        )}

        <div
          className="relative aspect-[8/3] w-full"
          aria-live={running ? "off" : "polite"}
          onTouchStart={(e) => {
            touchStart.current = e.touches[0].clientX;
          }}
          onTouchEnd={onTouchEnd}
        >
          {banners.map((banner, i) => {
            const active = i === index;
            const src = imageUrl(banner.imageUrl, 1600);
            return (
              <div
                key={banner._id}
                role="group"
                aria-roledescription="diapositive"
                aria-label={`${i + 1} sur ${count}`}
                // visibility hidden : hors tabulation et hors lecteur d'écran.
                className={`absolute inset-0 transition-[opacity,visibility] duration-700 motion-reduce:transition-none ${
                  active ? "visible opacity-100" : "invisible opacity-0"
                }`}
              >
                <Link to={hrefOf(banner.target)} className="block h-full w-full focus-visible:outline-none group">
                  <img
                    src={src}
                    srcSet={WIDTHS.map((w) => `${imageUrl(banner.imageUrl, w)} ${w}w`).join(", ")}
                    sizes="(min-width: 1280px) 1216px, 100vw"
                    width={1600}
                    height={600}
                    alt={banner.title}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl ring-inset group-focus-visible:ring-4 group-focus-visible:ring-brand"
                  />
                </Link>
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            {/* Flèches masquées sur petit écran (carrousel trop bas pour trois
                boutons) : les points et le glissement au doigt les remplacent. */}
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Offre précédente"
              className={`${controlClass} absolute left-3 top-1/2 z-10 hidden -translate-y-1/2 sm:flex`}
            >
              <FiChevronLeft aria-hidden="true" className="text-lg sm:text-xl" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Offre suivante"
              className={`${controlClass} absolute right-3 top-1/2 z-10 hidden -translate-y-1/2 sm:flex`}
            >
              <FiChevronRight aria-hidden="true" className="text-lg sm:text-xl" />
            </button>
            <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 sm:bottom-3 gap-1 rounded-full bg-slate-900/50 px-2 py-1">
              {banners.map((banner, i) => (
                <button
                  key={banner._id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Offre ${i + 1} : ${banner.title}`}
                  aria-current={i === index ? "true" : undefined}
                  className="flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2.5 bg-white/60"}`}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default BannerCarousel;

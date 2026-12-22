import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { FaStar, FaRegStar, FaTrash } from "react-icons/fa";
import Pagination from "../Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import { delete_review, get_admin_reviews } from "../../store/Reducers/reviewReducer";
import { formatDateTime } from "../../utils/orderStatus";

// Adresse de la boutique, pour ouvrir la fiche du produit noté.
const SHOP_URL = (process.env.REACT_APP_SHOP_URL || "http://localhost:3001").replace(/\/$/, "");
const COLUMNS = ["Date", "Produit", "Client", "Note", "Commentaire", "Action"];
const inputClass =
  "px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]";

const Stars = ({ value }) => (
  <span role="img" aria-label={`${value} sur 5`} title={`${value} sur 5`} className="inline-flex gap-0.5 text-amber-300">
    {[1, 2, 3, 4, 5].map((star) =>
      star <= value ? <FaStar key={star} aria-hidden="true" /> : <FaRegStar key={star} aria-hidden="true" />
    )}
  </span>
);

// Modération : derniers avis, filtrables par note ; suppression d'un avis abusif.
const Reviews = () => {
  const dispatch = useDispatch();
  const { reviews, totalReview, loading, error, deleting } = useSelector((state) => state.review);
  const [currentPage, setCurrentPage] = useState(1);
  const [parPage, setParPage] = useState(10);
  const [rating, setRating] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    dispatch(get_admin_reviews({ rating, page: currentPage, parPage }));
  }, [dispatch, rating, currentPage, parPage, reloadKey]);

  const closeDialog = useCallback(() => setToDelete(null), []);

  const confirmDelete = async () => {
    try {
      await dispatch(delete_review(toDelete._id)).unwrap();
      toast.success("Avis supprimé, la note du produit est recalculée");
      setToDelete(null);
      // La page courante a perdu une ligne : on la recharge (ou la précédente si elle est vide).
      if (reviews.length === 1 && currentPage > 1) setCurrentPage((page) => page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err?.error || "Suppression impossible, veuillez réessayer");
    }
  };

  const messageRow = (content) => (
    <tr>
      <td colSpan={COLUMNS.length} className="py-6 px-4 text-center">
        {content}
      </td>
    </tr>
  );

  const renderRows = () => {
    if (error && reviews.length === 0) {
      return messageRow(
        <>
          <p className="mb-2">{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        </>
      );
    }
    if (loading && reviews.length === 0) return messageRow("Chargement des avis…");
    if (reviews.length === 0) {
      return messageRow(rating ? `Aucun avis à ${rating} étoile${rating > 1 ? "s" : ""}` : "Aucun avis pour l'instant");
    }
    return reviews.map((review) => (
      <tr key={review._id} className={`align-top ${loading ? "opacity-60" : ""}`}>
        <td className="py-3 px-4 font-medium whitespace-nowrap">{formatDateTime(review.createdAt)}</td>
        <td className="py-3 px-4 font-medium">
          {review.product ? (
            <a
              href={`${SHOP_URL}/product/${encodeURIComponent(review.product.slug)}`}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {review.product.name}
              <span className="sr-only"> (ouvre la boutique dans un nouvel onglet)</span>
            </a>
          ) : (
            "Produit supprimé"
          )}
        </td>
        <td className="py-3 px-4 font-medium whitespace-nowrap">
          {review.authorName}
          {review.authorEmail && <span className="block text-xs opacity-80">{review.authorEmail}</span>}
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          <Stars value={review.rating} />
        </td>
        <td className="py-3 px-4 min-w-[240px] max-w-[420px] whitespace-pre-line break-words">{review.comment}</td>
        <td className="py-3 px-4 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setToDelete(review)}
            aria-label={`Supprimer l'avis de ${review.authorName}`}
            title="Supprimer l'avis"
            className="inline-flex p-[6px] bg-red-500 rounded hover:shadow-lg hover:shadow-red-500/50"
          >
            <FaTrash />
          </button>
        </td>
      </tr>
    ));
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">Avis clients</h1>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <select
            aria-label="Nombre d'avis par page"
            value={parPage}
            onChange={(e) => {
              setParPage(parseInt(e.target.value, 10));
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrer par note"
            value={rating}
            onChange={(e) => {
              setRating(e.target.value ? parseInt(e.target.value, 10) : "");
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            <option value="">Toutes les notes</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} étoile{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="relative overflow-x-auto mt-5">
          <table className="w-full text-left text-sm text-[#d0d2d6]">
            <thead className="text-sm uppercase text-[#d0d2d6] border-b border-slate-700">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{renderRows()}</tbody>
          </table>
        </div>

        {totalReview > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination
              pageNumber={currentPage}
              setpageNumber={setCurrentPage}
              totalItem={totalReview}
              parPage={parPage}
              showItem={3}
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Supprimer cet avis ?"
        message={
          toDelete
            ? `L'avis de ${toDelete.authorName}${toDelete.product ? ` sur « ${toDelete.product.name} »` : ""} sera supprimé définitivement et la note du produit recalculée.`
            : ""
        }
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={closeDialog}
      />
    </div>
  );
};

export default Reviews;

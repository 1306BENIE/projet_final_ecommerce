import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import ReviewForm from "./ReviewForm";
import Rating from "../ui/Rating";
import { delete_review, get_my_review, get_reviews, save_review } from "../../store/reviewSlice";
import { loginPath } from "../../utils/redirect";

const box = "rounded-md border border-slate-200 bg-slate-50 p-5";

// Zone « votre avis » : connexion, droit de noter (achat payé), formulaire,
// ou avis déjà publié avec Modifier / Supprimer.
const MyReview = ({ productId }) => {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const { userInfo, status: authStatus } = useSelector((state) => state.auth);
  const { mine, saving, deleting } = useSelector((state) => state.review);
  const [editing, setEditing] = useState(false);

  if (authStatus === "idle" || authStatus === "loading") return null;

  if (!userInfo) {
    return (
      <p className={`${box} text-slate-600`}>
        <Link to={loginPath(`${pathname}#avis`)} className="font-semibold text-brand underline">
          Connectez-vous
        </Link>{" "}
        pour donner votre avis sur un produit que vous avez acheté.
      </p>
    );
  }

  if (mine.status === "failed") {
    return (
      <p role="alert" className={`${box} text-slate-600`}>
        Impossible de vérifier si vous pouvez noter ce produit.{" "}
        <button type="button" onClick={() => dispatch(get_my_review(productId))} className="font-semibold text-brand underline">
          Réessayer
        </button>
      </p>
    );
  }
  if (mine.status !== "succeeded") return null;

  const save = async (values) => {
    const { message } = await dispatch(save_review({ productId, ...values })).unwrap();
    toast.success(message);
    setEditing(false);
    dispatch(get_reviews({ productId, page: 1 }));
  };

  const remove = async () => {
    if (!window.confirm("Supprimer votre avis ? Cette action est définitive.")) return;
    try {
      await dispatch(delete_review(productId)).unwrap();
      toast.success("Avis supprimé");
      dispatch(get_reviews({ productId, page: 1 }));
    } catch (error) {
      if (!error?.sessionExpired) toast.error(error?.error || "Suppression impossible, veuillez réessayer");
    }
  };

  const { review, canReview } = mine;

  if (review && !editing) {
    return (
      <section className={box} aria-labelledby="titre-mon-avis">
        <h3 id="titre-mon-avis" className="mb-2 font-bold text-slate-700">
          Votre avis
        </h3>
        <Rating value={review.rating} />
        <p className="mt-2 whitespace-pre-line break-words text-slate-600">{review.comment}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark"
          >
            Modifier
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={deleting}
            className="rounded-md border border-red-300 px-4 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            {deleting ? "Suppression…" : "Supprimer"}
          </button>
        </div>
      </section>
    );
  }

  if (!review && !canReview) {
    return (
      <p className={`${box} text-slate-600`}>
        Seuls les clients qui ont acheté et payé ce produit peuvent laisser un avis.
      </p>
    );
  }

  return (
    <section className={box} aria-labelledby="titre-donner-avis">
      <h3 id="titre-donner-avis" className="mb-4 font-bold text-slate-700">
        {review ? "Modifier votre avis" : "Donnez votre avis"}
      </h3>
      <ReviewForm
        initial={review}
        onSubmit={save}
        onCancel={review ? () => setEditing(false) : undefined}
        submitting={saving}
      />
    </section>
  );
};

export default MyReview;

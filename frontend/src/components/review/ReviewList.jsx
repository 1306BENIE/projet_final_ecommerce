import Rating from "../ui/Rating";
import { formatDate } from "../../utils/orders";

// Avis publiés (les plus récents d'abord). Le texte est affiché tel quel :
// React l'échappe, aucun HTML d'un client n'est interprété.
const ReviewList = ({ reviews }) => (
  <ul className="flex flex-col divide-y divide-slate-200">
    {reviews.map((review) => (
      <li key={review._id} className="py-5 first:pt-0">
        <article aria-label={`Avis de ${review.authorName}`}>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Rating value={review.rating} />
              <span className="font-semibold text-slate-700">{review.authorName}</span>
            </div>
            <time dateTime={review.createdAt} className="text-sm text-slate-500">
              {formatDate(review.createdAt)}
              {review.updatedAt !== review.createdAt && " (modifié)"}
            </time>
          </header>
          <p className="mt-2 whitespace-pre-line break-words text-slate-600">{review.comment}</p>
        </article>
      </li>
    ))}
  </ul>
);

export default ReviewList;

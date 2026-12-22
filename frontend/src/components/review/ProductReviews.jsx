import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { get_my_review, get_reviews, REVIEWS_PER_PAGE } from "../../store/reviewSlice";
import ReviewSummary from "./ReviewSummary";
import ReviewList from "./ReviewList";
import MyReview from "./MyReview";
import Pagination from "../ui/Pagination";
import { LineSkeleton } from "../ui/Skeletons";
import { EmptyMessage, ErrorMessage } from "../ui/StatusMessage";

// Section « Avis » de la fiche produit.
const ProductReviews = ({ productId }) => {
  const dispatch = useDispatch();
  const listRef = useRef(null);
  const customerId = useSelector((state) => state.auth.userInfo?._id);
  const { productId: loadedId, list } = useSelector((state) => state.review);
  const current = loadedId === productId;

  // Dans cet ordre : get_reviews prépare l'état pour ce produit.
  useEffect(() => {
    dispatch(get_reviews({ productId, page: 1 }));
  }, [dispatch, productId]);

  useEffect(() => {
    if (customerId) dispatch(get_my_review(productId));
  }, [dispatch, productId, customerId]);

  const goTo = (page) => {
    dispatch(get_reviews({ productId, page }));
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderList = () => {
    if (!current || list.status === "idle" || (list.status === "loading" && list.reviews.length === 0)) {
      return <LineSkeleton lines={2} label="Chargement des avis…" />;
    }
    if (list.status === "failed") {
      return <ErrorMessage message={list.error} onRetry={() => goTo(list.page)} />;
    }
    if (list.total === 0) return <EmptyMessage>Aucun avis pour le moment.</EmptyMessage>;
    return (
      <div className={list.status === "loading" ? "opacity-60" : undefined} aria-busy={list.status === "loading"}>
        <ReviewList reviews={list.reviews} />
        <div className="mt-6">
          <Pagination page={list.page} total={list.total} perPage={REVIEWS_PER_PAGE} onChange={goTo} />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {current && list.summary.count > 0 && <ReviewSummary summary={list.summary} />}
      <MyReview productId={productId} />
      <div ref={listRef} className="scroll-mt-24">
        <h3 className="mb-4 text-xl font-bold text-slate-700">
          Avis des clients{current && list.total > 0 ? ` (${list.total})` : ""}
        </h3>
        {renderList()}
      </div>
    </div>
  );
};

export default ProductReviews;

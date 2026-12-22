import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { get_user_info } from "../store/Reducers/authReducer";

// Vendeur inscrit, pas encore validé par l'administrateur.
const Pending = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);
  const [checking, setChecking] = useState(false);
  const hasShop = Boolean(userInfo?.shopInfo?.shopName);

  // Le statut change côté serveur : on le relit à la demande.
  const checkStatus = async () => {
    setChecking(true);
    try {
      const { userInfo: fresh } = await dispatch(get_user_info()).unwrap();
      if (fresh.status === "active") {
        toast.success("Votre compte est validé, bienvenue !");
        navigate("/seller/dashboard", { replace: true });
      } else if (fresh.status === "deactive") {
        navigate("/seller/account-deactive", { replace: true });
      } else {
        toast.info("Votre demande est toujours en cours d'examen.");
      }
    } catch (err) {
      toast.error(err?.error || "Impossible de vérifier votre statut");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="max-w-[640px] mx-auto p-6 bg-[#6a5fdf] text-[#d0d2d6] rounded-md">
        <h1 className="text-xl font-semibold mb-3">Compte en attente de validation</h1>
        <p className="mb-4">
          Merci pour votre inscription{userInfo?.name ? `, ${userInfo.name}` : ""}. Un administrateur doit valider votre
          compte avant que vous puissiez publier des produits.
        </p>

        <ol className="mb-5 flex flex-col gap-2">
          <li className="flex gap-2">
            <span aria-hidden="true">{hasShop ? "✅" : "⬜"}</span>
            <span>
              Renseigner votre boutique (nom, région, ville, commune)
              {!hasShop && <strong> : indispensable pour la validation</strong>}
            </span>
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">⏳</span>
            <span>Examen de votre demande par l'administrateur</span>
          </li>
        </ol>

        <div className="flex flex-wrap gap-3">
          <Link to="/seller/dashboard/profile" className="bg-red-500 text-white rounded-md px-5 py-2">
            {hasShop ? "Voir mon profil" : "Compléter mon profil"}
          </Link>
          <button
            type="button"
            onClick={checkStatus}
            disabled={checking}
            className="border border-[#d0d2d6] rounded-md px-5 py-2 disabled:opacity-60"
          >
            {checking ? "Vérification…" : "Vérifier mon statut"}
          </button>
          <Link to="/seller/dashboard/chat-support" className="border border-[#d0d2d6] rounded-md px-5 py-2">
            Contacter le support
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Pending;

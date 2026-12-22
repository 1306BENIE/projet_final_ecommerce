import React from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";

// Vendeur refusé ou suspendu par l'administrateur.
const Deactive = () => {
  const { userInfo } = useSelector((state) => state.auth);

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="max-w-[640px] mx-auto p-6 bg-[#6a5fdf] text-[#d0d2d6] rounded-md">
        <h1 className="text-xl font-semibold mb-3">Compte désactivé</h1>
        <p className="mb-3">
          Votre compte vendeur a été désactivé par l'administrateur : vous ne pouvez plus gérer vos produits.
        </p>
        {userInfo?.statusReason && (
          <p className="mb-3 p-3 rounded-md bg-slate-800">
            <span className="font-semibold">Motif : </span>
            {userInfo.statusReason}
          </p>
        )}
        <p className="mb-5">
          Vous pouvez toujours consulter vos commandes, retirer l'argent déjà gagné et mettre à jour votre profil.
          Corrigez le problème indiqué puis
          écrivez à l'administrateur depuis l'assistance.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/seller/dashboard/profile" className="bg-red-500 text-white rounded-md px-5 py-2">
            Mon profil
          </Link>
          <Link to="/seller/dashboard/orders" className="border border-[#d0d2d6] rounded-md px-5 py-2">
            Mes commandes
          </Link>
          <Link to="/seller/dashboard/payments" className="border border-[#d0d2d6] rounded-md px-5 py-2">
            Mes paiements
          </Link>
          <Link to="/seller/dashboard/chat-support" className="border border-[#d0d2d6] rounded-md px-5 py-2">
            Contacter le support
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Deactive;

import React from "react";

const SellersDetails = () => {
  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">Details Du vendeur</h1>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <div className="w-full flex flex-wrap text-[#d0d2d6]">
          <div className="w-3/12 justify-center items-center py-3">
            <div>
              <img src="http://localhost:3000/images/demo.jpg" alt="demo" />
            </div>
          </div>

          <div className="w-4/12">
            <div className="px-0 md:px-5 py-2">
              <div className="py-2 text-lg">
                <h2>Info de Base</h2>
              </div>

              <div className="flex justify-between text-sm flex-col gap-2 p-4 rounded-md bg-[#9e97e9]">
                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Nom : </span>
                  <span>BENIE SYLVESTRE</span>
                </div>

                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Email : </span>
                  <span>benie@gmail.com</span>
                </div>

                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Role : </span>
                  <span>Vendeur</span>
                </div>

                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Status </span>
                  <span>Active</span>
                </div>

                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Status Paiement</span>
                  <span>Active</span>
                </div>
              </div>
            </div>
          </div>

          <div className="w-4/12">
            <div className="px-0 md:px-5 py-2">
              <div className="py-2 text-lg">
                <h2>Adresse</h2>
              </div>

              <div className="flex justify-between text-sm flex-col gap-2 p-4 rounded-md bg-[#9e97e9]">
                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Nom Boutique : </span>
                  <span>Anidassor Shop</span>
                </div>

                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Région : </span>
                  <span>Gontougo</span>
                </div>

                <div className="flex gap-2 font-bold text-[#000000]">
                  <span>Ville : </span>
                  <span>Tankéssé</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <form>
            <div className="flex gap-4 py-3">
              <select
                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 
                rounded-md text-[#d0d2d6]"
                name=""
                id=""
              >
                <option value="">--sélectionner Statut--</option>
                <option value="">Activé</option>
                <option value="">Désactivé</option>
              </select>

              <button
                className="bg-red-500 w-[170px] hover:shadow-red-500/40 hover:shadow-md text-white rounded-md
                px-7 py-2"
              >
                Envoyer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SellersDetails;

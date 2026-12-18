import React from "react";

const OrdersDetails = () => {
  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <div className="flex justify-between items-center p-4">
          <h2 className="text-xl text text-[#d0d2d6]">Détails commande</h2>
          <select
            className="px-4 py-2 text-[#d0d2d6] border border-slate-700 outline-none bg-[#455569]
           focus:border-indigo-500 rounded-md"
            name=""
            id=""
          >
            <option value="">En Attente</option>
            <option value="">Traitement</option>
            <option value="">Boutique</option>
            <option value="">Placé</option>
            <option value="">Annulée</option>
          </select>
        </div>

        <div className="p-4>">
          <div className="flex gap-2 text-lg text-[#d0d2d6]">
            <h2>#34344</h2>
            <span>28 Avril 2025</span>
          </div>
        </div>

        <div className="flex flex-wrap">
          <div className="w-[30%]">
            <div className="pr-3 text-[#d0d2d6] text-lg">
              <div className="flex flex-col gap-1">
                <h2 className="font-semibold pb-2">
                  Livré a : OUATTARA SALIMAN
                </h2>
                <p className="text-sm">
                  Apt. 2075 Ondricka Burg, Janstad, NM 14229-4106
                </p>
              </div>
              <div className="flex justify-start items-center gap-3">
                <h2>Status Paiement: </h2>
                <span className="text-base">Payé</span>
              </div>
              <div className="flex justify-start items-center gap-3">
                <p>Prix: </p>
                <span className="text-base">$5334</span>
              </div>

              <div className="mt-4 flex flex-col gap-4 bg-[#8288ed] rounded-md">
                <div className="text-[#d0d2d6]">
                  <div className="flex gap-3 text-md">
                    <img
                      className="w-[50px] h-[50px]"
                      src="http://localhost:3000/images/category/1.jpg"
                      alt="category"
                    />
                    <div>
                      <h2>Nom du produit</h2>
                      <p>
                        <span>Marque : </span>
                        <span>Facile</span>
                        <span className="text-lg pl-2">Quantité : 3</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-4 bg-[#8288ed] rounded-md">
                <div className="text-[#d0d2d6]">
                  <div className="flex gap-3 text-md">
                    <img
                      className="w-[50px] h-[50px]"
                      src="http://localhost:3000/images/category/1.jpg"
                      alt="category"
                    />
                    <div>
                      <h2>Nom du produit</h2>
                      <p>
                        <span>Marque : </span>
                        <span>Facile</span>
                        <span className="text-lg pl-2">Quantité : 3</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-4 bg-[#8288ed] rounded-md">
                <div className="text-[#d0d2d6]">
                  <div className="flex gap-3 text-md">
                    <img
                      className="w-[50px] h-[50px]"
                      src="http://localhost:3000/images/category/1.jpg"
                      alt="category"
                    />
                    <div>
                      <h2>Nom du produit</h2>
                      <p>
                        <span>Marque : </span>
                        <span>Facile</span>
                        <span className="text-lg pl-2">Quantité : 3</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="w-[70%]">
            <div className="pl-3">
              <div className="mt-4 flex flex-col bg-[#8288ed] rounded-md p-4">
                <div className="text-[#d0d2d6]">
                  <div className="flex justify-start items-center gap-3">
                    <h2>Commande vendeur 1</h2>
                    <span>En Attente</span>
                  </div>

                  <div>
                    <div className="text-[#d0d2d6]">
                      <div className="flex gap-3 text-md">
                        <img
                          className="w-[50px] h-[50px] mt-2"
                          src="http://localhost:3000/images/category/1.jpg"
                          alt="category"
                        />
                        <div>
                          <h2>Nom du produit</h2>
                          <p>
                            <span>Marque : </span>
                            <span>Facile</span>
                            <span className="text-lg pl-2">Quantité : 3</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-[#d0d2d6] mt-2">
                  <div className="flex justify-start items-center gap-3">
                    <h2>Commande vendeur 1</h2>
                    <span>En Attente</span>
                  </div>

                  <div>
                    <div className="text-[#d0d2d6]">
                      <div className="flex gap-3 text-md">
                        <img
                          className="w-[50px] h-[50px] mt-2"
                          src="http://localhost:3000/images/category/1.jpg"
                          alt="category"
                        />
                        <div>
                          <h2>Nom du produit</h2>
                          <p>
                            <span>Marque : </span>
                            <span>Facile</span>
                            <span className="text-lg pl-2">Quantité : 3</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrdersDetails;

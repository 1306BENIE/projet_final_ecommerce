import React, { forwardRef } from "react";
import { MdCurrencyExchange } from "react-icons/md"; // Icônes de React Icons

import { FixedSizeList as List } from "react-window";

const handleOnWheel = ({ deltaY }) => {
  console.log("handleOnWheel", deltaY);
};

const outerElementType = forwardRef((props, ref) => (
  <div ref={ref} onWheel={handleOnWheel} {...props} />
));
const Payments = () => {
  const array = [1, 2, 3, 4];

  const Row = ({ index, style }) => {
    return (
      <div style={style} className="flex text-sm text-white font-medium">
        <div className="w-[25%] p-2 whitespace-nowrap">{index + 1}</div>
        <div className="w-[25%] p-2 whitespace-nowrap">$3434</div>
        <div className="w-[25%] p-2 whitespace-nowrap">
          <span className="py-[2px] px-[5px] bg-slate-300 pb-1 text-blue-500 rounded-md text-sm">
            Pending
          </span>
        </div>
        <div className="w-[25%] p-2 whitespace-nowrap">25 Avril 2025</div>
      </div>
    );
  };

  return (
    <div className="px-2 md:px-7 py-5">
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-7 mb-7">
        {/* Ventes totales */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#fae8e8]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">$ 45</h2>
            <span className="text-sm font-bold">Ventes totales</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#fa0305] flex justify-center items-center text-xl">
            <MdCurrencyExchange className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>

        {/* Produits */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#eae5eb]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">$150</h2>
            <span className="text-sm font-bold">Montant Disponible</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#760077] flex justify-center items-center text-xl">
            <MdCurrencyExchange className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>

        {/* Vendeurs */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#e9feea]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">$100</h2>
            <span className="text-sm font-bold">Montant Prélevé</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#40cb5a] flex justify-center items-center text-xl">
            <MdCurrencyExchange className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>

        {/* Commandes */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#ecebff]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">$0</h2>
            <span className="text-md font-bold">Montant en Attente</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#0200f8] flex justify-center items-center text-xl">
            <MdCurrencyExchange className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-2 pb-4">
        <div className="bg-[#6a5fdf] text-[#d0d2d6] rounded-md p-5">
          <h2>Envoyer une demande</h2>
          <div className="pt-5 mb-5">
            <form>
              <div className="flex flex-wrap gap-3">
                <input
                  className="px-4 py-2 md:w-[75%] focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  min="0"
                  type="number"
                  name="amount"
                />
                <button
                  className="bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md
                  px-7 py-2 "
                >
                  Envoyer
                </button>
              </div>
            </form>
          </div>

          <div>
            <h2 className="text-lg pb-4">Demande en cours</h2>
            <div className="overflow-x-auto w-full">
              <div className="flex bg-[#a7a3d2] uppercase text-xs min-w-[340px] rounded-md font-bold">
                <div className="p-2 w-[25%]">No</div>
                <div className="p-2 w-[25%]">Montant</div>
                <div className="p-2 w-[25%]">Status</div>
                <div className="p-2 w-[25%]">Date</div>
              </div>

              {
                <List
                  style={{ minWidth: "340px" }}
                  className="List"
                  height={250}
                  itemCount={6}
                  itemSize={35}
                  outerElementType={outerElementType}
                >
                  {Row}
                </List>
              }
            </div>
          </div>
        </div>

        <div className="bg-[#6a5fdf] text-[#d0d2d6] rounded-md p-5">
          <div>
            <h2 className="text-lg pb-4">Retrait avec succès</h2>
            <div className="overflow-x-auto w-full">
              <div className="flex bg-[#a7a3d2] uppercase text-xs min-w-[340px] rounded-md font-bold">
                <div className="p-2 w-[25%]">No</div>
                <div className="p-2 w-[25%]">Montant</div>
                <div className="p-2 w-[25%]">Status</div>
                <div className="p-2 w-[25%]">Date</div>
              </div>

              {
                <List
                  style={{ minWidth: "340px" }}
                  className="List"
                  height={250}
                  itemCount={6}
                  itemSize={35}
                  outerElementType={outerElementType}
                >
                  {Row}
                </List>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payments;

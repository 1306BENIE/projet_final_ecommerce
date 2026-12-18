import React, { forwardRef } from "react";
import { FixedSizeList as List } from "react-window";

const handleOnWheel = ({ deltaY }) => {
  console.log("handleOnWheel", deltaY);
};

const outerElementType = forwardRef((props, ref) => (
  <div ref={ref} onWheel={handleOnWheel} {...props} />
));

const PaymentRequest = () => {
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
        <div className="w-[25%] p-2 whitespace-nowrap">
          <button
            className="bg-indigo-500 shadow-lg hover:shadow-indigo-500/50 px-3 py-[2px] cursor-pointer
            text-white rounded-sm text-sm"
          >
            Confirmer
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="bg-[#6a5fdf] p-4 rounded-md w-full">
        <h1 className="font-medium text-[#d0d2d6] text-xl pb-5">
          Demande de Retrait
        </h1>
        <div className="w-full">
          <div className="overflow-x-auto w-full">
            <div className="flex bg-[#a7a3d2] uppercase text-xs min-w-[340px] rounded-md font-bold">
              <div className="p-2 w-[25%]">No</div>
              <div className="p-2 w-[25%]">Montant</div>
              <div className="p-2 w-[25%]">Status</div>
              <div className="p-2 w-[25%]">Date</div>
              <div className="p-2 w-[25%]">Action</div>
            </div>

            {
              <List
                style={{ minWidth: "340px" }}
                className="List"
                height={150}
                itemCount={4}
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
  );
};

export default PaymentRequest;

import React, { useState } from "react";
import { LuArrowDownToLine } from "react-icons/lu";
import { Link } from "react-router-dom";
import Pagination from "../Pagination";

const Orders = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchValue, setSearchValue] = useState("");
  const [parPage, setParPage] = useState(5);
  const [show, setShow] = useState(false);
  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <div className="flex justify-between items-center">
          <select
            onChange={(e) => setParPage(parseInt(e.target.value))}
            className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 
          rounded-md text-[#d0d2d6]"
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="15">15</option>
            <option value="20">20</option>
          </select>
          <input
            className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
          rounded-md text-[#d0d2d6]"
            type="text"
            placeholder="Recherche"
          />
        </div>

        <div className="relative mt-5 overflow-x-auto">
          <div className="w-full text-sm text-left text-[#d0d2d6]">
            <div className="text-sm text-[#d0d2d6] uppercase border-b border-slate-700">
              <div className="flex justify-between items-center font-bold">
                <div className="py-3 w-[25%]">ID commande</div>
                <div className="py-3 w-[13%]">Prix</div>
                <div className="py-3 w-[18%]">Status Payement</div>
                <div className="py-3 w-[18%]">Status commande</div>
                <div className="py-3 w-[18%]">Action</div>
                <div className="py-3 w-[8%]">
                  <LuArrowDownToLine />
                </div>
              </div>
            </div>

            <div className="text-[#d0d2d6]">
              <div className="flex justify-between items-start border-b border-slate-700 ">
                <div className="py-3 w-[25%] font-medium">#3326</div>
                <div className="py-3 w-[13%] font-medium">$2552</div>
                <div className="py-3 w-[18%] font-medium">En attente</div>
                <div className="py-3 w-[18%] font-medium">En attente</div>
                <div className="py-3 w-[18%] font-medium">
                  <Link to="/admin/dashboard/order/details/3">Voir</Link>
                </div>
                <div onClick={(e) => setShow(!show)} className="py-3 w-[8%]">
                  <LuArrowDownToLine />
                </div>
              </div>

              <div
                className={
                  show
                    ? "block border-b border-slate-700 bg-[#8288ed]"
                    : "hidden"
                }
              >
                <div className="flex justify-start items-start border-b border-slate-700">
                  <div className="py-3 pl-3 whitespace-nowrap w-[25%] font-medium">
                    #3434
                  </div>
                  <div className="py-3 w-[13%] font-medium">$52</div>
                  <div className="py-3 w-[18%] font-medium">En attente</div>
                  <div className="py-3 w-[18%] font-medium">En attente</div>
                </div>

                <div className="flex justify-start items-start border-b border-slate-700">
                  <div className="py-3 pl-3 whitespace-nowrap w-[25%] font-medium">
                    #3435
                  </div>
                  <div className="py-3 w-[13%] font-medium">$54</div>
                  <div className="py-3 w-[18%] font-medium">En attente</div>
                  <div className="py-3 w-[18%] font-medium">En attente</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full flex justify-end mt-4 bottom-4 right-4">
          <Pagination
            pageNumber={currentPage}
            setpageNumber={setCurrentPage}
            totalItem={50}
            parPage={parPage}
            showItem={3}
          />
        </div>
      </div>
    </div>
  );
};

export default Orders;

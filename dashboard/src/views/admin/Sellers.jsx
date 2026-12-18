import React, { useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../Pagination";
import { FaEye } from "react-icons/fa";

const Sellers = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchValue, setSearchValue] = useState("");
  const [parPage, setParPage] = useState(5);
  const [show, setShow] = useState(false);
  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">Vendeur</h1>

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

        <div className="overflow-x-auto relative">
          <table className="w-full text-left text-sm text-[#d0d2d6] ">
            <thead className="text-sm uppercase text-[#d0d2d6] border-b border-slate-700">
              <tr>
                <th scope="col" className="text-left px-4 py-3">
                  No
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Image
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Nom
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Nom Magasin
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Status Paiement
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Email
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Région
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Ville
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Action
                </th>
              </tr>
            </thead>

            {/* Corps du tableau */}
            <tbody className="text-sm text-[#d0d2d6] border-b border-slate-700">
              {[1, 2, 3].map((d, index) => (
                <tr key={index}>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    {d}
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    <img
                      className="w-[45px] h-[45px]"
                      src={`http://localhost:3000/images/category/${d}.jpg`}
                      alt={`${d}`}
                    />
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    BENIE SYLVESTRE
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    Anidassor
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    <span>Pending</span>
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    sylvestrebenie@gmail.com
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    Gontougo
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    Tankéssé
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    <div className="flex justify-start items-center gap-4">
                      <Link
                        className="p-[6px] bg-green-500 hover:shadow-md hover:shadow-green-500/50 rounded"
                        to="/"
                      >
                        <FaEye />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

export default Sellers;

import React, { useState } from "react";
import Search from "../components/Search";
import { Link } from "react-router-dom";
import Pagination from "../Pagination";
import { FaEdit, FaEye, FaTrash } from "react-icons/fa";

const DiscountProducts = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchValue, setSearchValue] = useState("");
  const [parPage, setParPage] = useState(5);

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h2 className="text-xl text text-[#000] font-medium mb-3">
        Réduction Produit
      </h2>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <Search
          setParPage={setParPage}
          setSearchValue={setSearchValue}
          searchValue={searchValue}
        />

        <div className="overflow-x-auto relative mt-5">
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
                  Catégorie
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Marque
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Prix
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Réduction
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Stock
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
                    kaki-Men
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    T-Shirt
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    Puma
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    $232
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    15%
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    15
                  </td>
                  <td
                    scope="row"
                    className="py-1 px-4 font-medium withespace-nowrap"
                  >
                    <div className="flex justify-start items-center gap-4">
                      <Link
                        className="p-[6px] bg-yellow-500 hover:shadow-md hover:shadow-yellow-500/50 rounded"
                        to="/"
                      >
                        <FaEdit />
                      </Link>

                      <Link
                        className="p-[6px] bg-green-500 hover:shadow-md hover:shadow-green-500/50 rounded"
                        to="/"
                      >
                        <FaEye />
                      </Link>

                      <Link
                        className="p-[6px] bg-red-500 hover:shadow-md hover:shadow-red-500/50 rounded"
                        to="/"
                      >
                        <FaTrash />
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

export default DiscountProducts;

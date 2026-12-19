import React from "react";
import {
  MdOutlineKeyboardDoubleArrowLeft,
  MdOutlineKeyboardDoubleArrowRight,
} from "react-icons/md";

const Pagination = ({
  pageNumber,
  setpageNumber,
  totalItem,
  parPage,
  showItem,
}) => {
  const totalPage = Math.max(1, Math.ceil(totalItem / parPage));

  // Fenêtre de `showItem` numéros centrée sur la page courante,
  // sans jamais dépasser la première ni la dernière page.
  const startPage = Math.max(
    1,
    Math.min(pageNumber - Math.floor(showItem / 2), totalPage - showItem + 1)
  );
  const endPage = Math.min(totalPage, startPage + showItem - 1);

  const createBtn = () => {
    const btns = [];
    for (let i = startPage; i <= endPage; i++) {
      btns.push(
        <li
          key={i}
          onClick={() => setpageNumber(i)}
          className={` ${
            pageNumber === i
              ? "bg-indigo-300 shadow-lg shadow-indigo-300/50 text-white"
              : "bg-slate-600 hover:bg-indigo-400 shadow-lg hover:shadow-indigo-500/50 hover:text-white text-[#d0d2d6]"
          }
           w-[33px] h-[33px] rounded-full flex justify-center items-center cursor-pointer`}
        >
          {i}
        </li>
      );
    }
    return btns;
  };

  return (
    <>
      <ul className="flex gap-3">
        {pageNumber > 1 && (
          <li
            onClick={() => setpageNumber(pageNumber - 1)}
            className="w-[33px] h-[33px] rounded-full flex justify-center items-center bg-slate-300 text-[#000] cursor-pointer"
          >
            <MdOutlineKeyboardDoubleArrowLeft />
          </li>
        )}

        {createBtn()}

        {pageNumber < totalPage && (
          <li
            onClick={() => setpageNumber(pageNumber + 1)}
            className="w-[33px] h-[33px] rounded-full flex justify-center items-center bg-slate-300 text-[#000] cursor-pointer"
          >
            <MdOutlineKeyboardDoubleArrowRight />
          </li>
        )}
      </ul>
    </>
  );
};

export default Pagination;

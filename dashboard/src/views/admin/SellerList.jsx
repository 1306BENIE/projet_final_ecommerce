import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaEye } from "react-icons/fa";
import Search from "../components/Search";
import Pagination from "../Pagination";
import { get_sellers } from "../../store/Reducers/sellerReducer";
import { DEFAULT_SELLER_AVATAR, formatDate } from "../../utils/sellerStatus";

const PAGES = {
  pending: {
    title: "Demandes des vendeurs",
    empty: "Aucune demande en attente",
    dateLabel: "Inscrit le",
    date: (s) => s.createdAt,
  },
  active: {
    title: "Vendeurs actifs",
    empty: "Aucun vendeur actif",
    dateLabel: "Activé le",
    date: (s) => s.statusUpdatedAt,
  },
  deactive: {
    title: "Vendeurs désactivés",
    empty: "Aucun vendeur désactivé",
    dateLabel: "Désactivé le",
    date: (s) => s.statusUpdatedAt,
  },
};

// Liste des vendeurs d'un statut donné (une page admin par statut).
const SellerList = ({ status }) => {
  const page = PAGES[status];
  const columns = ["No", "Image", "Nom", "Boutique", "Email", "Ville", page.dateLabel, "Action"];
  const dispatch = useDispatch();
  const { sellers, totalSeller, listLoading, listError } = useSelector((state) => state.seller);

  const [currentPage, setCurrentPage] = useState(1);
  const [parPage, setParPage] = useState(5);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    dispatch(get_sellers({ status, page: currentPage, parPage, searchValue: debouncedSearch }));
  }, [dispatch, status, currentPage, parPage, debouncedSearch, reloadKey]);

  const messageRow = (content) => (
    <tr>
      <td colSpan={columns.length} className="py-6 px-4 text-center">
        {content}
      </td>
    </tr>
  );

  const renderRows = () => {
    if (listError && sellers.length === 0) {
      return messageRow(
        <>
          <p className="mb-2">{listError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        </>
      );
    }
    if (listLoading && sellers.length === 0) return messageRow("Chargement des vendeurs…");
    if (sellers.length === 0) {
      return messageRow(debouncedSearch ? `Aucun vendeur ne correspond à « ${debouncedSearch} »` : page.empty);
    }
    return sellers.map((seller, index) => (
      <tr key={seller._id}>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{(currentPage - 1) * parPage + index + 1}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">
          <img
            className="w-[45px] h-[45px] object-cover rounded-full"
            src={seller.image || DEFAULT_SELLER_AVATAR}
            alt={seller.name}
          />
        </td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{seller.name}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">
          {seller.shopInfo?.shopName || <span className="opacity-70 italic">Non renseignée</span>}
        </td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{seller.email}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{seller.shopInfo?.city || "—"}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{formatDate(page.date(seller))}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">
          <Link
            to={`/admin/dashboard/seller/details/${seller._id}`}
            aria-label={`Voir la fiche de ${seller.name}`}
            title="Voir la fiche"
            className="inline-flex p-[6px] bg-green-500 rounded hover:shadow-lg hover:shadow-green-500/50"
          >
            <FaEye />
          </Link>
        </td>
      </tr>
    ));
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">{page.title}</h1>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <Search
          parPage={parPage}
          setParPage={(value) => {
            setParPage(value);
            setCurrentPage(1);
          }}
          searchValue={searchValue}
          setSearchValue={setSearchValue}
          label="vendeurs"
        />

        <div className="relative overflow-x-auto mt-5">
          <table className="w-full text-left text-sm text-[#d0d2d6]">
            <thead className="text-sm uppercase text-[#d0d2d6] border-b border-slate-700">
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{renderRows()}</tbody>
          </table>
        </div>

        {totalSeller > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination
              pageNumber={currentPage}
              setpageNumber={setCurrentPage}
              totalItem={totalSeller}
              parPage={parPage}
              showItem={3}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerList;

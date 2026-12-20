import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaEdit, FaTrash } from "react-icons/fa";
import { toast } from "sonner";
import Search from "../components/Search";
import Pagination from "../Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import { delete_product, get_products } from "../../store/Reducers/productReducer";
import { discountedPrice, formatMoney } from "../../utils/money";

const COLUMNS = ["No", "Image", "Nom", "Catégorie", "Marque", "Prix", "Remise", "Stock", "Actions"];

// Liste des produits du vendeur connecté.
// discounted : n'affiche que les produits en promotion (page « Produits en promotion »).
const Products = ({ discounted = false }) => {
  const dispatch = useDispatch();
  const { products, totalProduct, listLoading, listError, deletingId } = useSelector((state) => state.product);

  const [currentPage, setCurrentPage] = useState(1);
  const [parPage, setParPage] = useState(5);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);

  // Recherche lancée 400 ms après la dernière frappe.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    dispatch(get_products({ parPage, page: currentPage, searchValue: debouncedSearch, discounted }));
  }, [dispatch, parPage, currentPage, debouncedSearch, discounted, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const confirmDelete = async () => {
    try {
      const { message } = await dispatch(delete_product(toDelete._id)).unwrap();
      toast.success(message);
      setToDelete(null);
      // Dernière ligne d'une page (hors première) : retour à la page précédente.
      if (products.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else reload();
    } catch (err) {
      toast.error(err?.error || "Une erreur inattendue est survenue");
      setToDelete(null);
    }
  };

  const messageRow = (content) => (
    <tr>
      <td colSpan={COLUMNS.length} className="py-6 px-4 text-center">
        {content}
      </td>
    </tr>
  );

  const renderRows = () => {
    if (listError && products.length === 0) {
      return messageRow(
        <>
          <p className="mb-2">{listError}</p>
          <button type="button" onClick={reload} className="underline font-semibold">
            Réessayer
          </button>
        </>
      );
    }
    if (listLoading && products.length === 0) return messageRow("Chargement des produits…");
    if (products.length === 0) {
      if (debouncedSearch) return messageRow(`Aucun produit ne correspond à « ${debouncedSearch} »`);
      if (discounted) return messageRow("Aucun produit en promotion pour le moment");
      return messageRow(
        <>
          Vous n'avez pas encore de produit.{" "}
          <Link to="/seller/dashboard/add-product" className="underline font-semibold">
            Ajouter un produit
          </Link>
        </>
      );
    }

    return products.map((product, index) => (
      <tr key={product._id}>
        <td className="py-1 px-4 font-medium whitespace-nowrap">{(currentPage - 1) * parPage + index + 1}</td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          <img className="w-[45px] h-[45px] object-cover rounded" src={product.images[0]?.url} alt={product.name} />
        </td>
        <td className="py-1 px-4 font-medium max-w-[220px] truncate" title={product.name}>
          {product.name}
        </td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">{product.categoryId?.name || "—"}</td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">{product.brand}</td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          {product.discount > 0 ? (
            <>
              <span>{formatMoney(discountedPrice(product.price, product.discount))}</span>{" "}
              <span className="line-through text-xs opacity-70">{formatMoney(product.price)}</span>
            </>
          ) : (
            formatMoney(product.price)
          )}
        </td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          {product.discount > 0 ? `${product.discount} %` : "Aucune"}
        </td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          {product.stock > 0 ? product.stock : <span className="text-red-200 font-semibold">Épuisé</span>}
        </td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          <div className="flex justify-start items-center gap-4">
            <Link
              to={`/seller/dashboard/edit-product/${product._id}`}
              aria-label={`Modifier ${product.name}`}
              title="Modifier"
              className="p-[6px] bg-yellow-500 rounded hover:shadow-lg hover:shadow-yellow-500/50"
            >
              <FaEdit />
            </Link>
            <button
              type="button"
              onClick={() => setToDelete(product)}
              disabled={deletingId === product._id}
              aria-label={`Supprimer ${product.name}`}
              title="Supprimer"
              className="p-[6px] bg-red-500 rounded hover:shadow-lg hover:shadow-red-500/50 disabled:opacity-50"
            >
              <FaTrash />
            </button>
          </div>
        </td>
      </tr>
    ));
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[#000000] font-semibold text-lg mb-3">
        {discounted ? "Produits en promotion" : "Mes produits"}
      </h1>

      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <Search
          parPage={parPage}
          setParPage={(value) => {
            setParPage(value);
            setCurrentPage(1);
          }}
          setSearchValue={setSearchValue}
          searchValue={searchValue}
          label="produits"
        />

        <div className="relative overflow-x-auto mt-5">
          <table className="w-full text-sm text-left text-[#d0d2d6]">
            <thead className="text-sm text-[#d0d2d6] uppercase border-b border-slate-700">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="py-3 px-4">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{renderRows()}</tbody>
          </table>
        </div>

        {totalProduct > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination
              pageNumber={currentPage}
              setpageNumber={setCurrentPage}
              totalItem={totalProduct}
              parPage={parPage}
              showItem={3}
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Supprimer le produit ?"
        message={
          toDelete
            ? `« ${toDelete.name} » et toutes ses images seront supprimés définitivement. Cette action est irréversible.`
            : ""
        }
        confirmLabel="Supprimer"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
};

export default Products;

import { useState, useEffect, useRef } from "react";
import Pagination from "../Pagination";
import { FaEdit, FaImage, FaTrash } from "react-icons/fa";
import { IoMdCloseCircle } from "react-icons/io";
import { PropagateLoader } from "react-spinners";
import { toast } from "sonner";
import { OverrideStyle } from "../../utils/utils";
import { useDispatch, useSelector } from "react-redux";
import ConfirmDialog from "../components/ConfirmDialog";
import {
  categoryAdd,
  deleteCategory,
  get_category,
  updateCategory,
} from "../../store/Reducers/categoryReducer";

// Mêmes règles que le backend : refuser tôt évite un envoi inutile.
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_NAME_LENGTH = 50;
const EMPTY_FORM = { name: "", image: null };

const Category = () => {
  const dispatch = useDispatch();
  const { categorys, totalCategory, listLoading, listError, saving, deletingId } = useSelector(
    (state) => state.category
  );

  // Liste
  const [currentPage, setCurrentPage] = useState(1);
  const [parPage, setParPage] = useState(5);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Formulaire (ajout ou modification)
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState("");
  const [editing, setEditing] = useState(null);
  const fileInputRef = useRef(null);

  // Suppression
  const [toDelete, setToDelete] = useState(null);

  // Attend 400 ms après la dernière frappe avant de lancer la recherche.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    dispatch(get_category({ parPage, page: currentPage, searchValue: debouncedSearch }));
  }, [dispatch, parPage, currentPage, debouncedSearch, reloadKey]);

  // L'aperçu d'un fichier local occupe de la mémoire : on le libère quand il change.
  useEffect(() => {
    if (!preview.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const reload = () => setReloadKey((key) => key + 1);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setPreview("");
    setEditing(null);
    setShow(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const imageHandle = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error("Format d'image non accepté (JPEG, PNG, WebP ou GIF)");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Image trop volumineuse (5 Mo maximum)");
      e.target.value = "";
      return;
    }
    setForm((current) => ({ ...current, image: file }));
    setPreview(URL.createObjectURL(file));
  };

  const startEdit = (category) => {
    setEditing(category);
    setForm({ name: category.name, image: null });
    setPreview(category.image);
    setShow(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const submit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return toast.error("Le nom de la catégorie est obligatoire");
    if (name.length > MAX_NAME_LENGTH) return toast.error("Nom trop long (50 caractères maximum)");
    if (!editing && !form.image) return toast.error("Choisissez une image pour la catégorie");

    try {
      const action = editing
        ? updateCategory({ id: editing._id, name, image: form.image })
        : categoryAdd({ name, image: form.image });
      const { message } = await dispatch(action).unwrap();
      toast.success(message);
      resetForm();
      if (editing) {
        reload();
      } else {
        // Nouvelle catégorie : elle apparaît en tête de la page 1, sans filtre.
        setSearchValue("");
        setDebouncedSearch("");
        setCurrentPage(1);
        reload();
      }
    } catch (err) {
      toast.error(err?.error || "Une erreur inattendue est survenue");
    }
  };

  const confirmDelete = async () => {
    try {
      const { message } = await dispatch(deleteCategory(toDelete._id)).unwrap();
      toast.success(message);
      if (editing?._id === toDelete._id) resetForm();
      setToDelete(null);
      // Dernière ligne d'une page (hors première) : on revient à la page précédente.
      if (categorys.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else reload();
    } catch (err) {
      toast.error(err?.error || "Une erreur inattendue est survenue");
      setToDelete(null);
    }
  };

  const renderRows = () => {
    if (listError && categorys.length === 0) {
      return (
        <tr>
          <td colSpan={4} className="py-6 px-4 text-center">
            <p className="mb-2">{listError}</p>
            <button type="button" onClick={reload} className="underline font-semibold">
              Réessayer
            </button>
          </td>
        </tr>
      );
    }
    if (listLoading && categorys.length === 0) {
      return (
        <tr>
          <td colSpan={4} className="py-6 px-4 text-center">
            Chargement des catégories…
          </td>
        </tr>
      );
    }
    if (categorys.length === 0) {
      return (
        <tr>
          <td colSpan={4} className="py-6 px-4 text-center">
            {debouncedSearch
              ? `Aucune catégorie ne correspond à « ${debouncedSearch} »`
              : "Aucune catégorie pour le moment"}
          </td>
        </tr>
      );
    }
    return categorys.map((category, index) => (
      <tr key={category._id} className={editing?._id === category._id ? "bg-[#5a50c9]" : undefined}>
        <td className="py-1 px-4 font-medium whitespace-nowrap">{(currentPage - 1) * parPage + index + 1}</td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          <img className="w-[45px] h-[45px] object-cover rounded" src={category.image} alt={category.name} />
        </td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">{category.name}</td>
        <td className="py-1 px-4 font-medium whitespace-nowrap">
          <div className="flex justify-start items-center gap-4">
            <button
              type="button"
              onClick={() => startEdit(category)}
              aria-label={`Modifier ${category.name}`}
              title="Modifier"
              className="p-[6px] bg-yellow-500 hover:shadow-md hover:shadow-yellow-500/50 rounded"
            >
              <FaEdit />
            </button>
            <button
              type="button"
              onClick={() => setToDelete(category)}
              disabled={deletingId === category._id}
              aria-label={`Supprimer ${category.name}`}
              title="Supprimer"
              className="p-[6px] bg-red-500 hover:shadow-md hover:shadow-red-500/50 rounded disabled:opacity-50"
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
      <div className="flex lg:hidden justify-between items-center mb-5 p-4 bg-[#6a5fdf] rounded-md">
        <h1 className="text-[#d0d2d6] font-semibold text-lg">Catégorie</h1>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShow(true);
          }}
          className="bg-red-500 shadow-lg hover:shadow-red-500/40 px-4 py-2 cursor-pointer text-white text-sm rounded-sm"
        >
          Ajouter
        </button>
      </div>

      <div className="flex flex-wrap w-full">
        <div className="w-full lg:w-7/12">
          <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
            <div className="flex justify-between items-center">
              <select
                aria-label="Nombre de catégories par page"
                onChange={(e) => {
                  setParPage(parseInt(e.target.value, 10));
                  setCurrentPage(1);
                }}
                value={parPage}
                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]"
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="15">15</option>
                <option value="20">20</option>
              </select>
              <input
                aria-label="Rechercher une catégorie"
                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]"
                type="text"
                placeholder="Recherche"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
              />
            </div>

            <div className="overflow-x-auto relative">
              <table className="w-full text-left text-sm text-[#d0d2d6]">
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
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="text-sm text-[#d0d2d6] border-b border-slate-700">{renderRows()}</tbody>
              </table>
            </div>

            {totalCategory > parPage && (
              <div className="w-full flex justify-end mt-4 bottom-4 right-4">
                <Pagination
                  pageNumber={currentPage}
                  setpageNumber={setCurrentPage}
                  totalItem={totalCategory}
                  parPage={parPage}
                  showItem={3}
                />
              </div>
            )}
          </div>
        </div>

        <div
          className={`w-[320px] lg:w-5/12 translate-x-100 lg:relative lg:right-0 fixed ${
            show ? "right-0" : "-right-[340px]"
          } z-[999] top-0 transition-all duration-500`}
        >
          <div className="w-full pl-5">
            <div className="bg-[#6a5fdf] h-screen lg:h-auto px-3 py-2 lg:rounded-md text-[#d0d2d6]">
              <div className="flex justify-between items-center mb-4">
                <h1 className="w-full text-center font-semibold text-xl mb-4 text-[#d0d2d6]">
                  {editing ? "Modifier la catégorie" : "Ajouter Catégorie"}
                </h1>
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Fermer le formulaire"
                  className="block lg:hidden"
                >
                  <IoMdCloseCircle />
                </button>
              </div>

              <form onSubmit={submit} noValidate>
                <div className="flex flex-col w-full gap-1 mb-3">
                  <label htmlFor="name">Nom Catégorie</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
                    className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#fff] border border-slate-700 rounded-md text-[#000]"
                    type="text"
                    id="name"
                    name="category_name"
                    maxLength={MAX_NAME_LENGTH}
                    placeholder="Nom de la Catégorie"
                  />
                </div>

                <div>
                  <label
                    className="flex justify-center items-center flex-col h-[238px] cursor-pointer border border-dashed hover:border-red-500 w-full border-[#d0d2d6]"
                    htmlFor="image"
                  >
                    {preview ? (
                      <img className="h-full w-full object-cover" src={preview} alt="Aperçu de l'image de la catégorie" />
                    ) : (
                      <>
                        <span>
                          <FaImage />
                        </span>
                        <span>Sélectionner une image</span>
                      </>
                    )}
                  </label>
                  <input
                    ref={fileInputRef}
                    onChange={imageHandle}
                    className="hidden"
                    type="file"
                    id="image"
                    name="image"
                    accept={IMAGE_TYPES.join(",")}
                  />
                  <p className="mt-1 text-xs">
                    {editing
                      ? "Image facultative : laissez vide pour garder l'image actuelle."
                      : "JPEG, PNG, WebP ou GIF, 5 Mo maximum."}
                  </p>

                  <div className="mt-4">
                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-red-800 w-full p-2 hover:shadow-red-300/50 hover:shadow-lg text-white rounded-md px-7 py-2 text-xl font-bold mb-3 disabled:opacity-70"
                    >
                      {saving ? (
                        <PropagateLoader color="#FFF" cssOverride={OverrideStyle} />
                      ) : editing ? (
                        "Mettre à jour"
                      ) : (
                        "Ajout Catégorie"
                      )}
                    </button>
                    {editing && (
                      <button
                        type="button"
                        onClick={resetForm}
                        disabled={saving}
                        className="w-full p-2 rounded-md border border-[#d0d2d6] font-semibold mb-3"
                      >
                        Annuler la modification
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Supprimer la catégorie ?"
        message={
          toDelete
            ? `« ${toDelete.name} » et son image seront supprimées définitivement. Cette action est irréversible.`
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

export default Category;

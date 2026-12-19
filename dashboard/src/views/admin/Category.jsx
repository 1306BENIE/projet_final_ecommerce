import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Pagination from "../Pagination";
import { FaEdit, FaImage, FaTrash } from "react-icons/fa";
import { IoMdCloseCircle } from "react-icons/io";
import { PropagateLoader } from "react-spinners";
import { toast, Toaster } from "sonner";
import { OverrideStyle } from "../../utils/utils";
import { useDispatch, useSelector } from "react-redux";
import {
  categoryAdd,
  get_category,
  messageClear,
} from "../../store/Reducers/categoryReducer";

const Category = () => {
  const dispatch = useDispatch();

  const [currentPage, setCurrentPage] = useState(1);
  const [parPage, setParPage] = useState(5);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [show, setShow] = useState(false);
  const [imageShow, setImageShow] = useState("");
  const { loader, errorMessage, successMessage, categorys, totalCategory } =
    useSelector((state) => state.category);

  const [state, setState] = useState({
    name: "",
    image: "",
  });

  // Attend 400 ms après la dernière frappe avant de lancer la recherche.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    dispatch(
      get_category({
        parPage,
        page: currentPage,
        searchValue: debouncedSearch,
      })
    );
  }, [dispatch, parPage, currentPage, debouncedSearch]);

  const imageHandle = (e) => {
    let files = e.target.files;
    if (files.length > 0) {
      setImageShow(URL.createObjectURL(files[0]));
      setState({
        ...state,
        image: files[0],
      });
    }
  };

  const add_category = (e) => {
    e.preventDefault();
    dispatch(categoryAdd(state));
    // console.log(state);
  };

  useEffect(() => {
    if (errorMessage) {
      toast.error(errorMessage);
      dispatch(messageClear());
    }
    if (successMessage) {
      toast.success(successMessage);
      dispatch(messageClear());
      // Réinitialise le formulaire et recharge la liste : la nouvelle
      // catégorie apparaît en tête de la page 1.
      setState({ name: "", image: "" });
      setImageShow("");
      setShow(false);
      setSearchValue("");
      setDebouncedSearch("");
      if (currentPage === 1) {
        dispatch(get_category({ parPage, page: 1, searchValue: "" }));
      } else {
        setCurrentPage(1);
      }
    }
  }, [errorMessage, successMessage, dispatch, currentPage, parPage]);

  return (
    <div className="px-2 lg:px-7 pt-5">
      <Toaster position="top-right" richColors />
      <div className="flex lg:hidden justify-between items-center mb-5 p-4 bg-[#6a5fdf] rounded-md">
        <h1 className="text-[#d0d2d6] font-semibold text-lg">Catégorie</h1>
        <button
          onClick={() => setShow(true)}
          className="bg-red-500 shadow-lg hover:shadow-red-500/40 px-4 py-2 cursor-pointer text-white
         text-sm rounded-sm"
        >
          Ajouter
        </button>
      </div>

      <div className="flex flex-wrap w-full">
        <div className="w-full lg:w-7/12">
          <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
            <div className="flex justify-between items-center">
              <select
                onChange={(e) => {
                  setParPage(parseInt(e.target.value, 10));
                  setCurrentPage(1);
                }}
                value={parPage}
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
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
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
                      Action
                    </th>
                  </tr>
                </thead>

                {/* Corps du tableau */}
                <tbody className="text-sm text-[#d0d2d6] border-b border-slate-700">
                  {categorys.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 px-4 text-center">
                        {debouncedSearch
                          ? `Aucune catégorie ne correspond à « ${debouncedSearch} »`
                          : "Aucune catégorie pour le moment"}
                      </td>
                    </tr>
                  )}
                  {categorys.map((category, index) => (
                    <tr key={category._id}>
                      <td
                        className="py-1 px-4 font-medium withespace-nowrap"
                      >
                        {(currentPage - 1) * parPage + index + 1}
                      </td>
                      <td
                        className="py-1 px-4 font-medium withespace-nowrap"
                      >
                        <img
                          className="w-[45px] h-[45px] object-cover rounded"
                          src={category.image}
                          alt={category.name}
                        />
                      </td>
                      <td
                        className="py-1 px-4 font-medium withespace-nowrap"
                      >
                        {category.name}
                      </td>
                      <td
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
                  Ajouter Catégorie
                </h1>

                <div onClick={() => setShow(false)} className="block lg:hidden">
                  <IoMdCloseCircle />
                </div>
              </div>

              <form onSubmit={add_category}>
                <div className="flex flex-col w-full gap-1 mb-3">
                  <label htmlFor="name">Nom Catégorie</label>
                  <input
                    value={state.name}
                    onChange={(e) =>
                      setState({ ...state, name: e.target.value })
                    }
                    className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#fff] border border-slate-700
                    rounded-md text-[#000]"
                    type="text"
                    id="name"
                    name="category_name"
                    placeholder="Nom de la Catégorie "
                  />
                </div>

                <div>
                  <label
                    className="flex justify-center items-center flex-col h-[238px] cursor-pointer border border-dashed
                    hover:border-red-500 w-full border-[#d0d2d6]"
                    htmlFor="image"
                  >
                    {imageShow ? (
                      <img className="h-full w-full" src={imageShow} alt="" />
                    ) : (
                      <>
                        <span>
                          <FaImage />
                        </span>
                        <span>Sélectionner</span>
                      </>
                    )}
                  </label>
                  <input
                    onChange={imageHandle}
                    className="hidden"
                    type="file"
                    id="image"
                    name="image"
                  />

                  <div className="mt-4">
                    <button
                      disabled={loader ? true : false}
                      className="bg-red-800 w-full p-2 hover:shadow-red-300/50 hover:shadow-lg text-white rounded-md px-7
                      py-2 text-xl font-bold mb-3"
                    >
                      {loader ? (
                        <PropagateLoader
                          color="#FFF"
                          cssOverride={OverrideStyle}
                        />
                      ) : (
                        "Ajout Catégorie"
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Category;

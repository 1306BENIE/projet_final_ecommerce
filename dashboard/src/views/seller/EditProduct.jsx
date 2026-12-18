import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IoIosImages } from "react-icons/io";
import { IoMdCloseCircle } from "react-icons/io";

const EditProduct = () => {
  const categorys = [
    {
      id: 1,
      name: "Sport",
    },
    {
      id: 2,
      name: "Mobile",
    },
    {
      id: 3,
      name: "Computer",
    },
    {
      id: 4,
      name: "Watch",
    },
    {
      id: 5,
      name: "Pant",
    },
    {
      id: 6,
      name: "Tshirt",
    },
  ];

  const [state, setState] = useState({
    name: "",
    description: "",
    discount: "",
    price: "",
    brand: "",
    stock: "",
  });

  const inputHandle = (e) => {
    setState({
      ...state,
      [e.target.name]: e.target.value,
    });
  };

  const [cateshow, setCateShow] = useState(false);
  const [category, setCategory] = useState("");
  const [allCategory, setAllCategory] = useState(categorys);
  const [searchvalue, setSearchValue] = useState("");

  const categorySearch = (e) => {
    const value = e.target.value;
    setSearchValue(value);
    if (!value) {
      setAllCategory(categorys);
    }

    let srcValue = allCategory.filter(
      (c) => c.name.toLowerCase().indexOf(value.toLowerCase()) > -1
    );
    setAllCategory(srcValue);
  };

  const [images, setImages] = useState([]);
  const [imageShow, setImageShow] = useState([]);

  const changeImage = (img, files) => {
    if (files.length > 0) {
      console.log(img);
      console.log(files[0]);
    }
  };

  useEffect(() => {
    setState({
      name: "Mens T-shirt",
      description: "Un T-shirt de qualité à base de coton",
      discount: 15,
      price: 45,
      brand: "Puma",
      stock: 10,
    });
    setCategory("Mobile");
    setImageShow([
      "http://localhost:3000/images/admin.jpg",
      "http://localhost:3000/images/demo.jpg",
      "http://localhost:3000/images/seller.png",
    ]);
  }, []);

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="w-full bg-[#6a5fdf] p-4 rounded-md">
        <div className="flex justify-between items-center pb-4">
          <h1 className="font-semibold text-lg text-[#d0d2d6]">
            Modifier le produit
          </h1>
          <Link
            to="/seller/dashboard/products"
            className="px-7 py-2 my-2 rounded-md text-white hover:shadow-lg bg-blue-500 hover:shadow-blue-500/50 font-serif"
          >
            Tous les produits
          </Link>
        </div>

        <div>
          <form>
            <div className="flex flex-col mb-3 md:flex-row gap-4 w-full text-[#d0d2d6]">
              <div className="flex flex-col w-full gap-1">
                <label htmlFor="name">Nom Produit</label>
                <input
                  className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  onChange={inputHandle}
                  value={state.name}
                  type="text"
                  id="name"
                  name="name"
                  placeholder="Ajouter un produit"
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label htmlFor="name">Marque Produit</label>
                <input
                  className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  onChange={inputHandle}
                  value={state.brand}
                  type="text"
                  id="brand"
                  name="brand"
                  placeholder="Marque du Produit"
                />
              </div>
            </div>

            <div className="flex flex-col mb-3 md:flex-row gap-4 w-full text-[#d0d2d6]">
              <div className="flex flex-col w-full gap-1 relative">
                <label htmlFor="category">Catégorie</label>
                <input
                  className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  readOnly
                  onClick={() => setCateShow(!cateshow)}
                  onChange={inputHandle}
                  value={category}
                  type="text"
                  id="category"
                  placeholder="--Selectionne Catégorie--"
                />

                <div
                  className={`absolute top-[101%] bg-[#455769] w-full transition-all ${
                    cateshow ? "scale-100" : "scale-0"
                  }`}
                >
                  <div className="w-full px-4 py-2 fixed">
                    <input
                      value={searchvalue}
                      onChange={categorySearch}
                      className="px-3 py-1 focus:border-indigo-500 outline-none bg-transparent border border-slate-700
                      rounded-md w-full text-[#d0d2d6] overflow-hidden"
                      type="text"
                      placeholder="Recherche"
                    />
                  </div>

                  <div className="pt-14"></div>
                  <div className="flex justify-start items-start flex-col h-[200px] overflow-x-scrool">
                    {allCategory.map((c, i) => (
                      <span
                        className={`px-4 py-2 hover:bg-indigo-500 hover:text-white hover:shadow-lg w-full cursor-pointer
                          ${category === c.name && "bg-indigo-500"}`}
                        onClick={() => {
                          setCateShow(false);
                          setCategory(c.name);
                          setSearchValue("");
                          setAllCategory(categorys);
                        }}
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label htmlFor="stock">Stock Produit</label>
                <input
                  className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  onChange={inputHandle}
                  value={state.stock}
                  type="text"
                  id="stock"
                  name="stock"
                  placeholder="Stock du produit"
                />
              </div>
            </div>

            <div className="flex flex-col mb-3 md:flex-row gap-4 w-full text-[#d0d2d6]">
              <div className="flex flex-col w-full gap-1">
                <label htmlFor="price">Prix</label>
                <input
                  className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  onChange={inputHandle}
                  value={state.price}
                  type="number"
                  id="price"
                  name="price"
                  placeholder="Prix"
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label htmlFor="discount">Réduction</label>
                <input
                  className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                  onChange={inputHandle}
                  value={state.discount}
                  type="number"
                  id="discount"
                  name="discount"
                  placeholder="Réduction en %"
                />
              </div>
            </div>

            <div className="flex flex-col w-full gap-1 text-[#d0d2d6] mb-5">
              <label htmlFor="description">Description</label>
              <textarea
                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700
                  rounded-md text-[#d0d2d6]"
                onChange={inputHandle}
                value={state.description}
                id="description"
                name="description"
                placeholder="Description..."
                cols="10"
                rows="4"
              ></textarea>
            </div>

            <div className="grid lg:grid-cols-4 grid-cols-1 md:grid-cols-3 sm:grid-cols-2 sm:gap-4 md:gap-4 gap-3 w-full mb-4 text-[#d0d2d6]"></div>
            <div className="flex gap-4">
              {imageShow.map((img, i) => (
                <label htmlFor={i}>
                  <img className="h-[150px] w-[250px]" src={img} alt="" />
                  <input
                    onChange={(e) => changeImage(img, e.target.files)}
                    className="hidden"
                    type="file"
                    id={i}
                  />
                </label>
              ))}
            </div>
            <div>
              <button
                className="bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md
                  px-7 py-2 my-2"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditProduct;

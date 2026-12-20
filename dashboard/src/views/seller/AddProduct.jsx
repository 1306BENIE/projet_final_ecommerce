import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { PropagateLoader } from "react-spinners";
import { toast } from "sonner";
import { add_product } from "../../store/Reducers/productReducer";
import { EMPTY_PRODUCT_FORM, PRODUCT_LIMITS, toProductPayload } from "../../utils/productRules";
import { OverrideStyle } from "../../utils/utils";
import ProductFields from "./ProductFields";
import ImageGrid from "./ImageGrid";

const AddProduct = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { saving } = useSelector((state) => state.product);
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  // Images choisies, pas encore envoyées : { key, file, url (aperçu local) }
  const [images, setImages] = useState([]);
  const nextKey = useRef(0);

  // Les aperçus locaux occupent de la mémoire : libérés au démontage de la page.
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url)), []);

  const toPreview = (file) => {
    nextKey.current += 1;
    return { key: nextKey.current, file, url: URL.createObjectURL(file) };
  };

  // Effets de bord (création / libération des aperçus) hors des fonctions de
  // mise à jour d'état : React peut exécuter celles-ci deux fois en mode strict.
  const addImages = (files) => setImages([...images, ...files.map(toPreview)]);

  const replaceImage = (key, file) => {
    const old = images.find((image) => image.key === key);
    if (!old) return;
    URL.revokeObjectURL(old.url);
    const fresh = toPreview(file);
    setImages(images.map((image) => (image.key === key ? fresh : image)));
  };

  const removeImage = (key) => {
    const old = images.find((image) => image.key === key);
    if (old) URL.revokeObjectURL(old.url);
    setImages(images.filter((image) => image.key !== key));
  };

  const resetForm = () => {
    images.forEach((image) => URL.revokeObjectURL(image.url));
    setImages([]);
    setForm(EMPTY_PRODUCT_FORM);
  };

  const submit = async (e) => {
    e.preventDefault();
    const { fields, error } = toProductPayload(form);
    if (error) return toast.error(error);
    if (images.length === 0) return toast.error("Ajoutez au moins une image");

    try {
      const { message } = await dispatch(add_product({ fields, images: images.map((i) => i.file) })).unwrap();
      // Le formulaire est vidé pour enchaîner un autre ajout.
      resetForm();
      toast.success(message, {
        action: { label: "Voir mes produits", onClick: () => navigate("/seller/dashboard/products") },
      });
    } catch (err) {
      toast.error(err?.error || "Une erreur inattendue est survenue");
    }
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="w-full bg-[#6a5fdf] p-4 rounded-md">
        <div className="flex justify-between items-center pb-4">
          <h1 className="font-semibold text-lg text-[#d0d2d6]">Ajouter un produit</h1>
          <Link
            to="/seller/dashboard/products"
            className="px-7 py-2 my-2 rounded-md text-white hover:shadow-lg bg-blue-500 hover:shadow-blue-500/50"
          >
            Mes produits
          </Link>
        </div>

        <form onSubmit={submit} noValidate>
          <ProductFields form={form} setForm={setForm} disabled={saving} />

          <ImageGrid
            images={images}
            max={PRODUCT_LIMITS.MAX_IMAGES}
            onAdd={addImages}
            onReplace={replaceImage}
            onRemove={removeImage}
            disabled={saving}
          />

          <button
            type="submit"
            disabled={saving}
            className="bg-red-500 w-[280px] hover:shadow-red-300/50 hover:shadow-lg text-white rounded-md px-7 py-2 mb-3 disabled:opacity-70"
          >
            {saving ? <PropagateLoader color="#fff" cssOverride={OverrideStyle} /> : "Ajouter le produit"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddProduct;

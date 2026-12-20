import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { PropagateLoader } from "react-spinners";
import { toast } from "sonner";
import {
  add_product_images,
  delete_product_image,
  get_product,
  replace_product_image,
  update_product,
} from "../../store/Reducers/productReducer";
import { minorToInput } from "../../utils/money";
import { EMPTY_PRODUCT_FORM, PRODUCT_LIMITS, toProductPayload } from "../../utils/productRules";
import { OverrideStyle } from "../../utils/utils";
import ConfirmDialog from "../components/ConfirmDialog";
import ProductFields from "./ProductFields";
import ImageGrid from "./ImageGrid";

// Produit renvoyé par l'API → valeurs du formulaire.
const productToForm = (product) => ({
  name: product.name,
  brand: product.brand,
  category: product.categoryId ? { _id: product.categoryId._id, name: product.categoryId.name } : null,
  stock: String(product.stock),
  price: minorToInput(product.price),
  discount: String(product.discount),
  description: product.description,
});

const showError = (err) => toast.error(err?.error || "Une erreur inattendue est survenue");

const EditProduct = () => {
  const { productId } = useParams();
  const dispatch = useDispatch();
  const { product, productLoading, productError, saving, imageBusy } = useSelector((state) => state.product);
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  const [reloadKey, setReloadKey] = useState(0);
  const [imageToRemove, setImageToRemove] = useState(null);

  // Chargement du produit et pré-remplissage du formulaire. Les actions sur les
  // images mettent à jour le produit sans écraser les champs en cours de saisie.
  useEffect(() => {
    let active = true;
    dispatch(get_product(productId))
      .unwrap()
      .then((data) => active && setForm(productToForm(data.product)))
      .catch(() => {}); // erreur affichée via productError
    return () => {
      active = false;
    };
  }, [dispatch, productId, reloadKey]);

  const submit = async (e) => {
    e.preventDefault();
    const { fields, error } = toProductPayload(form);
    if (error) return toast.error(error);
    try {
      const data = await dispatch(update_product({ id: productId, fields })).unwrap();
      setForm(productToForm(data.product));
      toast.success(data.message);
    } catch (err) {
      showError(err);
    }
  };

  const runImageAction = async (action) => {
    try {
      const { message } = await dispatch(action).unwrap();
      toast.success(message);
    } catch (err) {
      showError(err);
    }
  };

  const confirmRemoveImage = async () => {
    const imageId = imageToRemove;
    setImageToRemove(null);
    await runImageAction(delete_product_image({ id: productId, imageId }));
  };

  const header = (
    <div className="flex justify-between items-center pb-4">
      <h1 className="font-semibold text-lg text-[#d0d2d6]">Modifier le produit</h1>
      <Link
        to="/seller/dashboard/products"
        className="px-7 py-2 my-2 rounded-md text-white hover:shadow-lg bg-blue-500 hover:shadow-blue-500/50"
      >
        Mes produits
      </Link>
    </div>
  );

  let content;
  if (productError) {
    content = (
      <div className="py-10 text-center text-[#d0d2d6]">
        <p className="mb-2">{productError}</p>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
          Réessayer
        </button>
      </div>
    );
  } else if (productLoading || !product) {
    content = <p className="py-10 text-center text-[#d0d2d6]">Chargement du produit…</p>;
  } else {
    content = (
      <form onSubmit={submit} noValidate>
        <ProductFields form={form} setForm={setForm} disabled={saving} />

        <h2 className="text-[#d0d2d6] font-semibold mb-1">Images</h2>
        <p className="text-[#d0d2d6] text-xs mb-3">
          Les changements d'images sont enregistrés immédiatement. Cliquez sur une image pour la remplacer.
        </p>
        <ImageGrid
          images={product.images.map((image) => ({ key: image._id, url: image.url }))}
          max={PRODUCT_LIMITS.MAX_IMAGES}
          minImages={1}
          busyKey={imageBusy}
          disabled={saving}
          onAdd={(files) => runImageAction(add_product_images({ id: productId, files }))}
          onReplace={(imageId, file) => runImageAction(replace_product_image({ id: productId, imageId, file }))}
          onRemove={setImageToRemove}
        />

        <button
          type="submit"
          disabled={saving}
          className="bg-red-500 w-[280px] hover:shadow-red-300/50 hover:shadow-lg text-white rounded-md px-7 py-2 mb-3 disabled:opacity-70"
        >
          {saving ? <PropagateLoader color="#fff" cssOverride={OverrideStyle} /> : "Enregistrer les modifications"}
        </button>
      </form>
    );
  }

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="w-full bg-[#6a5fdf] p-4 rounded-md">
        {header}
        {content}
      </div>

      <ConfirmDialog
        open={Boolean(imageToRemove)}
        title="Retirer cette image ?"
        message="L'image sera supprimée définitivement du produit."
        confirmLabel="Retirer"
        onConfirm={confirmRemoveImage}
        onCancel={() => setImageToRemove(null)}
      />
    </div>
  );
};

export default EditProduct;

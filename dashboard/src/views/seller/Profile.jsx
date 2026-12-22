import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FaRegEdit } from "react-icons/fa";
import { FadeLoader, PropagateLoader } from "react-spinners";
import { toast } from "sonner";
import { change_password, update_shop_info, upload_profile_image } from "../../store/Reducers/authReducer";
import { IMAGE_TYPES, imageFileError } from "../../utils/productRules";
import { DEFAULT_SELLER_AVATAR, SELLER_STATUS, statusLabel } from "../../utils/sellerStatus";
import { OverrideStyle } from "../../utils/utils";

const inputClass =
  "px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6] placeholder:text-[#c5c7cf]";

const SHOP_FIELDS = [
  { name: "shopName", label: "Nom de la boutique", placeholder: "Exemple : Chez Ami", max: 60 },
  { name: "region", label: "Région", placeholder: "Exemple : Lagunes", max: 60 },
  { name: "city", label: "Ville", placeholder: "Exemple : Abidjan", max: 60 },
  { name: "commune", label: "Commune", placeholder: "Exemple : Cocody", max: 60 },
];

const EMPTY_PASSWORDS = { oldPassword: "", newPassword: "", confirmPassword: "" };

const showError = (err) => toast.error(err?.error || "Une erreur inattendue est survenue");

const Profile = () => {
  const dispatch = useDispatch();
  const { userInfo, profileBusy } = useSelector((state) => state.auth);
  const shopInfo = userInfo?.shopInfo || {};
  const hasShop = Boolean(shopInfo.shopName);

  const [editingShop, setEditingShop] = useState(false);
  const [shopForm, setShopForm] = useState({ shopName: "", region: "", city: "", commune: "" });
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);

  const showShopForm = !hasShop || editingShop;

  const startShopEdit = () => {
    setShopForm({
      shopName: shopInfo.shopName || "",
      region: shopInfo.region || "",
      city: shopInfo.city || "",
      commune: shopInfo.commune || "",
    });
    setEditingShop(true);
  };

  const imageHandle = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const error = imageFileError(file);
    if (error) return toast.error(error);
    try {
      const { message } = await dispatch(upload_profile_image(file)).unwrap();
      toast.success(message);
    } catch (err) {
      showError(err);
    }
  };

  const saveShop = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(Object.entries(shopForm).map(([key, value]) => [key, value.trim()]));
    if (values.shopName.length < 2) return toast.error("Le nom de la boutique doit contenir au moins 2 caractères");
    const missing = SHOP_FIELDS.find((field) => !values[field.name]);
    if (missing) return toast.error(`${missing.label} : champ obligatoire`);
    try {
      const { message } = await dispatch(update_shop_info(values)).unwrap();
      toast.success(message);
      setEditingShop(false);
    } catch (err) {
      showError(err);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const { oldPassword, newPassword, confirmPassword } = passwords;
    if (!oldPassword) return toast.error("Saisissez votre mot de passe actuel");
    if (newPassword.length < 8) return toast.error("Le nouveau mot de passe doit contenir au moins 8 caractères");
    if (newPassword !== confirmPassword) return toast.error("La confirmation ne correspond pas au nouveau mot de passe");
    if (newPassword === oldPassword) return toast.error("Le nouveau mot de passe doit être différent de l'ancien");
    try {
      const { message } = await dispatch(change_password({ oldPassword, newPassword })).unwrap();
      toast.success(message);
      setPasswords(EMPTY_PASSWORDS);
    } catch (err) {
      showError(err);
    }
  };

  if (!userInfo) return null;

  return (
    <div className="px-2 lg:px-7 pt-5">
      {userInfo.status === "pending" && (
        <div role="status" className="mb-4 p-4 rounded-md bg-yellow-100 text-yellow-900 text-sm">
          Votre compte est en attente de validation par l'administrateur.
          {hasShop
            ? " Votre boutique est renseignée : l'administrateur peut maintenant examiner votre demande."
            : " Renseignez votre boutique ci-dessous : c'est indispensable pour que votre compte soit validé."}
        </div>
      )}
      {userInfo.status === "deactive" && (
        <div role="status" className="mb-4 p-4 rounded-md bg-red-100 text-red-900 text-sm">
          Votre compte est désactivé.{userInfo.statusReason && ` Motif : ${userInfo.statusReason}`}
        </div>
      )}

      <div className="w-full flex flex-wrap">
        <div className="w-full md:w-6/12">
          <div className="w-full p-4 bg-[#6a5fdf] text-[#d0d2d6] rounded-md">
            <div className="flex justify-center items-center py-3">
              <label
                className={`h-[150px] w-[150px] relative overflow-hidden rounded-full ${
                  profileBusy === "image" ? "cursor-wait" : "cursor-pointer"
                }`}
                htmlFor="profile-image"
                title="Changer la photo"
              >
                <img
                  className="w-full h-full object-cover"
                  src={userInfo.image || DEFAULT_SELLER_AVATAR}
                  alt={userInfo.name}
                />
                {profileBusy === "image" && (
                  <div className="bg-slate-600 opacity-70 inset-0 absolute flex justify-center items-center">
                    <FadeLoader color="#fff" />
                  </div>
                )}
              </label>
              <input
                className="hidden"
                type="file"
                id="profile-image"
                accept={IMAGE_TYPES.join(",")}
                disabled={profileBusy === "image"}
                onChange={imageHandle}
              />
            </div>
            <p className="text-center text-xs mb-2">Cliquez sur la photo pour la changer (5 Mo maximum).</p>

            <div className="px-0 md:px-5 py-2">
              <div className="flex flex-col text-sm gap-2 p-4 bg-slate-800 rounded-md">
                <div className="flex gap-2">
                  <span>Nom :</span>
                  <span>{userInfo.name}</span>
                </div>
                <div className="flex gap-2">
                  <span>Email :</span>
                  <span>{userInfo.email}</span>
                </div>
                <div className="flex gap-2">
                  <span>Rôle :</span>
                  <span>Vendeur</span>
                </div>
                <div className="flex gap-2 items-center">
                  <span>Statut :</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${SELLER_STATUS[userInfo.status]?.badge || ""}`}>
                    {statusLabel(userInfo.status)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span>Compte Stripe :</span>
                  <span>{userInfo.payment === "active" ? "Prêt pour les virements" : "Pas encore relié"}</span>
                  <Link to="/seller/dashboard/payments" className="underline font-semibold">
                    Gérer mes paiements
                  </Link>
                </div>
              </div>
            </div>

            <div className="px-0 md:px-5 py-2">
              <h2 className="text-lg font-semibold mb-2">Ma boutique</h2>
              {showShopForm ? (
                <form onSubmit={saveShop} noValidate>
                  <fieldset disabled={profileBusy === "shop"}>
                    {SHOP_FIELDS.map((field) => (
                      <div key={field.name} className="flex flex-col w-full gap-1 mb-3">
                        <label htmlFor={field.name}>{field.label}</label>
                        <input
                          className={inputClass}
                          type="text"
                          id={field.name}
                          name={field.name}
                          maxLength={field.max}
                          placeholder={field.placeholder}
                          value={shopForm[field.name]}
                          onChange={(e) => setShopForm((current) => ({ ...current, [field.name]: e.target.value }))}
                        />
                      </div>
                    ))}
                    <div className="flex gap-3">
                      <button
                        type="submit"
                        className="min-w-[140px] bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md px-7 py-2 my-2 disabled:opacity-70"
                      >
                        {profileBusy === "shop" ? (
                          <PropagateLoader color="#fff" size={8} cssOverride={OverrideStyle} />
                        ) : (
                          "Enregistrer"
                        )}
                      </button>
                      {hasShop && (
                        <button
                          type="button"
                          onClick={() => setEditingShop(false)}
                          className="border border-[#d0d2d6] rounded-md px-5 py-2 my-2"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </fieldset>
                </form>
              ) : (
                <div className="flex flex-col text-sm gap-2 p-4 bg-slate-800 relative rounded-md">
                  <button
                    type="button"
                    onClick={startShopEdit}
                    aria-label="Modifier ma boutique"
                    title="Modifier"
                    className="absolute top-2 right-2 p-[6px] bg-yellow-500 rounded hover:shadow-lg hover:shadow-yellow-500/50"
                  >
                    <FaRegEdit />
                  </button>
                  {SHOP_FIELDS.map((field) => (
                    <div key={field.name} className="flex gap-2">
                      <span>{field.label} :</span>
                      <span>{shopInfo[field.name]}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="w-full md:w-6/12">
          <div className="w-full md:pl-7 mt-6 md:mt-0">
            <div className="bg-[#6a5fdf] text-[#d0d2d6] rounded-md p-4">
              <h2 className="text-lg font-semibold mb-3">Changer de mot de passe</h2>
              <form onSubmit={savePassword} noValidate>
                <fieldset disabled={profileBusy === "password"}>
                  {[
                    ["oldPassword", "Mot de passe actuel", "current-password"],
                    ["newPassword", "Nouveau mot de passe (8 caractères minimum)", "new-password"],
                    ["confirmPassword", "Confirmer le nouveau mot de passe", "new-password"],
                  ].map(([name, label, autoComplete]) => (
                    <div key={name} className="flex flex-col w-full gap-1 mb-3">
                      <label htmlFor={name}>{label}</label>
                      <input
                        className={inputClass}
                        type="password"
                        id={name}
                        name={name}
                        autoComplete={autoComplete}
                        maxLength={128}
                        value={passwords[name]}
                        onChange={(e) => setPasswords((current) => ({ ...current, [name]: e.target.value }))}
                      />
                    </div>
                  ))}
                  <button
                    type="submit"
                    className="min-w-[160px] bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md px-7 py-2 my-2 disabled:opacity-70"
                  >
                    {profileBusy === "password" ? (
                      <PropagateLoader color="#fff" size={8} cssOverride={OverrideStyle} />
                    ) : (
                      "Modifier le mot de passe"
                    )}
                  </button>
                </fieldset>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;

import React from "react";
import { FaImages } from "react-icons/fa";
import { FadeLoader } from "react-spinners";
import { FaRegEdit } from "react-icons/fa";

const Profile = () => {
  const image = true;
  const loader = true;
  const status = "active";
  const userInfo = false;
  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="w-full flex flex-wrap">
        <div className="w-full md:w-6/12">
          <div className="w-full p-4 bg-[#6a5fdf] text-[#d0d2d6] rounded-md">
            <div className="flex justify-center items-center py-3">
              {image ? (
                <label
                  className="h-[150px] w-[200px] cursor-pointer relative p-3 overflow-hidden"
                  htmlFor="img"
                >
                  <img src="http://localhost:3000/images/demo.jpg" alt="demo" />

                  {!loader && (
                    <div className="bg-slate-600 top-0 left-0 opacity-70 w-full h-full absolute flex justify-center items-center z-20">
                      <span>
                        <FadeLoader />
                      </span>
                    </div>
                  )}
                </label>
              ) : (
                <label
                  className="flex justify-center items-center flex-col h-[150px] w-[200px] cursor-pointer border border-dashed
                 hover:border-red-500 border-[#d0d2d6] relative"
                  htmlFor="img"
                >
                  <span>
                    <FaImages />
                  </span>
                  <span>Selectionne image</span>
                  {loader && (
                    <div className="bg-slate-600 top-0 left-0 opacity-70 w-full h-full absolute flex justify-center items-center z-20">
                      <span>
                        <FadeLoader />
                      </span>
                    </div>
                  )}
                </label>
              )}
              <input className="hidden" type="file" id="img" />
            </div>

            <div className="px-0 md:px-5 py-2">
              <div className="flex justify-between flex-col text-sm gap-2 p-4 bg-slate-800 relative rounded-md">
                <span className="absolute top-2 right-2 p-[6px] bg-yellow-500 rounded hover:shadow-lg hover:bg-yellow-500/50 cursor-pointer">
                  <FaRegEdit />
                </span>
                <div className="flex gap-2">
                  <span>Nom : </span>
                  <span>N'zian Alexis</span>
                </div>
                <div className="flex gap-2">
                  <span>Email : </span>
                  <span>nzian.alexis@gmail.com</span>
                </div>
                <div className="flex gap-2">
                  <span>Role : </span>
                  <span>Vendeur</span>
                </div>
                <div className="flex gap-2">
                  <span>Status : </span>
                  <span>Active</span>
                </div>
                <div className="flex gap-2">
                  <span>compte de paiement : </span>
                  <p>
                    {status === "active" ? (
                      <span className="text-sm bg-green-500 text-white cursor-pointer font-normal px-2 py-0.5 ml-2 rounded">
                        Pending
                      </span>
                    ) : (
                      <span className="text-sm bg-blue-500 text-white cursor-pointer font-normal px-2 py-0.5 ml-2 rounded">
                        Cliquer active
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-0 md:px-5 py-2</div>">
              {!userInfo ? (
                <form>
                  <div className="flex flex-col w-full gap-1 mb-3">
                    <label htmlFor="shop">Entreprise</label>
                    <input
                      className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                      type="text"
                      id="shop"
                      name="shopName"
                      placeholder="Nom Entreprise"
                    />
                  </div>

                  <div className="flex flex-col w-full gap-1 mb-3">
                    <label htmlFor="region">Région</label>
                    <input
                      className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                      type="text"
                      id="region"
                      name="region"
                      placeholder="Nom de la région"
                    />
                  </div>

                  <div className="flex flex-col w-full gap-1 mb-3">
                    <label htmlFor="division">Ville</label>
                    <input
                      className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                      type="text"
                      id="division"
                      name="division"
                      placeholder="Nom de la ville"
                    />
                  </div>

                  <div className="flex flex-col w-full gap-1 mb-3">
                    <label htmlFor="commune">Commune</label>
                    <input
                      className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                      type="text"
                      id="commune"
                      name="commune"
                      placeholder="Nom de la commune"
                    />
                  </div>

                  <button
                    className="bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md
                    px-7 py-2 my-2"
                  >
                    Enregistrer
                  </button>
                </form>
              ) : (
                <div className="flex justify-between flex-col text-sm gap-2 p-4 bg-slate-800 relative rounded-md">
                  <span className="absolute top-2 right-2 p-[6px] bg-yellow-500 rounded hover:shadow-lg hover:bg-yellow-500/50 cursor-pointer">
                    <FaRegEdit />
                  </span>
                  <div className="flex gap-2">
                    <span>Entreprise :</span>
                    <span>Anidassor</span>
                  </div>
                  <div className="flex gap-2">
                    <span>Région :</span>
                    <span>lagune</span>
                  </div>
                  <div className="flex gap-2">
                    <span>Ville : </span>
                    <span>Abidjan</span>
                  </div>
                  <div className="flex gap-2">
                    <span>Commune : </span>
                    <span>Cocody</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="w-full md:w-6/12">
          <div className="w-full pl-4 md:pl-7 mt-6 md:mt-0">
            <div className="bg-[#6a5fdf] text-[#d0d2d6] rounded-md p-4">
              <h2 className="text-[#d0d2d6] text-lg font-semibold mb-3">
                Change Mot de Passe
              </h2>
              <form>
                <div className="flex flex-col w-full gap-1 mb-3">
                  <label htmlFor="shop">Email</label>
                  <input
                    className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                    type="email"
                    id="email"
                    name="email"
                    placeholder="Email..."
                  />
                </div>

                <div className="flex flex-col w-full gap-1 mb-3">
                  <label htmlFor="oldPassword">Mot de Passe</label>
                  <input
                    className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                    type="password"
                    id="oldPassword"
                    name="oldPassword"
                    placeholder="Ancien Mot de Passe"
                  />
                </div>

                <div className="flex flex-col w-full gap-1 mb-3">
                  <label htmlFor="newPassword">Nouveau Mot de Passe</label>
                  <input
                    className="px-4 py-2 focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700
                        rounded-md text-[#d0d2d6]"
                    type="password"
                    id="newPassword"
                    name="newPassword"
                    placeholder="Nouveau Mot de Passe"
                  />
                </div>

                <button
                  className="bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md
                    px-7 py-2 my-2"
                >
                  Sauvegarder
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;

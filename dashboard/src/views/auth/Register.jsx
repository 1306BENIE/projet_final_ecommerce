import React, { useEffect, useState } from "react";
import { OverrideStyle } from "../../utils/utils";
import {
  seller_register,
  messageClear,
} from "../../store/Reducers/authReducer";
import { PropagateLoader } from "react-spinners";
import { Link, useNavigate } from "react-router-dom";
import { FaGoogle } from "react-icons/fa";
import { FaFacebook } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast, Toaster } from "sonner";

const Register = () => {
  const navigate = useNavigate();

  const dispatch = useDispatch();
  const { loader, successMessage, errorMessage } = useSelector(
    (state) => state.auth
  );
  const [state, setState] = useState({
    name: "",
    email: "",
    password: "",
  });

  const inputHandle = (e) => {
    setState({
      ...state,
      [e.target.name]: e.target.value,
    });
  };
  // console.log(state)

  const submit = (e) => {
    e.preventDefault();
    dispatch(seller_register(state));
    // console.log(state);
  };

  useEffect(() => {
    if (successMessage) {
      toast.success(successMessage);
      dispatch(messageClear());
      setTimeout(() => {
        navigate("/");
      }, 2000);
    }

    if (errorMessage) {
      toast.error(errorMessage);
      dispatch(messageClear());
    }
  }, [successMessage, errorMessage, dispatch, navigate]);

  return (
    <div className="min-w-screen min-h-screen flex justify-center items-center bg-[#cdcae9]">
      <Toaster position="top-right" richColors />
      <div className="w-[450px] text-white p-2">
        <div className="bg-[#6968d1] p-4 rounded-md">
          <h2 className="text-xl mb-4 font-bold">
            Bienvenue sur le commerce électronique
          </h2>
          <p className="text-sm mb-3 font-medium">
            Veuillez enregistrer un compte s'il vous plaît!
          </p>

          <form onSubmit={submit}>
            <div className="flex flex-col w-full gap-1 mb-3">
              <label htmlFor="name">Nom & Prénom(s)</label>
              <input
                onChange={inputHandle}
                value={state.name}
                className="px-3 py-2 outline-none border border-slate-400 bg-transparent rounded-md"
                type="text"
                id="name"
                name="name"
                placeholder="Exemple: BENIE SYLVESTRE"
                required
              />
            </div>

            <div className="flex flex-col w-full gap-1 mb-3">
              <label htmlFor="email">Email</label>
              <input
                onChange={inputHandle}
                value={state.email}
                className="px-3 py-2 outline-none border border-slate-400 bg-transparent rounded-md"
                type="email"
                id="email"
                name="email"
                placeholder="Exemple: sylvestrebenie@gmail.com"
                required
              />
            </div>

            <div className="flex flex-col w-full gap-1 mb-3">
              <label htmlFor="name">Mot de passe</label>
              <input
                onChange={inputHandle}
                value={state.password}
                className="px-3 py-2 outline-none border border-slate-400 bg-transparent rounded-md"
                type="password"
                id="password"
                name="password"
                placeholder=" Votre mot de passe"
                required
              />
            </div>

            <div className="flex items-center w-full gap-3 mb-3">
              <input
                className="w-6 h-6 ml-1 text-blue-600 overflow-hidden bg-gray-200 rounded border-gray-300 focus:ring-blue-500"
                type="checkbox"
                name="checkbox"
                id="checkbox"
              />
              <label htmlFor="checkbox">
                J'accepte la politique de confidentialité et les conditions
                d'utilisation{" "}
              </label>
            </div>

            <button
              disabled={loader ? true : false}
              className="bg-slate-800 w-full p-2 hover:shadow-blue-300/ hover:shadow-lg text-white rounded-md px-7
            py-2 text-xl font-bold mb-3"
            >
              {loader ? (
                <PropagateLoader color="#FFF" cssOverride={OverrideStyle} />
              ) : (
                "S'inscrire"
              )}
            </button>

            <div className="flex items-center justify-center mb-3 gap-3">
              <p>
                Vous avez déjà un compte ?
                <Link className="font-bold" to="/login">
                  {" "}
                  Se connecter
                </Link>
              </p>
            </div>

            <div className="w-full flex items-center justify-center mb-3">
              <div className="w-[45%] bg-slate-700 h-[1px]"></div>
              <div className="w-[10%] flex justify-center items-center">
                <span className="pb-1 font-medium">Or</span>
              </div>
              <div className="w-[45%] bg-slate-700 h-[1px]"></div>
            </div>

            <div className="flex justify-center items-center gap-3">
              <div
                className="w-[135px] h-[35px] flex justify-center items-center rounded-md bg-orange-700 shadow-lg
              hover:shadow-orange-700/50 cursor-pointer overflow-hidden"
              >
                <span>
                  <FaGoogle />
                </span>
              </div>

              <div
                className="w-[135px] h-[35px] flex justify-center items-center rounded-md bg-blue-700 shadow-lg
              hover:shadow-blue-700/50 cursor-pointer overflow-hidden"
              >
                <span>
                  <FaFacebook />
                </span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;

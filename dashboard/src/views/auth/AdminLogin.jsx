import React, { useEffect, useState } from "react";
import { OverrideStyle } from "../../utils/utils";
import { useDispatch, useSelector } from "react-redux";
import { PropagateLoader } from "react-spinners";
import { admin_login, messageClear } from "../../store/Reducers/authReducer";
import { toast, Toaster } from "sonner";
import { useNavigate } from "react-router-dom";

const AdminLogin = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loader, errorMessage, successMessage } = useSelector(
    (state) => state.auth
  );

  const [state, setState] = useState({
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
    dispatch(admin_login(state));
    // console.log(state)
  };

  useEffect(() => {
    if (errorMessage) {
      toast.error(errorMessage);
      dispatch(messageClear());
    }
    if (successMessage) {
      toast.success(successMessage);
      dispatch(messageClear());
      setTimeout(() => {
        navigate("/");
      }, 2000);
    }
  }, [errorMessage, successMessage, dispatch, navigate]);

  return (
    <div className="min-w-screen min-h-screen flex justify-center items-center bg-[#cdcae9]">
      <Toaster position="top-right" richColors />
      <div className="w-[450px] text-white p-2">
        <div className="bg-[#6968d1] p-4 rounded-md">
          <div className="h-[76px] flex justify-center items-center">
            <div className="w-[180px] h-[50px]">
              <img
                className="w-full h-full"
                src="http://localhost:3000/images/logo.png"
                alt="Logo"
              />
            </div>
          </div>

          <form onSubmit={submit}>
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
              <label htmlFor="password">Mot de passe</label>
              <input
                onChange={inputHandle}
                value={state.password}
                className="px-3 py-2 outline-none border border-slate-400 bg-transparent rounded-md"
                type="password"
                id="password"
                name="password"
                placeholder="Votre mot de passe"
                required
              />
            </div>

            <button
              disabled={loader ? true : false}
              className="bg-slate-800 w-full p-2 hover:shadow-blue-300/ hover:shadow-lg text-white rounded-md px-7
            py-2 text-xl font-bold mb-3"
            >
              {loader ? (
                <PropagateLoader color="#FFF" cssOverride={OverrideStyle} />
              ) : (
                "Se connecter"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;

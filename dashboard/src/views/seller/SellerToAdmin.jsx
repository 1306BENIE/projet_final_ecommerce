import React from "react";

const SellerToAdmin = () => {
  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="bg-[#6a5fdf] px-4 py-4 rounded-md w-full h-[calc(100vh-140px)]">
        <div className="flex h-full w-full relative">
          <div className="w-full md:pl-4">
            <div className="flex justify-between items-center">
              <div className="flex justify-start items-center gap-3">
                <div className="relative">
                  <img
                    className="w-[45px] h-[45px] border-green-500 border-2 max-w-[45px] p-[2x] rounded-full"
                    src="http://localhost:3000/images/demo.jpg"
                    alt="admin"
                  />
                  <div className="w-[10px] h-[10px] rounded-full right-0 bottom-0 absolute bg-green-500"></div>
                </div>
                <h2 className="text-[#d0d2d6] font-semibold text-base">
                  Assistance
                </h2>
              </div>
            </div>

            <div className="py-4">
              <div className="bg-[#475569] h-[calc(100vh-290px)] rounded-md p-3 overflow-y-auto">
                <div className="w-full flex justify-start items-center">
                  <div className="flex justify-start items-start gap-2 md:px-3 py-2 max-w-full lg:max-w-[85%]">
                    <div>
                      <img
                        className="w-[38px] h-[38px] rounded-full border-2 border-white max-w-[38px] p-[2px]"
                        src="http://localhost:3000/images/admin.jpg"
                        alt="demo"
                      />
                    </div>

                    <div
                      className=" flex justify-center items-start flex-col w-full py-1 px-2 rounded-md text-white bg-blue-500
                      shadow-md shadow-blue-500/50"
                    >
                      <span>Comment vas-tu ?</span>
                    </div>
                  </div>
                </div>

                <div className="w-full flex justify-end items-center">
                  <div className="flex justify-start items-start gap-2 md:px-3 py-2 max-w-full lg:max-w-[85%]">
                    <div
                      className=" flex justify-center items-start flex-col w-full py-1 px-2 rounded-md text-white bg-red-500
                      shadow-md shadow-red-500/50"
                    >
                      <span>Comment vas-tu ?</span>
                    </div>
                    <div>
                      <img
                        className="w-[38px] h-[38px] rounded-full border-2 border-white max-w-[38px] p-[2px]"
                        src="http://localhost:3000/images/demo.jpg"
                        alt="demo"
                      />
                    </div>
                  </div>
                </div>

                <div className="w-full flex justify-start items-center">
                  <div className="flex justify-start items-start gap-2 md:px-3 py-2 max-w-full lg:max-w-[85%]">
                    <div>
                      <img
                        className="w-[38px] h-[38px] rounded-full border-2 border-white max-w-[38px] p-[2px]"
                        src="http://localhost:3000/images/admin.jpg"
                        alt="demo"
                      />
                    </div>

                    <div
                      className=" flex justify-center items-start flex-col w-full py-1 px-2 rounded-md text-white bg-blue-500
                      shadow-md shadow-blue-500/50"
                    >
                      <span>Comment vas-tu ?</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <form className="flex gap-3">
              <input
                className="w-full flex justify-between px-2 border border-slate-700 items-center py-[5px] focus:border-blue-500
              rounded-md outline-none bg-transparent text-[#d0d2d6]"
                type="text"
                placeholder="Saisissez vote message..."
              />
              <button
                className="flex justify-center items-center shadow-lg bg-[#06b6d4] hover:shadow-cyan-500/50 font-semibold
                w-[85px] h-[35px] rounded-md text-white"
              >
                Envoyer
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SellerToAdmin;

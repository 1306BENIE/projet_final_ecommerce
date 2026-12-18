import React from "react";
import { Link } from "react-router-dom"; // Pour la navigation interne
import { MdCurrencyExchange, MdProductionQuantityLimits } from "react-icons/md"; // Icônes de React Icons
import { FaShoppingCart } from "react-icons/fa";
import Chart from "react-apexcharts"; // Librairie de graphique

// Composant principal
const SellerDashboard = () => {
  // Données et options pour le graphique ApexCharts
  const state = {
    series: [
      {
        name: "Ventes",
        data: [23, 34, 45, 40, 50, 60, 26, 54, 90, 78, 13, 90],
      },
      {
        name: "Revenues",
        data: [55, 27, 45, 40, 50, 32, 26, 54, 40, 78, 13, 90],
      },
      {
        name: "Ventes",
        data: [34, 23, 45, 40, 50, 60, 26, 54, 80, 38, 13, 90],
      },
    ],
    options: {
      chart: {
        background: "transparent",
        foreColor: "#d0d2d6",
        toolbar: { show: false },
        animations: {
          enabled: true,
          easing: "easeinout",
        },
      },
      dataLabels: { enabled: false },
      stroke: { curve: "smooth", width: 2 },
      xaxis: {
        categories: [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ],
      },
      legend: {
        show: true,
        position: "top",
        horizontalAlign: "center",
        fontSize: "14px",
        labels: { colors: "#f0f0f0" },
      },
      responsive: [
        {
          breakpoint: 768,
          options: {
            chart: { height: 300 },
            plotOptions: {
              bar: { horizontal: true },
            },
            legend: { position: "bottom" },
          },
        },
      ],
    },
  };

  return (
    <div className="px-2 md:px-7 py-5">
      {/* Cartes de statistiques */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-7">
        {/* Ventes totales */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#fae8e8]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">$ 45</h2>
            <span className="text-md font-medium">Ventes totales</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#fa0305] flex justify-center items-center text-xl">
            <MdCurrencyExchange className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>

        {/* Produits */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#eae5eb]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">20</h2>
            <span className="text-md font-medium">Produits</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#760077] flex justify-center items-center text-xl">
            <MdProductionQuantityLimits className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>

        {/* Vendeurs */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#e9feea]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">10</h2>
            <span className="text-md font-medium">commades</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#40cb5a] flex justify-center items-center text-xl">
            <FaShoppingCart className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>

        {/* Commandes */}
        <div className="flex justify-between items-center rounded-md gap-3 p-5 bg-[#ecebff]">
          <div className="flex flex-col text-[#5c5a5a]">
            <h2 className="text-2xl font-bold">2</h2>
            <span className="text-md font-medium">Commandes en cours</span>
          </div>
          <div className="w-[40px] h-[48px] rounded-full bg-[#0200f8] flex justify-center items-center text-xl">
            <FaShoppingCart className="text-[#fae8e8] shadow-lg" />
          </div>
        </div>
      </div>

      {/* Section Graphique + Messages */}
      <div className="w-full flex flex-wrap mt-7">
        {/* 📈 Graphique */}
        <div className="w-full lg:w-7/12 lg:pr-3">
          <div className="w-full h-[460px] bg-[#6a5fdf] rounded-md p-4 text-[#d0d2d6] shadow-md overflow-x-auto">
            <Chart
              options={state.options}
              series={state.series}
              type="bar"
              height={350}
            />
          </div>
        </div>

        {/* Messages récents */}
        <div className="w-full lg:w-5/12 lg:pl-4 mt-6 lg:mt-0">
          <div className="w-full h-[460px] bg-[#6a5fdf] rounded-md p-5 shadow-md">
            <div className="flex justify-between items-center">
              <h2 className="text-[#d0d2d6] text-lg font-semibold pb-3">
                Message récent du client
              </h2>
              <Link
                className="font-semibold text-sm text-[#d0d2d6] mb-2"
                to="/"
              >
                Voir plus
              </Link>
            </div>

            {/* Message - à dupliquer */}
            {[1, 2, 3].map((_, index) => (
              <div
                key={index}
                className="flex flex-col gap-2 pt-6 text-[#d0d2d6]"
              >
                <ol className="relative border-1 border-slate-500 ml-4">
                  <li className="mb-3 ml-6">
                    {/* Avatar */}
                    <div className="absolute flex -left-5 shadow-lg justify-center items-center w-10 h-10 bg-[#6a5fdf] p-[4px] rounded-full border-2 border-slate-700 z-10">
                      <img
                        className="w-full h-full rounded-full"
                        src="http://localhost:3000/images/admin.jpg"
                        alt="admin"
                      />
                    </div>

                    {/* Contenu du message */}
                    <div className="p-3 bg-slate-800 rounded-lg border border-slate-600 shadow-sm">
                      <div className="flex justify-between items-center mb-2">
                        <Link className="text-md font-normal" to="/">
                          Client
                        </Link>
                        <time className="text-sm font-normal">
                          Il y a 1 jours
                        </time>
                      </div>
                      <div className="p-2 text-xs font-normal bg-slate-700 rounded-lg border border-slate-800">
                        <p>Comment vas-tu ?</p>
                      </div>
                    </div>
                  </li>
                </ol>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section commande recentes*/}
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md mt-6 shadow-md">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-semibold text-[#d0d2d6]">
            Commandes récentes
          </h2>
          <Link className="font-semibold text-sm text-[#d0d2d6]" to="/">
            Voir plus
          </Link>
        </div>

        <div className="overflow-x-auto relative">
          <table className="w-full text-left text-sm text-[#d0d2d6] ">
            <thead className="text-sm uppercase text-[#d0d2d6] border-b border-slate-700">
              <tr>
                <th scope="col" className="text-left px-4 py-3">
                  Commandes Id
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Prix
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Status des payements
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Status des commandes
                </th>
                <th scope="col" className="text-left px-4 py-3">
                  Active
                </th>
              </tr>
            </thead>

            {/* Corps du tableau */}
            <tbody className="text-sm text-[#d0d2d6] border-b border-slate-700">
              {[1, 2, 3].map((_, index) => (
                <tr key={index}>
                  <td
                    scope="row"
                    className="py-3 px-4 font-medium withespace-nowrap"
                  >
                    #34344
                  </td>
                  <td
                    scope="row"
                    className="py-3 px-4 font-medium withespace-nowrap"
                  >
                    $344
                  </td>
                  <td
                    scope="row"
                    className="py-3 px-4 font-medium withespace-nowrap"
                  >
                    En attente
                  </td>
                  <td
                    scope="row"
                    className="py-3 px-4 font-medium withespace-nowrap"
                  >
                    En attente
                  </td>
                  <td
                    scope="row"
                    className="py-3 px-4 font-medium withespace-nowrap"
                  >
                    <Link to="/">Voir</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;

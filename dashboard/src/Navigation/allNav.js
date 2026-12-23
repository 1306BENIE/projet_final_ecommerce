import React from "react";

import { AiOutlineDashboard, AiOutlineShoppingCart } from "react-icons/ai";
import { BiCategory } from "react-icons/bi";
import { FaUsers, FaUserTimes } from "react-icons/fa";
import { MdPayment, MdInsights, MdViewCarousel } from "react-icons/md";
import { FaCodePullRequest } from "react-icons/fa6";
import { IoIosChatbubbles } from "react-icons/io";
import { IoAddSharp } from "react-icons/io5";
import { MdViewList, MdRateReview } from "react-icons/md";
import { TbBasketDiscount } from "react-icons/tb";
import { LiaLuggageCartSolid } from "react-icons/lia";
import { BsChatQuoteFill } from "react-icons/bs";
import { CgProfile } from "react-icons/cg";

export const allNav = [
  {
    id: 1,
    title: "Dashboard",
    icon: <AiOutlineDashboard />,
    role: "admin",
    path: "/admin/dashboard",
  },
  {
    id: 19,
    title: "Analyse",
    icon: <MdInsights />,
    role: "admin",
    path: "/admin/dashboard/analytics",
  },
  {
    id: 2,
    title: "commandes",
    icon: <AiOutlineShoppingCart />,
    role: "admin",
    path: "/admin/dashboard/orders",
  },
  {
    id: 3,
    title: "Catégorie",
    icon: <BiCategory />,
    role: "admin",
    path: "/admin/dashboard/category",
  },
  {
    id: 18,
    title: "Avis clients",
    icon: <MdRateReview />,
    role: "admin",
    path: "/admin/dashboard/reviews",
  },
  {
    id: 21,
    title: "Bannières",
    icon: <MdViewCarousel />,
    role: "admin",
    path: "/admin/dashboard/banners",
  },
  {
    id: 4,
    title: "Vendeurs",
    icon: <FaUsers />,
    role: "admin",
    path: "/admin/dashboard/sellers",
  },
  {
    id: 5,
    title: "Demande paiement",
    icon: <MdPayment />,
    role: "admin",
    path: "/admin/dashboard/payment-request",
  },
  {
    id: 6,
    title: "Désactive vendeur",
    icon: <FaUserTimes />,
    role: "admin",
    path: "/admin/dashboard/deactive-sellers",
  },
  {
    id: 7,
    title: "Demande vendeur",
    icon: <FaCodePullRequest />,
    role: "admin",
    path: "/admin/dashboard/seller-request",
  },
  {
    id: 8,
    title: "Support vendeurs",
    icon: <IoIosChatbubbles />,
    role: "admin",
    path: "/admin/dashboard/chat-seller",
  },
  {
    id: 9,
    title: "Dashboard",
    icon: <AiOutlineDashboard />,
    role: "seller",
    path: "/seller/dashboard",
  },
  {
    id: 20,
    title: "Analyse",
    icon: <MdInsights />,
    role: "seller",
    path: "/seller/dashboard/analytics",
  },
  {
    id: 10,
    title: "Ajouter Produit",
    icon: <IoAddSharp />,
    role: "seller",
    path: "/seller/dashboard/add-product",
  },
  {
    id: 11,
    title: "Produits",
    icon: <MdViewList />,
    role: "seller",
    path: "/seller/dashboard/products",
  },
  {
    id: 22,
    title: "Bannières",
    icon: <MdViewCarousel />,
    role: "seller",
    path: "/seller/dashboard/banners",
  },
  {
    id: 12,
    title: "Réduction Produit",
    icon: <TbBasketDiscount />,
    role: "seller",
    path: "/seller/dashboard/discount-product",
  },
  {
    id: 13,
    title: "Commandes",
    icon: <LiaLuggageCartSolid />,
    role: "seller",
    path: "/seller/dashboard/orders",
  },
  {
    id: 14,
    title: "Paiements",
    icon: <MdPayment />,
    role: "seller",
    path: "/seller/dashboard/payments",
  },
  {
    id: 15,
    title: "Messages clients",
    icon: <IoIosChatbubbles />,
    role: "seller",
    path: "/seller/dashboard/chat-customer",
  },
  {
    id: 16,
    title: "Assistance",
    icon: <BsChatQuoteFill />,
    role: "seller",
    path: "/seller/dashboard/chat-support",
  },
  {
    id: 17,
    title: "Profile",
    icon: <CgProfile />,
    role: "seller",
    path: "/seller/dashboard/profile",
  },
];

export default allNav;

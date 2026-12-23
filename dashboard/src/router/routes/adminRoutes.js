import React, { lazy } from "react";
const AdminDashboard = lazy(() => import("../../views/admin/AdminDashboard"));
const Orders = lazy(() => import("../../views/admin/Orders"));
const Category = lazy(() => import("../../views/admin/Category"));
const Sellers = lazy(() => import("../../views/admin/Sellers"));
const PaymentRequest = lazy(() => import("../../views/admin/PaymentRequest"));
const DeactiveSellers = lazy(() => import("../../views/admin/DeactiveSellers"));
const SellerRequest = lazy(() => import("../../views/admin/SellerRequest"));
const SellersDetails = lazy(() => import("../../views/admin/SellersDetails"));
const ChatSeller = lazy(() => import("../../views/admin/ChatSeller"));
const OrdersDetails = lazy(() => import("../../views/admin/OrdersDetails"));
const Reviews = lazy(() => import("../../views/admin/Reviews"));
const AnalyticsPage = lazy(() => import("../../views/analytics/AnalyticsPage"));
const AdminBanners = lazy(() => import("../../views/admin/Banners"));

const adminRoutes = [
  {
    path: "admin/dashboard",
    element: <AdminDashboard />,
    role: "admin",
  },
  {
    path: "admin/dashboard/analytics",
    element: <AnalyticsPage scope="platform" />,
    role: "admin",
  },
  {
    path: "admin/dashboard/banners",
    element: <AdminBanners />,
    role: "admin",
  },

  {
    path: "admin/dashboard/orders",
    element: <Orders />,
    role: "admin",
  },

  {
    path: "admin/dashboard/category",
    element: <Category />,
    role: "admin",
  },

  {
    path: "admin/dashboard/sellers",
    element: <Sellers />,
    role: "admin",
  },

  {
    path: "admin/dashboard/payment-request",
    element: <PaymentRequest />,
    role: "admin",
  },

  {
    path: "admin/dashboard/deactive-sellers",
    element: <DeactiveSellers />,
    role: "admin",
  },

  {
    path: "admin/dashboard/seller-request",
    element: <SellerRequest />,
    role: "admin",
  },
  {
    path: "admin/dashboard/seller/details/:sellerId",
    element: <SellersDetails />,
    role: "admin",
  },
  {
    path: "admin/dashboard/chat-seller",
    element: <ChatSeller />,
    role: "admin",
  },
  {
    path: "admin/dashboard/chat-seller/:sellerId",
    element: <ChatSeller />,
    role: "admin",
  },
  {
    path: "admin/dashboard/order/details/:orderId",
    element: <OrdersDetails />,
    role: "admin",
  },
  {
    path: "admin/dashboard/reviews",
    element: <Reviews />,
    role: "admin",
  },
];

export default adminRoutes;

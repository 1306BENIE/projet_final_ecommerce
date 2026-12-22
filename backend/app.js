const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoute = require("./routes/authRoutes");
const categoryRoute = require("./routes/dashboard/categoryRoutes");
const productRoute = require("./routes/dashboard/productRoutes");
const sellerRoute = require("./routes/dashboard/sellerRoutes");
const homeRoute = require("./routes/home/homeRoutes");
const customerRoute = require("./routes/customer/customerRoutes");
const orderRoute = require("./routes/dashboard/orderRoutes");
const paymentController = require("./controllers/paymentController");
const { notFound, errorHandler } = require("./middleware/errorHandler");

// Origines autorisées : dashboard (3000) et boutique (3001) par défaut.
// En production : CLIENT_URLS="https://dashboard.exemple.com,https://boutique.exemple.com"
const allowedOrigins = (process.env.CLIENT_URLS || "http://localhost:3000,http://localhost:3001")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

app.disable("x-powered-by");

// Webhook Stripe AVANT express.json : la signature se vérifie sur le corps brut.
// Pas de CORS ni de cookie ici : seul Stripe l'appelle, authentifié par la signature.
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  paymentController.webhook
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(cors({ origin: allowedOrigins, credentials: true }));

app.use("/api", authRoute);
app.use("/api", categoryRoute);
app.use("/api", productRoute);
app.use("/api", sellerRoute);
app.use("/api", homeRoute);
app.use("/api", customerRoute);
app.use("/api", orderRoute);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

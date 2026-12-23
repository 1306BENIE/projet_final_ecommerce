const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const compression = require("compression");
const authRoute = require("./routes/authRoutes");
const categoryRoute = require("./routes/dashboard/categoryRoutes");
const productRoute = require("./routes/dashboard/productRoutes");
const sellerRoute = require("./routes/dashboard/sellerRoutes");
const homeRoute = require("./routes/home/homeRoutes");
const customerRoute = require("./routes/customer/customerRoutes");
const orderRoute = require("./routes/dashboard/orderRoutes");
const paymentController = require("./controllers/paymentController");
const chatRoute = require("./routes/dashboard/chatRoutes");
const payoutRoute = require("./routes/dashboard/payoutRoutes");
const analyticsRoute = require("./routes/dashboard/analyticsRoutes");
const bannerRoute = require("./routes/dashboard/bannerRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { allowedOrigins } = require("./utiles/origins");

const app = express();

app.disable("x-powered-by");

// Réponses compressées (gzip) : les listes de produits JSON pèsent 5 à 10 fois moins.
app.use(compression());

// Webhook Stripe AVANT express.json : la signature se vérifie sur le corps brut.
// Pas de CORS ni de cookie ici : seul Stripe l'appelle, authentifié par la signature.
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  paymentController.webhook
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(cors({ origin: allowedOrigins(), credentials: true }));

app.use("/api", authRoute);
app.use("/api", categoryRoute);
app.use("/api", productRoute);
app.use("/api", sellerRoute);
app.use("/api", homeRoute);
app.use("/api", customerRoute);
app.use("/api", orderRoute);
app.use("/api", chatRoute);
app.use("/api", payoutRoute);
app.use("/api", analyticsRoute);
app.use("/api", bannerRoute);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

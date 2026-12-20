const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoute = require("./routes/authRoutes");
const categoryRoute = require("./routes/dashboard/categoryRoutes");
const productRoute = require("./routes/dashboard/productRoutes");
const sellerRoute = require("./routes/dashboard/sellerRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

// Origines autorisées : CLIENT_URLS="http://localhost:3000,http://localhost:3001"
const allowedOrigins = (process.env.CLIENT_URLS || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(cors({ origin: allowedOrigins, credentials: true }));

app.use("/api", authRoute);
app.use("/api", categoryRoute);
app.use("/api", productRoute);
app.use("/api", sellerRoute);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

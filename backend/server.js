require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const authRoute = require("./routes/authRoutes");
const categoryRoute = require("./routes/dashboard/categoryRoutes");
const connectToDatabase = require("./utiles/db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  })
);
app.use(bodyParser.json());
app.use(cookieParser());

// MongoDB connection
connectToDatabase();

app.use("/api", authRoute);
app.use("/api", categoryRoute);

app.listen(PORT, () => {
  console.log(`le serveur a bien demaré sur le port http://localhost:${PORT}`);
});

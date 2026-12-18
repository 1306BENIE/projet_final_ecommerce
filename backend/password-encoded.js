require("dotenv").config();

const PASSWORD = process.env.PASSWORD;
const encdedPassword = encodeURIComponent(PASSWORD);
console.log("[] Password encoded:", encdedPassword);

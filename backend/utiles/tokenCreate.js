const jwt = require("jsonwebtoken");

const createToken = async (data) => {
  try {
    const token = await jwt.sign(data, process.env.TOKEN_SECRET, {
      expiresIn: "7d",
    });
    return token;
  } catch (error) {
    throw new Error("Token creation failed");
  }
};

module.exports = createToken;

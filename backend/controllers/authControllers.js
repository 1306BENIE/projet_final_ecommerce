const bcrpty = require("bcrypt");
const adminModel = require("../models/adminModel");
const sellerModel = require("../models/sellerModel");
const sellerCustomerModel = require("../models/chat/sellerCustomerModel");
const responseReturn = require("../utiles/response");
const createToken = require("../utiles/tokenCreate");

class authControllers {
  admin_login = async (req, res) => {
    const { email, password } = req.body;
    try {
      const admin = await adminModel.findOne({ email }).select("+password");
      // console.log(admin);
      if (!admin) {
        return responseReturn(res, 404, {
          error: "Email incorrect !",
        });
      }
      const isMatch = await bcrpty.compare(password, admin.password);
      // console.log(isMatch);
      if (!isMatch) {
        return responseReturn(res, 404, {
          error: "Mot de passe incorrect !",
        });
      }
      const token = await createToken({
        id: admin._id,
        role: admin.role,
      });
      res.cookie("accessToken", token, {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      responseReturn(res, 200, { token, message: "Connexion réussie !" });
    } catch (error) {
      responseReturn(res, 500, { error: error.message });
    }
  };

  // End Method
  seller_login = async (req, res) => {
    const { email, password } = req.body;
    try {
      const seller = await sellerModel.findOne({ email }).select("+password");
      // console.log(seller);
      if (!seller) {
        return responseReturn(res, 404, {
          error: "Email incorrect !",
        });
      }
      const isMatch = await bcrpty.compare(password, seller.password);
      // console.log(isMatch);
      if (!isMatch) {
        return responseReturn(res, 404, {
          error: "Mot de passe incorrect !",
        });
      }
      const token = await createToken({
        id: seller._id,
        role: seller.role,
      });
      res.cookie("accessToken", token, {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      responseReturn(res, 200, { token, message: "Connexion réussie !" });
    } catch (error) {
      responseReturn(res, 500, { error: error.message });
    }
  };

  // End method

  seller_register = async (req, res) => {
    const { name, email, password } = req.body;
    try {
      const getUser = await sellerModel.findOne({ email });
      if (getUser) {
        responseReturn(res, 404, { error: "Email exist déjà" });
      } else {
        const seller = await sellerModel.create({
          name,
          email,
          password: await bcrpty.hash(password, 10),
          method: "manually",
          shopInfo: {},
        });
        await sellerCustomerModel.create({
          myId: seller.id,
        });
        const token = await createToken({
          id: seller.id,
          role: seller.role,
        });
        res.cookie("accessToken", token, {
          expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        });
        responseReturn(res, 201, {
          token,
          message: "Enregistrer avec success",
        });
      }
    } catch (error) {
      console.log("Error : ", error.message);
    }
  };

  getUser = async (req, res) => {
    const { id, role } = req;
    try {
      if (role == "admin") {
        const user = await adminModel.findById(id);
        responseReturn(res, 200, { userInfo: user });
      } else {
        const seller = await sellerModel.findById(id);
        responseReturn(res, 200, { userInfo: seller });
      }
    } catch (error) {
      responseReturn(res, 500, { error: error.message });
    }
  };
}

module.exports = new authControllers();

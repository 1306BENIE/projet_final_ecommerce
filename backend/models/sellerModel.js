const { Schema, model } = require("mongoose");

const sellerSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["seller"],
      default: "seller",
    },
    status: {
      type: String,
      enum: ["pending", "active", "deactive"],
      default: "pending",
    },
    payment: {
      type: String,
      enum: ["inactive", "active"],
      default: "inactive",
    },
    method: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: "",
    },
    shopInfo: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

const Sellers = model("sellers", sellerSchema);
module.exports = Sellers;

const { Schema, model } = require("mongoose");

const sellerCustomerSchema = new Schema(
  {
    myId: {
      type: String,
      required: true,
    },
    myFriends: {
      type: Array,
      default: [],
    },
  },
  { timestamps: true }
);

const seller_customers = model("seller_customers", sellerCustomerSchema);
module.exports = seller_customers;

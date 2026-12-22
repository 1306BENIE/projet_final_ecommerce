import authReducer from "./Reducers/authReducer";
import categoryReducer from "./Reducers/categoryReducer";
import productReducer from "./Reducers/productReducer";
import sellerReducer from "./Reducers/sellerReducer";
import orderReducer from "./Reducers/orderReducer";
import reviewReducer from "./Reducers/reviewReducer";
import chatReducer from "./Reducers/chatReducer";
import payoutReducer from "./Reducers/payoutReducer";

const rootReducers = {
  auth: authReducer,
  category: categoryReducer,
  product: productReducer,
  seller: sellerReducer,
  order: orderReducer,
  review: reviewReducer,
  chat: chatReducer,
  payout: payoutReducer,
};

export default rootReducers;

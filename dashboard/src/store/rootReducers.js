import authReducer from "./Reducers/authReducer";
import categoryReducer from "./Reducers/categoryReducer";
import productReducer from "./Reducers/productReducer";
import sellerReducer from "./Reducers/sellerReducer";
import orderReducer from "./Reducers/orderReducer";
import reviewReducer from "./Reducers/reviewReducer";
import chatReducer from "./Reducers/chatReducer";
import payoutReducer from "./Reducers/payoutReducer";
import analyticsReducer from "./Reducers/analyticsReducer";
import bannerReducer from "./Reducers/bannerReducer";

const rootReducers = {
  auth: authReducer,
  category: categoryReducer,
  product: productReducer,
  seller: sellerReducer,
  order: orderReducer,
  review: reviewReducer,
  chat: chatReducer,
  payout: payoutReducer,
  analytics: analyticsReducer,
  banner: bannerReducer,
};

export default rootReducers;

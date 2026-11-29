import { ADDITIONAL_PREPARATION_TIME_PER_PIECE } from "../config/constants";
import { IProduct } from "../models/product.model";

export type CartItems = { product: IProduct; quantity: number }[];

export const computePrepTime = (products: CartItems) => {
  const prepTimes = products.map((item) => {
    return (
      item.product.preparationTime +
      (item.quantity - 1) * ADDITIONAL_PREPARATION_TIME_PER_PIECE
    );
  });
  return prepTimes.length > 0 ? Math.max(...prepTimes) : 0;
};

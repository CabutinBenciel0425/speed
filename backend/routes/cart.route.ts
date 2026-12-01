import { Router } from "express";
import { customersOnly, protectRoute } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { itemSchema } from "../schemas/cart.schema.js";
import {
  addToCart,
  deleteItem,
  getCart,
  toggleQuantity,
  clearCart,
  changeItemNote,
  changeCartNote,
} from "../controller/cart.controller.js";

const cartRouter = Router();

cartRouter.get("/", protectRoute, customersOnly, getCart);
cartRouter.post(
  "/",
  protectRoute,
  customersOnly,
  validate(itemSchema),
  addToCart,
);
cartRouter.post("/product/note", protectRoute, customersOnly, changeItemNote);
cartRouter.post("/note", protectRoute, customersOnly, changeCartNote);
cartRouter.post(
  "/toggle-quantity",
  protectRoute,
  customersOnly,
  toggleQuantity,
);
cartRouter.delete("/", protectRoute, customersOnly, deleteItem);
cartRouter.delete("/clear-cart", protectRoute, customersOnly, clearCart);

export default cartRouter;

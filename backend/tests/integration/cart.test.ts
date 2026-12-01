import { validMerchant2 } from "./../helpers/merchant";
import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const { redisClient } = await vi.hoisted(async () => {
  const { createFakeRedis } = await import("../helpers/fakeRedis.js");
  return createFakeRedis();
});
vi.mock("../../lib/redis.js", () => ({ redisClient }));

vi.mock("../../server.js", () => ({
  io: { to: () => ({ emit: vi.fn(), fetchSockets: async () => [] }) },
}));

vi.mock("../../lib/openRoute.js", () => ({
  default: { post: vi.fn() },
}));

import { app } from "../../app";
import { createUser, loginAndGetCookies, loginAs } from "../helpers/users";
import { createCategory, validCategory1 } from "../helpers/category";
import { createMerchant, validMerchant1 } from "../helpers/merchant";
import {
  createProduct,
  product1,
  product2,
  product3,
} from "../helpers/product";
import { createAddress } from "../helpers/address";
import openRoute from "../../lib/openRoute";
import { createStorefrontWithProduct } from "../helpers/storeFront";
import { computeDeliveryFee } from "../../services/delivery.service";
import { BASE_DELIVERY_FEE } from "../../config/constants";
import { computePrepTime } from "../../utils/computePrepTime";

const mockPost = vi.mocked(openRoute.post);

beforeEach(() => {
  mockPost.mockReset();
  mockPost.mockResolvedValue({
    data: {
      routes: [{ summary: { distance: 5000, duration: 900 } }],
    },
  });
});

describe("Getting the cart", () => {
  it("getting the cart but not logged in", async () => {
    const res = await request(app).get("/api/v1/cart");
    expect(res.status).toBe(401);
  });

  it("getting the cart but empty", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);
    const res = await request(app).get("/api/v1/cart").set("Cookie", cookies);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("You have nothing on your cart");
  });

  it("getting the cart with items", async () => {
    const userOnly = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, userOnly.email);

    const userMerchant = await createUser("Merchant");
    const category = await createCategory(
      validCategory1.name,
      validCategory1.description,
      validCategory1.displayOrder,
      validCategory1.image,
    );
    const merchant = await createMerchant(
      userMerchant._id.toString(),
      validMerchant1,
    );
    const product = await createProduct(
      merchant._id.toString(),
      category._id.toString(),
      merchant.merchantName,
      product2,
    );

    await createAddress(userOnly._id.toString(), "Home", {
      isDefault: true,
    });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    const resAddToCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 1, notes: "" });

    if (resAddToCart.status !== 201) {
      console.log(JSON.stringify(resAddToCart.body, null, 2));
    }

    expect(resAddToCart.status).toBe(201);

    const resCart = await request(app)
      .get("/api/v1/cart/")
      .set("Cookie", cookies);

    expect(resCart.body.data).toMatchObject({
      merchant: { merchantName: "Brew & Bloom" },
      items: [
        {
          product: { name: "Rose Latte" },
          quantity: 1,
        },
      ],
    });
  });

  it("getting the cart but with privacy", async () => {
    const user1 = await createUser("Customer");
    const cookies1 = await loginAndGetCookies(app, user1.email);

    const user2 = await createUser("Customer");
    const cookies2 = await loginAndGetCookies(app, user2.email);

    const { product } = await createStorefrontWithProduct();

    await createAddress(user1._id.toString(), "Home", {
      isDefault: true,
    });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });
    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies1)
      .send({ product: product._id.toString(), quantity: 1, notes: "" });
    const cartUser2 = await request(app)
      .get("/api/v1/cart")
      .set("Cookie", cookies2);

    expect(cartUser2.status).toBe(200);
    expect(cartUser2.body.message).toBe("You have nothing on your cart");
  });
});

describe("Adding the first item", () => {
  it("returns the correct format and data", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.items.length).toBe(1);
    expect(cart.body.data.items[0].product._id.toString()).toBe(
      product._id.toString(),
    );
    expect(cart.body.data.items[0].quantity).toBe(2);
  });

  it("Pricing is correct", async () => {
    const quantity = 2;
    const distance = 5000;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance, duration: 500 } }],
      },
    });

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity, notes: "" });

    const subtotal = product.price * quantity;
    const deliveryFee = computeDeliveryFee(distance / 1000);
    const total = subtotal + deliveryFee;

    expect(cart.body.data.pricing.subtotal).toBe(subtotal);
    expect(cart.body.data.pricing.deliveryFee).toBe(deliveryFee);
    expect(cart.body.data.pricing.total).toBe(total);
  });

  it("Estimated times", async () => {
    const deliveryDurationTime = 1200;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValue({
      data: {
        routes: [
          { summary: { distance: 5000, duration: deliveryDurationTime } },
        ],
      },
    });

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    const estimatedPreparationTime = product.preparationTime;
    const estimatedDeliveryTime = Math.ceil(deliveryDurationTime / 60);

    expect(cart.body.data.estimatedPreparationTime).toBe(
      computePrepTime([{ product, quantity: 2 }]),
    );
    expect(cart.body.data.estimatedDeliveryTime).toBe(estimatedDeliveryTime);
  });

  it("Cart is tight to the right merchant", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValue({
      data: {
        routes: [{ summary: { distance: 5000, duration: 900 } }],
      },
    });

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(cart.body.data.merchant.toString()).toBe(
      product.merchant.toString(),
    );
  });

  it("No default address", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValue({
      data: {
        routes: [{ summary: { distance: 5000, duration: 900 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    const cart = await request(app).get("/api/v1/cart/").set("Cookie", cookies);

    expect(resCart.status).toBe(404);
    expect(cart.status).toBe(200);
    expect(cart.body.message).toBe("You have nothing on your cart");
  });

  it("Product is unavailable", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const userMerchant = await createUser("Merchant");
    const category = await createCategory(
      validCategory1.name,
      validCategory1.description,
      validCategory1.displayOrder,
      validCategory1.image,
    );
    const merchant = await createMerchant(
      userMerchant._id.toString(),
      validMerchant1,
    );
    const product = await createProduct(
      merchant._id.toString(),
      category._id.toString(),
      merchant.merchantName,
      { ...product2, isAvailable: false },
    );

    mockPost.mockResolvedValue({
      data: {
        routes: [{ summary: { distance: 5000, duration: 900 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    const cart = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(resCart.status).toBe(409);
    expect(cart.body.message).toBe("You have nothing on your cart");
  });

  it("Product that doesn't exist", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValue({
      data: {
        routes: [{ summary: { distance: 5000, duration: 900 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: "fake-product-id", quantity: 2, notes: "" });

    const cart = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(resCart.status).toBe(400);
    expect(cart.body.message).toBe("You have nothing on your cart");
  });

  it("Bad data body", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    await createStorefrontWithProduct();

    mockPost.mockResolvedValue({
      data: {
        routes: [{ summary: { distance: 5000, duration: 900 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ quantity: 2, notes: "" });

    const cart = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(resCart.status).toBe(400);
    expect(cart.body.message).toBe("You have nothing on your cart");
  });
});

describe("Adding more items", () => {
  it("same product again", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });
    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.items.length).toBe(1);
    expect(cart.body.data.items[0].quantity).toBe(4);
  });

  it("different product but same merchant", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const {
      category,
      merchant,
      product: prod1,
    } = await createStorefrontWithProduct();
    const { product: prod2 } = await createStorefrontWithProduct({
      merchant,
      categoryId: category!._id.toString(),
      productOverrides: { name: "Second product" },
    });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString(), quantity: 1, notes: "" });
    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod2._id.toString(), quantity: 2, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.items.length).toBe(2);
  });

  it("a product from different merchant", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { category, product: prod1 } = await createStorefrontWithProduct();
    const merchantUser = await createUser("Merchant");
    const merchant2 = await createMerchant(
      merchantUser._id.toString(),
      validMerchant2,
    );
    const { product: prod2 } = await createStorefrontWithProduct({
      merchant: merchant2,
      categoryId: category!._id.toString(),
      productOverrides: { name: "Second product" },
    });
    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString(), quantity: 1, notes: "" });
    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod2._id.toString(), quantity: 2, notes: "" });

    const cart = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(resCart.status).toBe(409);
    expect(resCart.body.message).toBe(
      "Your cart contains item from another restaurant",
    );
    expect(cart.body.data.items).toHaveLength(1);
    expect(cart.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
    expect(cart.body.data.items[0].quantity).toBe(1);
  });

  it("Totals update", async () => {
    const quantity = 2;
    const distance = 5000;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const {
      category,
      merchant,
      product: prod1,
    } = await createStorefrontWithProduct();
    const { product: prod2 } = await createStorefrontWithProduct({
      merchant,
      categoryId: category!._id.toString(),
      productOverrides: { name: "Second product" },
    });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString(), quantity, notes: "" });
    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod2._id.toString(), quantity, notes: "" });

    const totalProd1 = prod1.price * quantity;
    const totalProd2 = prod2.price * quantity;
    const subtotal = totalProd1 + totalProd2;
    const deliveryFee = computeDeliveryFee(distance / 1000);
    const total = subtotal + deliveryFee;

    expect(cart.body.data.pricing.subtotal).toBe(subtotal);
    expect(cart.body.data.pricing.deliveryFee).toBe(deliveryFee);
    expect(cart.body.data.pricing.total).toBe(total);
  });
});

describe("Delivery fee and timing rules", () => {
  it("short distance", async () => {
    const distance = 2000;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance, duration: 300 } }],
      },
    });

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.pricing.deliveryFee).toBe(BASE_DELIVERY_FEE);
  });
  it("just over 4km", async () => {
    const distance = 4500;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance, duration: 300 } }],
      },
    });

    const computedDeliveryFee = computeDeliveryFee(distance / 1000);

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.pricing.deliveryFee).toBe(computedDeliveryFee);
  });
  it("longer distance", async () => {
    const distance = 12500;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance, duration: 300 } }],
      },
    });

    const computedDeliveryFee = computeDeliveryFee(distance / 1000);

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.pricing.deliveryFee).toBe(computedDeliveryFee);
  });
  it("changing the default address and then changing the cart", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 4000, duration: 900 } }],
      },
    });

    const computedDeliveryFee1 = computeDeliveryFee(4000 / 1000);

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(resCart.body.data.pricing.deliveryFee).toBe(computedDeliveryFee1);

    await createAddress(user._id.toString(), "Work", { isDefault: false });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 10000, duration: 900 } }],
      },
    });

    const defaultAddressResponse = await request(app)
      .patch("/api/v1/address/Work")
      .set("Cookie", cookies);
    expect(defaultAddressResponse.status).toBe(200);

    const computedDeliveryFee2 = computeDeliveryFee(10000 / 1000);

    const cart = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(cart.body.data.pricing.deliveryFee).toBe(computedDeliveryFee2);
  });
  it("preparation time for large quantities", async () => {
    const distance = 5000;
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance, duration: 300 } }],
      },
    });

    const computedPreparationTime = computePrepTime([
      { product, quantity: 20 },
    ]);

    const cart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 20, notes: "" });

    expect(cart.status).toBe(201);
    expect(cart.body.data.estimatedPreparationTime).toBe(
      computedPreparationTime,
    );
  });
});

describe("Changing Quantity", () => {
  it("increase quantity", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const first = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 2, notes: "" });

    expect(first.status).toBe(201);
    expect(first.body.data.items[0].quantity).toBe(2);
    const baselinePrepTime = first.body.data.estimatedPreparationTime;
    const baselineSubtotal = first.body.data.pricing.subtotal;

    const second = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: product._id.toString(), quantity: 20 });

    expect(second.status).toBe(200);
    expect(second.body.data.items[0].quantity).toBe(20);
    expect(second.body.data.pricing.subtotal).toBe(product.price * 20);
    expect(second.body.data.pricing.subtotal).toBeGreaterThan(baselineSubtotal);
    expect(second.body.data.estimatedPreparationTime).toBe(
      computePrepTime([{ product, quantity: 20 }]),
    );
    expect(second.body.data.estimatedPreparationTime).toBeGreaterThan(
      baselinePrepTime,
    );
  });
  it("decrease quantity", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const first = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 10, notes: "" });

    expect(first.status).toBe(201);
    expect(first.body.data.items[0].quantity).toBe(10);
    const baselinePrepTime = first.body.data.estimatedPreparationTime;
    const baselineSubtotal = first.body.data.pricing.subtotal;

    const second = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: product._id.toString(), quantity: 5 });

    expect(second.status).toBe(200);
    expect(second.body.data.items[0].quantity).toBe(5);
    expect(second.body.data.pricing.subtotal).toBe(product.price * 5);
    expect(second.body.data.pricing.subtotal).toBeLessThan(baselineSubtotal);
    expect(second.body.data.estimatedPreparationTime).toBe(
      computePrepTime([{ product, quantity: 5 }]),
    );
    expect(second.body.data.estimatedPreparationTime).toBeLessThan(
      baselinePrepTime,
    );
  });
  it("set to zero", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const first = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 10, notes: "" });

    expect(first.status).toBe(201);
    expect(first.body.data.items[0].quantity).toBe(10);

    const second = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: product._id.toString(), quantity: 0 });

    expect(second.status).toBe(200);
    expect(second.body.data).toBeNull();
  });

  it("rejects a malformed product id with 400", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 10, notes: "" });

    const res = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: "fake-product-id", quantity: 15 });

    expect(res.status).toBe(400);
  });

  it("item not in the cart", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { merchant, category, product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 10, notes: "" });
    const prod1 = await createProduct(
      merchant,
      category!._id.toString(),
      merchant.name,
      product3,
    );

    const res = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: prod1._id.toString(), quantity: 15 });

    expect(res.status).toBe(404);
  });

  it("no cart at all", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const res = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: product._id.toString(), quantity: 10 });

    expect(res.status).toBe(404);
  });

  it("product became unavailable", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product, merchantUser, merchant } =
      await createStorefrontWithProduct();

    const agent = await loginAs(app, merchantUser.email);

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 10, notes: "" });

    expect(resCart.status).toBe(201);
    expect(resCart.body.data.items).toHaveLength(1);
    expect(resCart.body.data.items[0].product._id.toString()).toBe(
      product._id.toString(),
    );

    const prodUpdated = await agent.patch(
      `/api/v1/product/${merchant._id}/${product._id}/availability/status`,
    );
    expect(prodUpdated.status).toBe(200);
    expect(prodUpdated.body.data.isAvailable).toBe(false);

    const res = await request(app)
      .post("/api/v1/cart/toggle-quantity")
      .set("Cookie", cookies)
      .send({ productId: product._id.toString(), quantity: 20 });

    expect(res.status).toBe(409);
  });
});

describe("Deleting an item and clearing the cart", () => {
  it("delete one of two items", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const {
      category,
      merchant,
      product: prod1,
    } = await createStorefrontWithProduct();
    const { product: prod2 } = await createStorefrontWithProduct({
      merchant,
      categoryId: category!._id.toString(),
      productOverrides: { name: "Second product" },
    });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString(), quantity: 1, notes: "" });
    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod2._id.toString(), quantity: 2, notes: "" });

    const cart = await request(app)
      .delete("/api/v1/cart")
      .set("Cookie", cookies)
      .send({ productId: prod2._id.toString() });

    expect(cart.status).toBe(200);
    expect(cart.body.data.items).toHaveLength(1);
    expect(cart.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
    expect(cart.body.message).toBe("Item deleted successfully");
  });

  it("delete the last item", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product: prod1 } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString(), quantity: 1, notes: "" });

    const resCart = await request(app)
      .delete("/api/v1/cart")
      .set("Cookie", cookies)
      .send({ productId: prod1._id.toString() });

    const cart = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(resCart.status).toBe(200);
    expect(resCart.body.message).toBe("Item deleted successfully");
    expect(cart.status).toBe(200);
    expect(cart.body.message).toBe("You have nothing on your cart");
  });

  it("delete an item that isn't in the cart", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { merchant, category, product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: product._id.toString(), quantity: 10, notes: "" });

    expect(resCart.status).toBe(201);
    expect(resCart.body.data.items).toHaveLength(1);
    expect(resCart.body.data.items[0].product._id.toString()).toBe(
      product._id.toString(),
    );
    const prod1 = await createProduct(
      merchant,
      category!._id.toString(),
      merchant.name,
      product3,
    );

    const res = await request(app)
      .delete("/api/v1/cart")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString() });

    expect(res.status).toBe(404);
  });

  it("clear cart with items", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product: prod1 } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({ product: prod1._id.toString(), quantity: 1, notes: "" });

    const resCart = await request(app)
      .delete("/api/v1/cart/clear-cart")
      .set("Cookie", cookies);

    expect(resCart.status).toBe(200);
    expect(resCart.body.message).toBe("Cart deleted successfully");
  });

  it("clear cart with items", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product: prod1 } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    const resCart = await request(app)
      .delete("/api/v1/cart/clear-cart")
      .set("Cookie", cookies);

    expect(resCart.status).toBe(200);
    expect(resCart.body.message).toBe("Cart has no item to delete");
  });

  it("privacy", async () => {
    const user1 = await createUser("Customer");
    const user2 = await createUser("Customer");
    const cookies1 = await loginAndGetCookies(app, user1.email);
    const cookies2 = await loginAndGetCookies(app, user2.email);

    await createAddress(user1._id.toString(), "Home", { isDefault: true });
    await createAddress(user2._id.toString(), "Home", { isDefault: true });

    const { product: prod1 } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 500 } }],
      },
    });

    const userCart1 = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies1)
      .send({ product: prod1._id.toString(), quantity: 20, notes: "" });
    const userCart2 = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies2)
      .send({ product: prod1._id.toString(), quantity: 10, notes: "" });

    expect(userCart1.status).toBe(201);
    expect(userCart1.body.data.items).toHaveLength(1);
    expect(userCart1.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
    expect(userCart1.body.data.customer.toString()).toBe(user1._id.toString());

    expect(userCart2.status).toBe(201);
    expect(userCart2.body.data.items).toHaveLength(1);
    expect(userCart2.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
    expect(userCart2.body.data.customer.toString()).toBe(user2._id.toString());

    const resCart = await request(app)
      .delete("/api/v1/cart/clear-cart")
      .set("Cookie", cookies1);

    const cart1 = await request(app)
      .get("/api/v1/cart")
      .set("Cookie", cookies1);

    const cart2 = await request(app)
      .get("/api/v1/cart")
      .set("Cookie", cookies2);

    expect(resCart.status).toBe(200);
    expect(resCart.body.message).toBe("Cart deleted successfully");
    expect(cart1.status).toBe(200);
    expect(cart1.body.message).toBe("You have nothing on your cart");

    expect(cart2.status).toBe(200);
    expect(cart2.body.data.items).toHaveLength(1);
    expect(cart2.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
    expect(cart2.body.data.customer.toString()).toBe(user2._id.toString());
  });
});

describe("Notes", () => {
  it("note on a product line", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    await request(app).post("/api/v1/cart/").set("Cookie", cookies).send({
      product: product._id.toString(),
      quantity: 2,
    });
    const cart = await request(app)
      .post("/api/v1/cart/product/note")
      .set("Cookie", cookies)
      .send({ productId: product._id.toString(), note: "Add lettuce please" });

    expect(cart.status).toBe(200);
    expect(cart.body.data.items).toHaveLength(1);
    expect(cart.body.data.items[0].note).toBe("Add lettuce please");
  });

  it("note for the whole cart", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const { product } = await createStorefrontWithProduct();

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({
        product: product._id.toString(),
        quantity: 2,
      });

    expect(resCart.status).toBe(201);
    expect(resCart.body.data.items).toHaveLength(1);
    expect(resCart.body.data.items[0].product._id.toString()).toBe(
      product._id.toString(),
    );
    const cart = await request(app)
      .post("/api/v1/cart/note")
      .set("Cookie", cookies)
      .send({
        cartId: resCart.body.data._id.toString(),
        note: "Just ring the doorbell please",
      });
    expect(cart.status).toBe(200);
    expect(cart.body.data.customerNote).toBe("Just ring the doorbell please");
  });

  it("note on a product that isn't in the cart", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    await createAddress(user._id.toString(), "Home", { isDefault: true });

    const {
      category,
      merchant,
      product: prod1,
    } = await createStorefrontWithProduct();
    const { product: prod2 } = await createStorefrontWithProduct({
      merchant,
      categoryId: category!._id.toString(),
      productOverrides: { name: "Second product" },
    });

    mockPost.mockResolvedValueOnce({
      data: {
        routes: [{ summary: { distance: 5000, duration: 300 } }],
      },
    });

    const resCart = await request(app)
      .post("/api/v1/cart/")
      .set("Cookie", cookies)
      .send({
        product: prod1._id.toString(),
        quantity: 2,
      });

    expect(resCart.status).toBe(201);
    expect(resCart.body.data.items).toHaveLength(1);
    expect(resCart.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
    const cart = await request(app)
      .post("/api/v1/cart/product/note")
      .set("Cookie", cookies)
      .send({ productId: prod2._id.toString(), note: "Add lettuce please" });

    expect(cart.status).toBe(404);

    const updatedCart = await request(app)
      .get("/api/v1/cart")
      .set("Cookie", cookies);

    expect(updatedCart.status).toBe(200);
    expect(updatedCart.body.data.items).toHaveLength(1);
    expect(updatedCart.body.data.items[0].product._id.toString()).toBe(
      prod1._id.toString(),
    );
  });
});

describe("Who is allowed in", () => {
  const routes = [
    { name: "get cart", method: "get", path: "/api/v1/cart" },
    { name: "add item", method: "post", path: "/api/v1/cart" },
    { name: "item note", method: "post", path: "/api/v1/cart/product/note" },
    { name: "cart note", method: "post", path: "/api/v1/cart/note" },
    {
      name: "toggle quantity",
      method: "post",
      path: "/api/v1/cart/toggle-quantity",
    },
    { name: "delete item", method: "delete", path: "/api/v1/cart" },
    { name: "clear cart", method: "delete", path: "/api/v1/cart/clear-cart" },
  ] as const;

  it.each(routes)(
    "$name: rejects a request without a cookie",
    async (route) => {
      const res = await request(app)[route.method](route.path);
      expect(res.status).toBe(401);
    },
  );

  it.each(["Merchant", "Driver", "Admin"] as const)(
    "rejects a %s on every cart route (guards answer 401, not 403)",
    async (role) => {
      const user = await createUser(role);
      const cookies = await loginAndGetCookies(app, user.email);

      for (const route of routes) {
        const res = await request(app)
          [route.method](route.path)
          .set("Cookie", cookies);
        expect(res.status, `${role} on ${route.name}`).toBe(401);
      }
    },
  );

  it("control: a customer is not blocked by the guards", async () => {
    const user = await createUser("Customer");
    const cookies = await loginAndGetCookies(app, user.email);

    const res = await request(app).get("/api/v1/cart").set("Cookie", cookies);

    expect(res.status).toBe(200);
  });
});

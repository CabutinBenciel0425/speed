import { createUser } from "./users";
import { createCategory, validCategory1 } from "./category";
import { createMerchant, validMerchant1 } from "./merchant";
import { createProduct, product2 } from "./product";

export async function createStorefrontWithProduct(
  opts: {
    merchantUserId?: string;
    categoryId?: string;
    merchant?: any;
    productOverrides?: Record<string, unknown>;
  } = {},
) {
  let merchantUser: any;
  if (opts.merchantUserId) {
    merchantUser = { _id: opts.merchantUserId };
  } else if (!opts.merchant) {
    merchantUser = await createUser("Merchant");
  }
  let category;
  if (opts.categoryId) {
    category = { _id: opts.categoryId };
  } else if (!opts.categoryId) {
    category = await createCategory(
      validCategory1.name,
      validCategory1.description,
      validCategory1.displayOrder,
      validCategory1.image,
    );
  }
  let merchant = opts.merchant;
  if (!merchant) {
    merchant = await createMerchant(
      merchantUser!._id.toString(),
      validMerchant1,
    );
  }
  const product = await createProduct(
    merchant._id.toString(),
    category!._id.toString(),
    merchant.merchantName,
    { ...product2, ...opts.productOverrides },
  );

  return { merchantUser, category, merchant, product };
}

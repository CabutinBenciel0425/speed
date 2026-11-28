import Product from "../../models/product.model";

export const product1 = {
  name: "Vanilla Chai",
  slug: "vanilla-chai",
  description: "Spiced black tea blended with steamed milk and vanilla.",
  price: 165,
  image:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786900784/images/merchant/products/hqhk40jouyvq5haplcxo.png",
  preparationTime: 5,
  ingredients: ["Black Tea", "Vanilla Syrup", "Spice Blend"],
  tags: ["Spiced", "Warm", "Comforting"],
  isAvailable: false,
  isFeatured: false,
  totalSold: 0,
  merchantLogo:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786963660/Brew_Bloom_Logo_ajw4mh.png",
  merchantName: "Brew & Bloom",
  merchantLocation: {
    type: "Point",
    coordinates: [121.0555892, 14.5166458],
  },
};

export const product2 = {
  name: "Rose Latte",
  slug: "rose-latte",
  description:
    "Velvety latte infused with rose syrup and topped with dried petals.",
  price: 185,
  image:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786900858/images/merchant/products/ivybqrdngunxqsd8oro8.png",
  preparationTime: 5,
  ingredients: ["Espresso", "Rose Syrup", "Steamed Milk"],
  tags: ["Floral", "Popular", "Creamy"],
  isAvailable: true,
  isFeatured: false,
  totalSold: 23,
  merchantLogo:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786963660/Brew_Bloom_Logo_ajw4mh.png",
  merchantName: "Brew & Bloom",
  merchantLocation: {
    type: "Point",
    coordinates: [121.0555892, 14.5166458],
  },
};

export const product3 = {
  name: "Mushroom Truffle",
  slug: "mushroom-truffle",
  description:
    "Wild mushrooms and black truffle oil in a rich vegetable stock.",
  price: 280,
  image:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786902366/images/merchant/products/ovgzj73mftgfiwms0pmz.png",
  preparationTime: 12,
  ingredients: ["Wild Mushrooms", "Truffle Oil", "Vegetable Stock"],
  tags: ["Earthy", "Luxury", "Vegan"],
  isAvailable: true,
  isFeatured: true,
  totalSold: 0,
  merchantLogo:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786902088/images/merchant/logo/qacpb7xzjljddsdv3sal.png",
  merchantName: "Velvet Broth Co.",
  merchantLocation: {
    type: "Point",
    coordinates: [121.0575636, 14.5263721],
  },
};

export const product4 = {
  name: "Classic Chicken Noodle",
  slug: "classic-chicken-noodle",
  description: "Tender chicken, egg noodles, and vegetables in a savory broth.",
  price: 240,
  image:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786902451/images/merchant/products/dzn1wkjhi0kej7ohofll.png",
  preparationTime: 10,
  ingredients: ["Chicken Breast", "Egg Noodles", "Carrots"],
  tags: ["Classic", "Hearty", "Comforting"],
  isAvailable: true,
  isFeatured: true,
  totalSold: 0,

  merchantLogo:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786902088/images/merchant/logo/qacpb7xzjljddsdv3sal.png",
  merchantName: "Velvet Broth Co.",
  merchantLocation: {
    type: "Point",
    coordinates: [121.0575636, 14.5263721],
  },
};

export const createProduct = async (
  merchant: string,
  category: string,
  merchantName: string,
  payload: any = product1,
) => {
  return Product.create({
    ...payload,
    merchantName,
    category,
    merchant,
  });
};

import Category from "../../models/category.model";

export const validCategory1 = {
  name: "Drinks",
  slug: "drinks",
  description:
    "From handcrafted coffees and creamy lattes to fresh fruit shakes and cool iced teas – find your perfect sip for any mood.",
  image:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786900527/images/category/icz8oeh0yrdc1wgqfsjl.png",
  isActive: true,
  displayOrder: 7,
};

export const validCategory2 = {
  name: "Soups",
  slug: "soups",
  description:
    "Warm, hearty, and soul‑satisfying soups made from slow‑simmered broths and the freshest ingredients. Perfect for cozy nights or a light, nourishing meal.",
  image:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786900445/images/category/bf7tqhnhhn6gtd1t56fq.png",
  isActive: true,
  displayOrder: 3,
};

export const createCategory = async (
  name: string = "Rice Meal",
  description: string = "A budget friendly meal but still satisfy your cravings.",
  displayOrder: number = 1,
  image: string = "https://example.com/image",
  overrides: Record<string, unknown> = {},
) => {
  const newCategory = await Category.create({
    name,
    slug: name.toLowerCase().trim().replace(/\s+/g, "-"),
    description,
    image,
    isActive: true,
    displayOrder,
    ...overrides,
  });
  return newCategory;
};

import Merchant from "../../models/merchant.model";

export const validMerchant1 = {
  merchantName: "Brew & Bloom",
  description:
    "Artisan teas and specialty coffees infused with floral and botanical notes. Every cup is a moment of calm elegance, crafted for those who appreciate beauty in every sip.",
  phoneNumber: "09171234567",
  logo: "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786963660/Brew_Bloom_Logo_ajw4mh.png",
  banner:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786891890/images/merchant/banner/okbb5itbb2jaorkyzynf.jpg",
  address: {
    location: {
      type: "Point",
      coordinates: [121.03419899940492, 14.510520582651088],
    },
    street: "Zone 1, 02 Narra St.",
    barangay: "North Signal Village",
    city: "Taguig City",
    province: "Metro Manila",
  },
  operatingHours: {
    Monday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Tuesday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Wednesday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Thursday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Friday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Saturday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Sunday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
  },
  minimumOrder: 0,
  status: "Open",
  completedOrders: 45,
  totalRevenue: 4231,
  ratingCount: 21,
  averageRating: 5,
  isOpen: true,
};

export const validMerchant2 = {
  merchantName: "Velvet Broth Co.",
  description:
    "Decadent, soul-warming soups made from slow-simmered stocks and the finest ingredients. From creamy bisques to hearty stews, we bring comfort in every bowl.",
  phoneNumber: "09171234567",
  logo: "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786902088/images/merchant/logo/qacpb7xzjljddsdv3sal.png",
  banner:
    "https://res.cloudinary.com/dwqlvkvup/image/upload/v1786902090/images/merchant/banner/fgj1utrlez6613fntway.jpg",
  address: {
    location: {
      type: "Point",
      coordinates: [121.0575636, 14.5263721],
    },
    street: "Block 49 Lot 8 Phase 2 Pinagsama Village",
    barangay: "Pinagsama",
    city: "Taguig City",
    province: "Metro Manila",
  },
  operatingHours: {
    Monday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Tuesday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Wednesday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Thursday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Friday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Saturday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
    Sunday: {
      isOpen: true,
      openHour: 0,
      openMinute: 1,
      closeHour: 23,
      closeMinute: 59,
    },
  },
  minimumOrder: 0,
  status: "Open",
  completedOrders: 0,
  totalRevenue: 0,
  ratingCount: 0,
  averageRating: 4,
  isOpen: true,
};

export const createMerchant = async (
  userId: string,
  payload: any = validMerchant1,
) => {
  return Merchant.create({
    ...payload,
    owner: userId,
  });
};

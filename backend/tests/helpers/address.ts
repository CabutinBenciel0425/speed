import Address from "../../models/address.model";

export const validAddress = {
  label: "Home",
  recipientName: "Benciel Cabutin",
  phoneNumber: "09923383623",
  houseOrUnitNumber: "Building 4 Unit 104",
  street: "FTI MRB Habitat",
  barangay: "Western Bicutan",
  city: "City of Taguig",
  province: "Metro Manila",
  region: "NCR",
  location: {
    type: "Point" as const,
    coordinates: [121.04321103781386, 14.508571097884666],
  },
  landmark: "Near Hospital",
  instructions: "Just ring the doorbell",
};

type ValidAddressLabel = "Home" | "Work" | "Other";

export const createAddress = async (
  userId: string,
  label: ValidAddressLabel = "Home",
  overrides: Record<string, unknown> = {},
) => {
  if (overrides.isDefault) {
    await Address.updateMany({ user: userId }, { isDefault: false });
  }
  const newAddress = await Address.create({
    user: userId,
    isDefault: true,
    ...validAddress,
    label,
    ...overrides,
  });

  return newAddress;
};

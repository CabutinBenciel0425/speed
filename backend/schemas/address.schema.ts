import { z } from "zod";

export const addressSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]),
  recipientName: z.string().trim().min(1, "Recipient name is required"),
  phoneNumber: z
    .string()
    .min(1, "Phone number is required")
    .regex(/^(\+63|0)[0-9]{10}$/, "Invalid Philippine phone number format"),
  houseOrUnitNumber: z.string(),
  street: z.string(),
  barangay: z.string(),
  city: z.string(),
  province: z.string(),
  region: z.string(),
  location: z.object({
    type: z.literal("Point").default("Point"),
    coordinates: z.tuple([z.coerce.number(), z.coerce.number()]),
  }),
  landmark: z.string().optional(),
  instructions: z.string().optional(),
  isDefault: z.coerce.boolean().default(false),
});

export const addressInputSchema = addressSchema.pick({
  label: true,
  recipientName: true,
  phoneNumber: true,
  houseOrUnitNumber: true,
  street: true,
  barangay: true,
  city: true,
  province: true,
  region: true,
  location: true,
  landmark: true,
  instructions: true,
  isDefault: true,
});

export const updateSchemaInput = addressSchema.partial({
  label: true,
  recipientName: true,
  phoneNumber: true,
  houseOrUnitNumber: true,
  street: true,
  barangay: true,
  city: true,
  province: true,
  region: true,
  location: true,
  landmark: true,
});

export const toggleIsDefaultInput = addressSchema.pick({ isDefault: true });

export type AddressInput = z.infer<typeof addressInputSchema>;
export type UpdateAddressInput = z.infer<typeof updateSchemaInput>;

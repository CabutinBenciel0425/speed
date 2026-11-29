import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { AddressInput } from "../types/address"
import type { Address } from "@/types/address"
import axios from "@/lib/axios"

const addNewAddress = async (addressValues: AddressInput): Promise<Address> => {
  const { data } = await axios.post("/address", addressValues)

  return data.data
}

export const useAddNewAddress = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addNewAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] })
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      toast.success("Address added successfully")
    },
    onError: (error: unknown) => {
      const response = (
        error as {
          response?: {
            data?: { message?: string; errors?: Array<{ message?: string }> }
          }
        }
      ).response?.data
      const message =
        response?.errors?.[0]?.message ??
        response?.message ??
        "Could not add the address. Please check your details and try again."
      toast.error(message)
    },
  })
}

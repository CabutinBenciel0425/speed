import axios from "@/lib/axios"
import type { Address, AddressLabel } from "@/types/address"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosError } from "axios"
import { toast } from "sonner"

const toggleDefaultAddress = async (
  label: AddressLabel
): Promise<Address[] | []> => {
  const { data } = await axios.patch(`/address/${label}`)
  return data.data
}

export const useToggleDefaultAddress = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: toggleDefaultAddress,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["addresses"] }),
        queryClient.invalidateQueries({ queryKey: ["cart"] }),
      ])
      toast.success("Default address updated")
    },
    onError: (error: AxiosError) => {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "Failed to update default address"
      toast.error(message)
    },
  })
}

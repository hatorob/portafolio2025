import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { DeleteProfile } from '../../../core/application/useCases/Profile/DeleteProfile';

const repository = container.profiles;
const deleteProfile = new DeleteProfile(repository);

export const useDeleteProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteProfile.execute(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
    },
  });
};
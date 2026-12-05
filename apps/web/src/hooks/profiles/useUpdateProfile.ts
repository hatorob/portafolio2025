import type { UpdateInput, Profile } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { UpdateProfile } from '../../../core/application/useCases/Profile/UpdateProfile';

const repository = container.profiles;
const updateProfile = new UpdateProfile(repository);

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateInput<Profile> }) =>
      updateProfile.execute(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
    },
  });
};
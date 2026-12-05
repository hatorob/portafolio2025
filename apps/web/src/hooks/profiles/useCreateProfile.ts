import type { CreateInput, Profile } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreateProfile } from '../../../core/application/useCases/Profile/CreateProfile';
import { container } from "../../../core/infraestructure/container";

const repository = container.profiles;
const createProfile = new CreateProfile(repository);

export const useCreateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInput<Profile>) => createProfile.execute(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
    },
  });
};
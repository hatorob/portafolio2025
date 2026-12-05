import type { CreateInput, Experience } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreateExperience } from '../../../core/application/useCases/Experience/CreateExperience';
import { container } from "../../../core/infraestructure/container";

const repository = container.experiences;
const createExperience = new CreateExperience(repository);

export const useCreateExperience = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInput<Experience>) => createExperience.execute(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
};
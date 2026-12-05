import type { UpdateInput, Experience } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { UpdateExperience } from '../../../core/application/useCases/Experience/UpdateExperience';

const repository = container.experiences;
const updateExperience = new UpdateExperience(repository);

export const useUpdateExperience = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateInput<Experience> }) =>
      updateExperience.execute(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
};
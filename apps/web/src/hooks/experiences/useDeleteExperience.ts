import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { DeleteExperience } from '../../../core/application/useCases/Experience/DeleteExperience';

const repository = container.experiences;
const deleteExperience = new DeleteExperience(repository);

export const useDeleteExperience = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteExperience.execute(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
};
import type { UpdateInput, Project } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UpdateProject } from "../../../core/application/useCases/Project/UpdateProject";
import { container } from "../../../core/infraestructure/container";

const repository = container.projects;
const updateProject = new UpdateProject(repository);

export const useUpdateProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateInput<Project> }) =>
      updateProject.execute(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};
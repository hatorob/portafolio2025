import type { CreateInput, Project } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreateProject } from "../../../core/application/useCases/Project/CreateProject";
import { container } from "../../../core/infraestructure/container";

const repository = container.projects;
const createProject = new CreateProject(repository);

export const useCreateProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInput<Project>) => createProject.execute(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};
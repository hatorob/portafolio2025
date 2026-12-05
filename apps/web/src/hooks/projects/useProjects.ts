import { useQuery } from "@tanstack/react-query";
import { GetProjects } from "../../../core/application/useCases/Project/GetProjects";
import { container } from "../../../core/infraestructure/container";
import type { ProjectListOptions } from "../../../core/domain/filters";

const repository = container.projects;
const getProjects = new GetProjects(repository);

export const useProjects = (options?: ProjectListOptions) => {
  return useQuery({
    queryKey: ["projects", options],
    queryFn: () => getProjects.execute(options),
  });
};
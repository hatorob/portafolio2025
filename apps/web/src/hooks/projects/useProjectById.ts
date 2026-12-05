import { useQuery } from "@tanstack/react-query";
import { GetProjectById } from "../../../core/application/useCases/Project/GetProjectById";
import { container } from "../../../core/infraestructure/container";

const repository = container.projects;
const getProjectById = new GetProjectById(repository);

export const useProjectById = (id: string) => {
  return useQuery({
    queryKey: ["project", id],
    queryFn: () => getProjectById.execute(id),
    enabled: !!id, // 🔥 importante
  });
};
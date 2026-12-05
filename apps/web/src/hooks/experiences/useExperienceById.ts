import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetExperienceById } from '../../../core/application/useCases/Experience/GetExperienceById';

const repository = container.experiences;
const getExperienceById = new GetExperienceById(repository);

export const useExperienceById = (id: string) => {
  return useQuery({
    queryKey: ["experience", id],
    queryFn: () => getExperienceById.execute(id),
    enabled: !!id, // 🔥 importante
  });
};
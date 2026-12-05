import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetExperiences } from '../../../core/application/useCases/Experience/GetExperiences';
import type { ExperienceListOptions } from "../../../core/domain/filters";

const repository = container.experiences;
const getExperiences = new GetExperiences(repository);

export const useExperiences = (options?: ExperienceListOptions) => {
  return useQuery({
    queryKey: ["experiences", options],
    queryFn: () => getExperiences.execute(options),
  });
};
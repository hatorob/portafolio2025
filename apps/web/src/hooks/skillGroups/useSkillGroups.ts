import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetSkillGroups } from "../../../core/application/useCases/SkillGroup/GetSkillGroups";

const getSkillGroups = new GetSkillGroups(container.skillGroups);

export const useSkillGroups = () =>
  useQuery({
    queryKey: ["skillGroups"],
    queryFn: () => getSkillGroups.execute(),
  });

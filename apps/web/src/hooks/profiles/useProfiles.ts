import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetProfiles } from '../../../core/application/useCases/Profile/GetProfiles';

const repository = container.profiles;
const getProfiles = new GetProfiles(repository);

export const useProfiles = () => {
  return useQuery({
    queryKey: ["profiles"],
    queryFn: () => getProfiles.execute(),
  });
};
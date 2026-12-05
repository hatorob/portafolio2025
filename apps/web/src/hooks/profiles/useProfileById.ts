import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetProfileById } from '../../../core/application/useCases/Profile/GetProfileById';

const repository = container.profiles;
const getProfileById = new GetProfileById(repository);

export const useProfileById = (id: string) => {
  return useQuery({
    queryKey: ["profile", id],
    queryFn: () => getProfileById.execute(id),
    enabled: !!id, // 🔥 importante
  });
};
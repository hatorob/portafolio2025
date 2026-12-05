import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetBlogById } from '../../../core/application/useCases/Blog/GetBlogById';

const repository = container.blogs;
const getBlogById = new GetBlogById(repository);

export const useBlogById = (id: string) => {
  return useQuery({
    queryKey: ["blog", id],
    queryFn: () => getBlogById.execute(id),
    enabled: !!id, // 🔥 importante
  });
};
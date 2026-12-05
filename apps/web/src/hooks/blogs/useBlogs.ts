import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetBlogs } from '../../../core/application/useCases/Blog/GetBlogs';
import type { BlogListOptions } from "../../../core/domain/filters";

const repository = container.blogs;
const getBlogs = new GetBlogs(repository);

export const useBlogs = (options?: BlogListOptions) => {
  return useQuery({
    queryKey: ["blogs",options],
    queryFn: () => getBlogs.execute(options),
  });
};
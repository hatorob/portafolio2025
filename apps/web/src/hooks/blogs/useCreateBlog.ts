import type { CreateInput, Blog } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { CreateBlog } from '../../../core/application/useCases/Blog/CreateBlog';

const repository = container.blogs;
const createBlog = new CreateBlog(repository);

export const useCreateBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInput<Blog>) => createBlog.execute(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
    },
  });
};
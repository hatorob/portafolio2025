import type { UpdateInput, Blog } from "../../../core/domain/entities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { UpdateBlog } from '../../../core/application/useCases/Blog/UpdateBlog';

const repository = container.blogs;
const updateBlog = new UpdateBlog(repository);

export const useUpdateBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateInput<Blog> }) =>
      updateBlog.execute(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
    },
  });
};
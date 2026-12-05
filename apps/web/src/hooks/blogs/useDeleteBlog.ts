import { useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { DeleteBlog } from '../../../core/application/useCases/Blog/DeleteBlog';

const repository = container.blogs;
const deleteBlog = new DeleteBlog(repository);

export const useDeleteBlog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteBlog.execute(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
    },
  });
};
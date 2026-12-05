import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UpdateSiteContent } from "../../../core/application/useCases/Site/UpdateSiteContent";
import type { UpdateSiteContentInput } from "../../../core/domain/entities";
import { container } from "../../../core/infraestructure/container";

const updateSiteContent = new UpdateSiteContent(container.site);

export const useUpdateSiteContent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSiteContentInput) => updateSiteContent.execute(payload),
    onSuccess: (site) => {
      queryClient.setQueryData(["site"], site);
    },
  });
};

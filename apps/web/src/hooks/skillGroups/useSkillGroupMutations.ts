import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreateSkillGroup } from "../../../core/application/useCases/SkillGroup/CreateSkillGroup";
import { UpdateSkillGroup } from "../../../core/application/useCases/SkillGroup/UpdateSkillGroup";
import { DeleteSkillGroup } from "../../../core/application/useCases/SkillGroup/DeleteSkillGroup";
import type { CreateInput, SkillGroup, UpdateInput } from "../../../core/domain/entities";
import { container } from "../../../core/infraestructure/container";

const create = new CreateSkillGroup(container.skillGroups);
const update = new UpdateSkillGroup(container.skillGroups);
const remove = new DeleteSkillGroup(container.skillGroups);

/** Crear, editar y borrar grupos de habilidades; todos refrescan la lista (y con ella el sitio público). */
export const useSkillGroupMutations = () => {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["skillGroups"] });

  return {
    create: useMutation({ mutationFn: (data: CreateInput<SkillGroup>) => create.execute(data), onSuccess }),
    update: useMutation({ mutationFn: ({ id, data }: { id: string; data: UpdateInput<SkillGroup> }) => update.execute(id, data), onSuccess }),
    remove: useMutation({ mutationFn: (id: string) => remove.execute(id), onSuccess }),
  };
};

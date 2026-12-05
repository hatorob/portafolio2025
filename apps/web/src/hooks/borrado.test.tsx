// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { useBlogs } from "./blogs/useBlogs";
import { useDeleteBlog } from "./blogs/useDeleteBlog";
import { useExperiences } from "./experiences/useExperiences";
import { useDeleteExperience } from "./experiences/useDeleteExperience";
import { useProfiles } from "./profiles/useProfiles";
import { useDeleteProfile } from "./profiles/useDeleteProfile";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
);

// Regresión: borrar invalidaba claves en singular y la lista seguía mostrando lo borrado.
describe.each([
  ["blogs", useBlogs, useDeleteBlog],
  ["experiencias", useExperiences, useDeleteExperience],
  ["perfiles", useProfiles, useDeleteProfile],
] as const)("borrar %s", (_nombre, useList, useDelete) => {
  it("quita el elemento de la lista sin recargar", async () => {
    const { result } = renderHook(() => ({ list: useList(), del: useDelete() }), { wrapper });
    await waitFor(() => expect(result.current.list.data?.length).toBeGreaterThan(0));
    const before = result.current.list.data!.length;
    const id = result.current.list.data![0].id;

    await act(async () => { await result.current.del.mutateAsync(id); });

    await waitFor(() => expect(result.current.list.data!.length).toBe(before - 1));
  });
});

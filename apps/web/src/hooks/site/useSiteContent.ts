import { useQuery } from "@tanstack/react-query";
import { container } from "../../../core/infraestructure/container";
import { GetSiteContent } from "../../../core/application/useCases/Site/GetSiteContent";

const getSiteContent = new GetSiteContent(container.site);

/** Textos y ajustes del sitio público (registro único). Cambia poco: se mantiene fresco 5 minutos. */
export const useSiteContent = () =>
  useQuery({
    queryKey: ["site"],
    queryFn: () => getSiteContent.execute(),
    staleTime: 5 * 60 * 1000,
  });

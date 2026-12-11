import "server-only";
import { resolveIdentity } from "@/modules/auth/server/identity";
import type { Diagram } from "../domain/schema";
import { loadDiagram, loadInitialDiagram, saveDiagram } from "./repository";

export async function authorizeDiagrams() {
  const identity = await resolveIdentity();
  if (!identity) return null;
  return {
    loadInitial: () => loadInitialDiagram(identity.id),
    load: (id: string) => loadDiagram(identity.id, id),
    save: (diagram: Diagram) => saveDiagram(identity.id, diagram),
  };
}

import { universes } from "@mulverse/content/universes";
import { getUniverse } from "@mulverse/universes";
import { error } from "@sveltejs/kit";
import { UNIVERSE_EXPLORER_REGISTRY } from "#lib/universe-explorer/registry/universe-registry";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
  const universe = UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === params.id);
  if (!universe) {
    error(404, `Universe "${params.id}" not found`);
  }

  const contentEntry =
    universes.find((u) => u.id === params.id || u.slug === params.id) ?? null;
  const identity = getUniverse(universe.identityRef);

  return {
    universe,
    identity,
    source: contentEntry?.source ?? null,
    imageUrl: contentEntry?.resources.image ?? null,
  };
};

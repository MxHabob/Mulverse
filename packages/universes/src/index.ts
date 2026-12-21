export type {
  BuiltinUniverseId,
  UniverseColorToken,
  UniverseDefinition,
  UniverseId,
  UniverseMarkTreatment,
} from "./types.js";
export { getUniverse, listUniverses, registerUniverse } from "./registry.js";
export {
  applyUniverse,
  clearUniverse,
  resolveUniverseCssVars,
} from "./engine.js";

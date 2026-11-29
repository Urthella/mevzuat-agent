import { E5, RERANKERS } from "../src/pins.ts";

/** Other pages on the same github.io address share its caches, hence a name of our own. */
export const OURS = "mevzuat-agent-";
/** Named after the models: new ones never mix with old files, and are asked about again. */
export const CACHE = `${OURS}${E5.revision.slice(0, 8)}-${RERANKERS.mmarco.options.revision.slice(0, 8)}`;

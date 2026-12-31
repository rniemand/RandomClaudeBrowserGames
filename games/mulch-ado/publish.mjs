// Builds dist/mulch-ado/index.html in the repo root, a single file that runs anywhere. Usage: node games/mulch-ado/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

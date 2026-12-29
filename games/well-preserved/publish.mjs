// Builds dist/well-preserved/index.html in the repo root, a single file that runs anywhere. Usage: node games/well-preserved/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

// Builds dist/undertow/index.html in the repo root, a single file that runs anywhere. Usage: node games/undertow/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

// Builds dist/last-straw/index.html in the repo root, a single file that runs anywhere. Usage: node games/last-straw/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

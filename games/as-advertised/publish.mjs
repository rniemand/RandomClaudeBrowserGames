// Builds dist/as-advertised/index.html in the repo root, a single file that runs anywhere. Usage: node games/as-advertised/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

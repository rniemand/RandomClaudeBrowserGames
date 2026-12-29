// Builds dist/hexwright/index.html in the repo root, a single file that runs anywhere. Usage: node games/hexwright/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

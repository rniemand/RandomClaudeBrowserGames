// Builds dist/fright-switch/index.html in the repo root, a single file that runs anywhere. Usage: node games/fright-switch/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

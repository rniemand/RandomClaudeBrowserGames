// Builds dist/bee-line/index.html in the repo root, a single file that runs anywhere. Usage: node games/bee-line/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

// Builds dist/every-crumb/index.html in the repo root, a single file that runs anywhere. Usage: node games/every-crumb/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

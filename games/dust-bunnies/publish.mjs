// Builds dist/dust-bunnies/index.html in the repo root, a single file that runs anywhere. Usage: node games/dust-bunnies/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

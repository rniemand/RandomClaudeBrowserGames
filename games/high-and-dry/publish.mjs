// Builds dist/high-and-dry/index.html in the repo root, a single file that runs anywhere. Usage: node games/high-and-dry/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

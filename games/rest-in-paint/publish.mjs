// Builds dist/rest-in-paint/index.html in the repo root, a single file that runs anywhere. Usage: node games/rest-in-paint/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

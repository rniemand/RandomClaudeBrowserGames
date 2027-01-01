// Builds dist/loaf-and-order/index.html in the repo root, a single file that runs anywhere. Usage: node games/loaf-and-order/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

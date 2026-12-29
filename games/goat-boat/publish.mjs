// Builds dist/goat-boat/index.html in the repo root, a single file that runs anywhere. Usage: node games/goat-boat/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

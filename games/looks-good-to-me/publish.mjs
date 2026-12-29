// Builds dist/looks-good-to-me/index.html in the repo root, a single file that runs anywhere. Usage: node games/looks-good-to-me/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

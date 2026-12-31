// Builds dist/streets-ahead/index.html in the repo root, a single file that runs anywhere. Usage: node games/streets-ahead/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

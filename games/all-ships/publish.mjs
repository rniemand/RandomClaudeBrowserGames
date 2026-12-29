// Builds dist/all-ships/index.html in the repo root, a single file that runs anywhere. Usage: node games/all-ships/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

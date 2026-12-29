// Builds dist/running-late/index.html in the repo root, a single file that runs anywhere. Usage: node games/running-late/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

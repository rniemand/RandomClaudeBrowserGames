// Builds dist/knock-knock/index.html in the repo root, a single file that runs anywhere. Usage: node games/knock-knock/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

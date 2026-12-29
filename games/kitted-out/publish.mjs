// Builds dist/kitted-out/index.html in the repo root, a single file that runs anywhere. Usage: node games/kitted-out/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

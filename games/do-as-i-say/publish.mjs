// Builds dist/do-as-i-say/index.html in the repo root, a single file that runs anywhere. Usage: node games/do-as-i-say/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

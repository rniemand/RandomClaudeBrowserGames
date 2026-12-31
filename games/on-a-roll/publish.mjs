// Builds dist/on-a-roll/index.html in the repo root, a single file that runs anywhere. Usage: node games/on-a-roll/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

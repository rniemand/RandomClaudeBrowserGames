// Builds dist/ai-slop-incremental/index.html in the repo root, a single file that runs anywhere. Usage: node games/ai-slop-incremental/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

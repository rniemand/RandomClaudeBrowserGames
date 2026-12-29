// Builds dist/attractive-nuisance/index.html in the repo root, a single file that runs anywhere. Usage: node games/attractive-nuisance/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

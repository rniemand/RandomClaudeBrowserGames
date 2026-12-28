// Builds dist/index.html, a single file that runs anywhere. Usage: node games/angle-of-repose/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

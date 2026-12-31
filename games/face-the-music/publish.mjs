// Builds dist/face-the-music/index.html in the repo root, a single file that runs anywhere. Usage: node games/face-the-music/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

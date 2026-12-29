// Builds dist/a-million-candles/index.html in the repo root, a single file that runs anywhere. Usage: node games/a-million-candles/publish.mjs
import { publish } from '../../tools/publish.mjs';

await publish(import.meta.url);

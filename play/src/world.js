// 景色と住人（場所ごと）。ここは入口。中身は numa/world.js と hama/world.js
import { PLACE_ID, OFFSHORE } from './place.js';
const m = await import(PLACE_ID === 'hama' ? (OFFSHORE ? './offshore/world.js' : './hama/world.js') : PLACE_ID === 'oki' ? './oki/world.js' : './numa/world.js');
export const { buildWorld, buildLife } = m;

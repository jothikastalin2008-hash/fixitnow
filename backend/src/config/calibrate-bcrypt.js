import { bcryptCost } from './identity-env.js';
import { measureBcrypt } from '../utils/passwords.js';

const cost = bcryptCost();
console.log(JSON.stringify({ cost, milliseconds: await measureBcrypt(cost) }));

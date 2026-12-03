import {assemble} from './math-core.mjs';
import {xfMath} from './math-xf.mjs';
import {bigMath} from './math-big.mjs';

export function generateMath() {
  return [...assemble(xfMath,'xf'), ...assemble(bigMath,'big')];
}

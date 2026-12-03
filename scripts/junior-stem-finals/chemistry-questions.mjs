import {choiceFamilies} from './chemistry-xf.mjs';
import {solutionFamilies} from './chemistry-big.mjs';

function generateBand(kind, families) {
  return families.flatMap((create, family) =>
    Array.from({length:5}, (_, version) => ({
      id:'zk_final_chem_'+kind+'_'+String(family*5+version+1).padStart(3,'0'),
      subject:'chem',
      kind,
      version:version+1,
      ...create(version),
    })),
  );
}

export function generateChemistry() {
  return [...generateBand('xf',choiceFamilies),...generateBand('big',solutionFamilies)];
}


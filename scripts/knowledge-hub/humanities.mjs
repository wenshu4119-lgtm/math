import { chineseCards } from './humanities-chinese.mjs';
import { englishCards } from './humanities-english.mjs';
import { historyCards } from './humanities-history.mjs';
import { politicsCards } from './humanities-politics.mjs';
import { geographyCards } from './humanities-geography.mjs';

export const humanitiesCards = [
  ...chineseCards,
  ...englishCards,
  ...historyCards,
  ...politicsCards,
  ...geographyCards,
];

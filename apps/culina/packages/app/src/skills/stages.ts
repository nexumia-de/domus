// The learning path: the techniques of the app grouped in the stages a home cook understands, the
// easier first inside each stage. The grouping and the order are a judgement of the project (written
// by an AI model, unreviewed by a cook); a test keeps every shipped technique in exactly one stage.
export interface Stage {
  id: StageId;
  /** Technique ids, in the order a cook is best led through them. */
  techniques: readonly string[];
}

export type StageId = 'prep' | 'heat' | 'wet' | 'sauces' | 'dough';

export const STAGES: readonly Stage[] = [
  { id: 'prep', techniques: ['knife-cuts', 'marinate', 'brine', 'blanch'] },
  {
    id: 'heat',
    techniques: [
      'pan-fry',
      'sear',
      'saute',
      'sweat',
      'deglaze',
      'rest-meat',
      'deep-fry',
      'gratinate',
      'caramelise-sugar',
    ],
  },
  {
    id: 'wet',
    techniques: [
      'boil',
      'cook-pasta',
      'cook-rice',
      'simmer',
      'skim',
      'poach',
      'steam',
      'stock-cold-start',
      'braise',
      'risotto',
      'water-bath',
    ],
  },
  {
    id: 'sauces',
    techniques: [
      'reduce',
      'thicken-with-starch',
      'roux',
      'thicken-with-egg',
      'cold-emulsion',
      'warm-emulsion',
    ],
  },
  {
    id: 'dough',
    techniques: [
      'batter',
      'bake',
      'whip-egg-whites',
      'fold-in',
      'cream-butter',
      'rest-dough',
      'roll-dough',
      'knead',
      'proof-yeast',
      'fresh-pasta',
      'shape-dumplings',
    ],
  },
];

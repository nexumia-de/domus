// The stored records the screens read, as the JSON schemas define them (packages/engine/schemas).
// Only the fields the screens use are typed; a record valid against its schema is accepted as is.
import type {
  Component,
  Country,
  Course,
  FactsByIngredient,
  StockItem,
  FoodState,
  IngredientFacts,
  IngredientYield,
  NutrientsPer100g,
  Step,
} from '@culina/engine';
import type { StoredCorrection } from './characters/correction';
import type { NamesByLanguage, PieceNames } from './shared/names';

export interface IngredientRecord {
  id: string;
  name: string;
  parentId?: string;
  /** Names in other languages by language tag; `name` stays the canonical English name. */
  names?: NamesByLanguage;
  /** The name a cook writes for a catalogue entry (tools/catalogue/kitchen-names.json). */
  'x-kitchen'?: { en: string; de: string; piece?: PieceNames };
  roles?: string[];
  yields?: IngredientYield[];
  shelfLife?: {
    state: FoodState;
    storage: 'pantry' | 'fridge' | 'freezer';
    days: number;
    source: string;
  }[];
  densityGPerMl?: { value: number; source: string };
  unitWeightG?: { value: number; source: string };
  /** Nutrients per 100 g, read from the dataset the catalogue is generated from. */
  'x-nutrition'?: { per100g: NutrientsPer100g; source?: string };
  /** The USDA row the entry is generated from; `category` is USDA's food category. */
  'x-fdc'?: { category?: string };
  /** A generated parent; `category` is given when every food below it has the same one. */
  'x-group'?: { category?: string };
  note?: string;
}

/** The `version` object of a stored component or dish (data model, Version). */
export interface VersionInfo {
  /** The id of the first version. */
  family: string;
  /** The version edited, or the record a variation was made from. */
  parent?: string;
  date: string;
  change?: string;
  reason?: string;
}

/** A tasting note: a record of its own that refers to one version record. */
export interface TastingRecord {
  id: string;
  ref: { kind: 'component' | 'dish'; id: string };
  date: string;
  text: string;
}

/** A component record: the engine's `Component` plus the fields only the screens read. */
export interface ComponentRecord extends Component {
  name: string;
  /** The dish role it usually fills. */
  role?: string;
  templateId?: string;
  method?: string[];
  version: VersionInfo;
}

export interface SlotRecord {
  /** Names the slot so an assembly step can use it; unique in the dish. */
  key?: string;
  role: string;
  ref: { kind: 'ingredient' | 'component'; id: string };
  amount?: {
    value: number;
    unit:
      | 'g'
      | 'kg'
      | 'oz'
      | 'lb'
      | 'ml'
      | 'l'
      | 'tsp'
      | 'tbsp'
      | 'cup'
      | 'imp-floz'
      | 'imp-gill'
      | 'imp-pint'
      | 'imp-quart'
      | 'count';
  };
  optional?: boolean;
}

export interface DishRecord {
  id: string;
  name: string;
  portions?: number;
  /** Where the dish sits in a meal, where the cook states it. */
  course?: Course;
  /** The country whose kitchen it belongs to, where the cook states it. */
  cuisine?: Country;
  /** The cook's correction of the computed characters; the computed set is never stored. */
  characters?: StoredCorrection;
  /** The shipped dish this is the cook's variation of ("Save as my variation"). */
  basedOn?: string;
  slots: SlotRecord[];
  /** The assembly: what is done with the fillings; a step uses slots by their key. */
  steps?: Step[];
  version: VersionInfo;
  note?: string;
}

/**
 * A stock item as Culina shows it. It is not stored as such: the shared collection `stock` of a
 * space holds one record per thing, and src/shared-stock/value.ts is the one boundary between the
 * two. The id is the record's key, `key~n` for the n-th further batch.
 */
export type StockRecord = StockItem;

export type { FoodState, IngredientFacts };

/** Everything the view logic reads: the components, the ingredient facts and names. */
export interface Notebook {
  components: readonly ComponentRecord[];
  facts: FactsByIngredient;
  ingredientName(id: string): string;
  ingredientYields(id: string): readonly IngredientYield[] | undefined;
}

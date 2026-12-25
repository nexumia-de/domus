// What a dish lacks as things for the shopping list (src/handover/lacking.ts) from the finder's
// report of one dish (`classicReport`, `dishReport`). The frame and the ingredients are invented;
// no shipped file is read. What this does not prove: the names and the words of an amount are
// stand-ins here (the app gives the catalogue's kitchen names and its own amount words), and
// nothing is written to a list (the app's handOver tests do that).
import { describe, expect, test } from 'vitest';
import {
  chooseAlternative,
  classicReport,
  dishReport,
  lackingFoods,
  lackingItems,
} from '../src/index';
import { freeLines, lackingLines } from '../src/handover/lacking';
import type {
  Amount,
  Classic,
  ClassicComponent,
  ComponentRef,
  MakeableInput,
  MakeableStockItem,
} from '../src/index';

const t = (en: string): { en: string; de: string } => ({ en, de: `${en} (de)` });

const component = (id: string, role: string, ingredient: string, g = 100): ClassicComponent => ({
  id,
  name: t(id),
  role,
  lines: [{ ref: { kind: 'ingredient', id: ingredient }, amount: { value: g, unit: 'g' } }],
});

/** An invented frame for 4: a shell and a filling (beans; squash as the alternative), a garnish. */
const frame = (over: Partial<Classic> = {}): Classic => ({
  id: 'example-frame',
  kind: 'base',
  name: t('Example frame'),
  originalName: 'Example frame',
  country: 'es',
  vegetarian: true,
  course: 'main',
  source: { author: 'A', title: 'B', year: 2000, place: 'p. 1', url: 'https://example.org/' },
  persons: { value: 4, basis: 'stated' },
  components: [
    {
      ...component('shell', 'starch', 'i-flour', 200),
      lines: [
        { ref: { kind: 'ingredient', id: 'i-flour' }, amount: { value: 200, unit: 'g' } },
        { ref: { kind: 'ingredient', id: 'i-water' }, amount: { value: 100, unit: 'ml' } },
        { ref: { kind: 'ingredient', id: 'i-butter' }, amount: { value: 40, unit: 'g' } },
        { wanted: t('Masa harina') },
      ],
    },
    component('beans', 'main', 'i-beans', 300),
    component('squash', 'main', 'i-squash', 400),
  ],
  slots: [
    { role: 'starch', ref: { kind: 'component', id: 'shell' }, amount: { value: 340, unit: 'g' } },
    { role: 'main', ref: { kind: 'component', id: 'beans' }, amount: { value: 300, unit: 'g' } },
    {
      role: 'garnish',
      ref: { kind: 'ingredient', id: 'i-coriander' },
      amount: { value: 10, unit: 'g' },
      optional: true,
    },
  ],
  settled: [],
  check: { method: 'second-reader', note: 'invented' },
  ...over,
});

const ingredients = [
  { id: 'i-flour' },
  { id: 'i-water', roles: ['water'] },
  { id: 'i-butter' },
  { id: 'i-legumes' },
  { id: 'i-beans', parentId: 'i-legumes' },
  { id: 'i-lentils', parentId: 'i-legumes' },
  { id: 'i-squash' },
  { id: 'i-coriander' },
];

const NAMES: Record<string, string> = {
  'i-flour': 'Flour',
  'i-butter': 'Butter',
  'i-beans': 'Black beans',
  'i-squash': 'Squash',
  'i-coriander': 'Coriander',
};
const options = {
  nameOf: (ref: ComponentRef): string => NAMES[ref.id] ?? ref.id,
  amountText: (a: Amount): string => `${a.value} ${a.unit}`,
};

const lacking = (classic: Classic, stock: MakeableStockItem[], portions = 4) => {
  const report = classicReport({
    classic,
    portions,
    lang: 'en',
    ingredients,
    stock,
    today: '2026-11-24',
  });
  if (!report.ok) throw new Error(report.error.code);
  return lackingLines(report, options);
};

const item = (id: string, ingredient: string, amount?: Amount): MakeableStockItem => ({
  id,
  ref: { kind: 'ingredient', id: ingredient },
  ...(amount === undefined ? {} : { amount }),
});

describe('lackingItems, the reading without the list package', () => {
  test('gives one item per line lackingLines writes, in its order, and the same free names (what the dish page counts is what the confirmation lists)', () => {
    for (const [stock, portions] of [
      [[], 4],
      [[item('s1', 'i-flour', { value: 50, unit: 'g' })], 4],
      [[item('s1', 'i-flour'), item('s2', 'i-butter')], 8],
    ] as const) {
      const report = classicReport({
        classic: frame(),
        portions,
        lang: 'en',
        ingredients,
        stock: [...stock],
        today: '2026-11-24',
      });
      if (!report.ok) throw new Error(report.error.code);
      const read = lackingItems(report, options.nameOf);
      const written = lackingLines(report, options);
      expect(read.items.map((i) => i.ref.id)).toEqual(written.lines.map((l) => l.ingredientId));
      expect(read.free).toEqual(written.free);
    }
  });
});

describe('lackingLines', () => {
  test('with nothing in stock every required line lacks, with its need; the optional garnish does not, and water reports `have` (the kitchen’s), so it never lacks', () => {
    const { lines, free } = lacking(frame(), []);
    expect(lines.map((l) => [l.name, l.ingredientId, l.amount])).toEqual([
      ['Flour', 'i-flour', '200 g'],
      ['Butter', 'i-butter', '40 g'],
      ['Black beans', 'i-beans', '300 g'],
    ]);
    expect(free).toEqual(['Masa harina']);
  });

  test('each line is list input: a recipe origin of Culina with the dish, the default priority, the usual item as catalogue category', () => {
    const [flour] = lacking(frame(), []).lines;
    expect(flour).toEqual({
      name: 'Flour',
      ingredientId: 'i-flour',
      amount: '200 g',
      priority: 'soon',
      origins: [{ kind: 'recipe', app: 'culina', title: 'Example frame' }],
      catalogue: { ingredientId: 'i-flour', categoryId: 'baking' },
    });
  });

  test('the portions scale what is asked for', () => {
    const { lines } = lacking(frame(), [], 2);
    expect(lines.map((l) => l.amount)).toEqual(['100 g', '20 g', '150 g']);
  });

  test('a frame is judged with the chosen filling, not the shipped one (control: the shipped one asks for beans)', () => {
    const chosen = chooseAlternative(frame(), 1, 'squash');
    expect(lacking(chosen, []).lines.map((l) => l.ingredientId)).toEqual([
      'i-flour',
      'i-butter',
      'i-squash',
    ]);
    expect(lacking(frame(), []).lines.map((l) => l.ingredientId)).toContain('i-beans');
  });

  test('a short line asks for the need less what is there, in the line’s unit', () => {
    const { lines } = lacking(frame(), [item('s1', 'i-flour', { value: 150, unit: 'g' })]);
    expect(lines.find((l) => l.ingredientId === 'i-flour')?.amount).toBe('50 g');
  });

  test('a line that is there, by a sibling or through a group, does not lack', () => {
    const own = lacking(frame(), [item('s1', 'i-beans')]).lines;
    const sibling = lacking(frame(), [item('s1', 'i-lentils')]).lines;
    const group = lacking(frame(), [item('s1', 'i-legumes')]).lines;
    for (const lines of [own, sibling, group])
      expect(lines.map((l) => l.ingredientId)).toEqual(['i-flour', 'i-butter']);
  });

  test('a line whose amount cannot be compared lacks nothing; a missing line without an amount goes without one', () => {
    const noAmount = frame({
      slots: [{ role: 'main', ref: { kind: 'ingredient', id: 'i-beans' } }],
      components: [],
    });
    expect(lacking(noAmount, []).lines).toEqual([
      expect.not.objectContaining({ amount: expect.anything() }),
    ]);
    // 150 g of flour in stock and a count of butter that does not convert: flour is short, butter
    // is "there, amount unknown" and is not asked for.
    const { lines } = lacking(frame(), [
      item('s1', 'i-flour', { value: 150, unit: 'g' }),
      item('s2', 'i-butter', { value: 1, unit: 'count' }),
    ]);
    expect(lines.map((l) => l.ingredientId)).toEqual(['i-flour', 'i-beans']);
  });

  test('the spoon the source wrote reaches the amount text with the millilitres; the dish key goes into the origin', () => {
    const spoon = frame({
      components: [
        {
          ...component('shell', 'starch', 'i-flour'),
          lines: [
            { ref: { kind: 'ingredient', id: 'i-butter' }, amount: { value: 2, unit: 'tbsp' } },
          ],
        },
        component('beans', 'main', 'i-beans', 300),
      ],
    });
    const report = classicReport({
      classic: spoon,
      portions: 4,
      lang: 'en',
      ingredients,
      stock: [],
      today: '2026-11-24',
    });
    if (!report.ok) throw new Error(report.error.code);
    const seen: string[] = [];
    const { lines } = lackingLines(report, {
      ...options,
      amountText: (a, measure) => {
        seen.push(`${a.value.toFixed(2)} ${a.unit} ${measure ?? '-'}`);
        return 'x';
      },
      dish: 'shipped:example-frame',
    });
    expect(seen).toEqual(['29.57 ml tbsp', '300.00 g -']);
    expect(lines[0]?.origins).toEqual([
      { kind: 'recipe', app: 'culina', title: 'Example frame', dish: 'shipped:example-frame' },
    ]);
  });

  test('free names become list input only when asked: no id, no amount, the dish’s origin', () => {
    expect(freeLines(['Masa harina'], { title: 'Example frame', dish: 'shipped:x' })).toEqual([
      {
        name: 'Masa harina',
        priority: 'soon',
        origins: [{ kind: 'recipe', app: 'culina', title: 'Example frame', dish: 'shipped:x' }],
      },
    ]);
  });

  test('a German cook gets the names the app gives, and the free names in German', () => {
    const report = classicReport({
      classic: frame(),
      portions: 4,
      lang: 'de',
      ingredients,
      stock: [],
      today: '2026-11-24',
    });
    if (!report.ok) throw new Error(report.error.code);
    expect(lackingLines(report, { ...options, nameOf: (r) => `${r.id} (de)` }).free).toEqual([
      'Masa harina (de)',
    ]);
  });
});

describe('lackingLines on an own dish', () => {
  const input: MakeableInput = {
    ingredients,
    components: [
      {
        id: 'c-dough',
        version: { family: 'c-dough', date: '2026-11-01' },
        name: 'Dough',
        lines: [
          { ref: { kind: 'ingredient', id: 'i-flour' }, amount: { value: 100, unit: 'g' } },
          { ref: { kind: 'ingredient', id: 'i-butter' }, amount: { value: 50, unit: 'g' } },
        ],
      },
    ],
    dishes: [
      {
        id: 'd-pie',
        version: { family: 'd-pie', date: '2026-11-01' },
        name: 'Pie',
        slots: [
          { role: 'starch', ref: { kind: 'component', id: 'c-dough' } },
          {
            role: 'main',
            ref: { kind: 'ingredient', id: 'i-butter' },
            amount: { value: 30, unit: 'g' },
          },
          {
            role: 'garnish',
            ref: { kind: 'ingredient', id: 'i-butter' },
            amount: { value: 1, unit: 'tbsp' },
          },
        ],
      },
    ],
    stock: [],
    today: '2026-11-24',
  };

  test('a component that cannot be made gives its lines; one ingredient in two lines is one line with the amounts added up per unit', () => {
    const report = dishReport(input, 'd-pie');
    if (!report.ok) throw new Error(report.error.code);
    const { lines } = lackingLines(report, options);
    expect(lines.map((l) => [l.ingredientId, l.amount])).toEqual([
      ['i-flour', '100 g'],
      ['i-butter', '80 g + 1 tbsp'],
    ]);
    expect(lines[0]?.origins).toEqual([{ kind: 'recipe', app: 'culina', title: 'Pie' }]);
  });

  /** An own dish of two butter slots, or of a component with butter in two states. */
  const butter = (
    amounts: readonly Amount[],
    stock: MakeableStockItem[],
    states?: readonly ('raw' | 'cooked')[],
  ): (string | undefined)[] => {
    const lines = amounts.map((amount, i) => ({
      ref: { kind: 'ingredient' as const, id: 'i-butter' },
      amount,
      ...(states?.[i] === undefined ? {} : { state: states[i] }),
    }));
    const report = dishReport(
      {
        ingredients,
        components: [
          { id: 'c-mix', version: { family: 'c-mix', date: '2026-11-01' }, name: 'Mix', lines },
        ],
        dishes: [
          {
            id: 'd-two',
            version: { family: 'd-two', date: '2026-11-01' },
            name: 'Two',
            slots:
              states === undefined
                ? lines.map((l) => ({ role: 'main', ...l }))
                : [{ role: 'main', ref: { kind: 'component', id: 'c-mix' } }],
          },
        ],
        stock,
        today: '2026-11-24',
      },
      'd-two',
    );
    if (!report.ok) throw new Error(report.error.code);
    return lackingLines(report, options).lines.map((l) => l.amount);
  };
  const g = (value: number): Amount => ({ value, unit: 'g' });

  test('one ingredient short in two lines asks for both needs less what is there once (issue 331)', () => {
    expect(butter([g(50), g(80)], [item('s1', 'i-butter', g(20))])).toEqual(['110 g']);
    expect(
      butter([g(50), g(80)], [item('s1', 'i-butter', g(20)), item('s2', 'i-butter', g(10))]),
    ).toEqual(['100 g']);
    expect(butter([g(50), g(80), g(30)], [item('s1', 'i-butter', g(20))])).toEqual(['140 g']);
  });

  test('two lines with nothing in stock ask for both needs; a line in another unit stays beside', () => {
    expect(butter([g(50), g(80)], [])).toEqual(['130 g']);
    expect(butter([g(50), { value: 60, unit: 'ml' }], [item('s1', 'i-butter', g(20))])).toEqual([
      '30 g',
    ]);
    expect(butter([g(50), { value: 2, unit: 'kg' }], [item('s1', 'i-butter', g(20))])).toEqual([
      '30 g + 1.98 kg',
    ]);
  });

  test('two short lines of different stock (their states differ) each take off their own', () => {
    const inState = (id: string, state: 'raw' | 'cooked', value: number): MakeableStockItem => ({
      ...item(id, 'i-butter', g(value)),
      state,
    });
    const raw = inState('s1', 'raw', 20);
    const cooked = inState('s2', 'cooked', 30);
    expect(butter([g(50), g(80)], [raw, cooked], ['raw', 'cooked'])).toEqual(['80 g']);
    // Nothing cooked is there: that line is missing, only the raw one is short.
    expect(butter([g(50), g(80)], [raw], ['raw', 'cooked'])).toEqual(['110 g']);
    // An item without a state fits both lines and is taken off once, beside what is each line's own.
    const either = item('s3', 'i-butter', g(10));
    expect(butter([g(50), g(80)], [raw, either], ['raw', 'cooked'])).toEqual(['100 g']);
    expect(butter([g(50), g(80)], [raw, cooked, either], ['raw', 'cooked'])).toEqual(['70 g']);
  });

  test('a line the stock covers by itself counts once another line is short of the same stock (issue 334)', () => {
    const stock = [item('s1', 'i-butter', g(20))];
    expect(butter([g(10), g(80)], stock)).toEqual(['70 g']);
    expect(butter([g(80), g(10)], stock)).toEqual(['70 g']);
    expect(butter([g(10), g(80), g(50)], stock)).toEqual(['120 g']);
    // Two items: the 10 g line takes the first alone, the 80 g line both.
    expect(butter([g(10), g(80)], [...stock, item('s2', 'i-butter', g(5))])).toEqual(['65 g']);
  });

  test('two lines that each fit but not together do not lack; a line in another unit is not added', () => {
    expect(butter([g(50), g(80)], [item('s1', 'i-butter', g(100))])).toEqual([]);
    expect(butter([{ value: 0.01, unit: 'kg' }, g(80)], [item('s1', 'i-butter', g(20))])).toEqual([
      '60 g',
    ]);
  });

  test('a line covered by stock of another state is not added to the short one', () => {
    const raw = { ...item('s1', 'i-butter', g(20)), state: 'raw' as const };
    const cooked = { ...item('s2', 'i-butter', g(30)), state: 'cooked' as const };
    expect(butter([g(10), g(80)], [raw, cooked], ['raw', 'cooked'])).toEqual(['50 g']);
  });

  /** Butter in a dough (10 g, with flour) and 80 g beside it; the dough slot can be optional. */
  const withDough = (stock: MakeableStockItem[], optional = false) => {
    const report = dishReport(
      {
        ingredients: [...ingredients, { id: 'i-fat' }, { id: 'i-lard', parentId: 'i-fat' }].map(
          (i) => (i.id === 'i-butter' ? { ...i, parentId: 'i-fat' } : i),
        ),
        components: [
          {
            id: 'c-dough',
            version: { family: 'c-dough', date: '2026-11-01' },
            name: 'Dough',
            lines: [
              { ref: { kind: 'ingredient', id: 'i-flour' }, amount: g(100) },
              { ref: { kind: 'ingredient', id: 'i-butter' }, amount: g(10) },
            ],
          },
        ],
        dishes: [
          {
            id: 'd-pie',
            version: { family: 'd-pie', date: '2026-11-01' },
            name: 'Pie',
            slots: [
              { role: 'starch', ref: { kind: 'component', id: 'c-dough' }, optional },
              { role: 'main', ref: { kind: 'ingredient', id: 'i-butter' }, amount: g(80) },
            ],
          },
        ],
        stock,
        today: '2026-11-24',
      },
      'd-pie',
    );
    if (!report.ok) throw new Error(report.error.code);
    return {
      list: lackingLines(report, options).lines.map((l) => [l.ingredientId, l.amount]),
      rows: lackingFoods(report.lines).map((l) => [l.ref?.id, l.have?.value, l.need?.value]),
    };
  };

  test('the line that is there can be inside a component, made or not; an optional one does not count', () => {
    const flour = item('s1', 'i-flour', g(500));
    const twenty = item('s2', 'i-butter', g(20));
    expect(withDough([flour, twenty])).toEqual({
      list: [['i-butter', '70 g']],
      rows: [['i-butter', 20, 90]],
    });
    expect(withDough([flour, twenty], true).list).toEqual([['i-butter', '60 g']]);
    // Without flour the dough lacks: the list gets its lines; the row names the dough itself, so
    // the butter beside it is what the other line needs.
    expect(withDough([twenty])).toEqual({
      list: [
        ['i-flour', '100 g'],
        ['i-butter', '70 g'],
      ],
      rows: [
        ['c-dough', undefined, undefined],
        ['i-butter', 20, 80],
      ],
    });
  });

  test('a sibling that stands in for both lines counts once too', () => {
    const lard = item('s2', 'i-lard', g(20));
    expect(withDough([item('s1', 'i-flour', g(500)), lard])).toEqual({
      list: [['i-butter', '70 g']],
      rows: [['i-butter', 20, 90]],
    });
  });

  /** An own dish of slots by food, against butter with two kinds of it in the tree. */
  const kinds = (
    slots: readonly (readonly [string, Amount])[],
    stock: MakeableStockItem[],
  ): { list: unknown[]; rows: unknown[] } => {
    const report = dishReport(
      {
        ingredients: [
          { id: 'i-butter' },
          { id: 'i-salted', parentId: 'i-butter' },
          { id: 'i-clarified', parentId: 'i-butter' },
        ],
        dishes: [
          {
            id: 'd-kinds',
            version: { family: 'd-kinds', date: '2026-11-01' },
            name: 'Kinds',
            slots: slots.map(([id, amount]) => ({
              role: 'main',
              ref: { kind: 'ingredient', id },
              amount,
            })),
          },
        ],
        stock,
        today: '2026-11-24',
      },
      'd-kinds',
    );
    if (!report.ok) throw new Error(report.error.code);
    return {
      list: lackingLines(report, options).lines.map((l) => [l.ingredientId, l.amount]),
      rows: lackingFoods(report.lines).map((l) => [l.ref?.id, l.have?.value, l.need?.value]),
    };
  };
  const salted = item('s1', 'i-salted', g(20));

  test('one stock item is taken off one food only, first the food it is itself (issue 336)', () => {
    const want = {
      butter: { list: ['i-butter', '50 g'], row: ['i-butter', 0, 50] },
      salted: { list: ['i-salted', '60 g'], row: ['i-salted', 20, 80] },
    };
    expect(
      kinds(
        [
          ['i-butter', g(50)],
          ['i-salted', g(80)],
        ],
        [salted],
      ),
    ).toEqual({
      list: [want.butter.list, want.salted.list],
      rows: [want.butter.row, want.salted.row],
    });
    expect(
      kinds(
        [
          ['i-salted', g(80)],
          ['i-butter', g(50)],
        ],
        [salted],
      ),
    ).toEqual({
      list: [want.salted.list, want.butter.list],
      rows: [want.salted.row, want.butter.row],
    });
  });

  test('an item that is neither food goes to the first line; a group in stock to the group', () => {
    // Clarified butter stands in for salted butter (a sibling) and is a butter.
    const clarified = item('s1', 'i-clarified', g(20));
    expect(
      kinds(
        [
          ['i-salted', g(80)],
          ['i-butter', g(50)],
        ],
        [clarified],
      ).list,
    ).toEqual([
      ['i-salted', '60 g'],
      ['i-butter', '50 g'],
    ]);
    const group = item('s1', 'i-butter', g(20));
    expect(
      kinds(
        [
          ['i-salted', g(80)],
          ['i-butter', g(50)],
        ],
        [group],
      ).list,
    ).toEqual([
      ['i-salted', '80 g'],
      ['i-butter', '30 g'],
    ]);
  });

  test('foods that share only some items each take their own, also in another unit', () => {
    const plain = item('s2', 'i-butter', g(10));
    expect(
      kinds(
        [
          ['i-butter', g(50)],
          ['i-salted', g(80)],
        ],
        [salted, plain],
      ),
    ).toEqual({
      list: [
        ['i-butter', '40 g'],
        ['i-salted', '60 g'],
      ],
      rows: [
        ['i-butter', 10, 50],
        ['i-salted', 20, 80],
      ],
    });
    expect(
      kinds(
        [
          ['i-butter', { value: 1, unit: 'kg' }],
          ['i-salted', g(80)],
        ],
        [salted],
      ).list,
    ).toEqual([
      ['i-butter', '1 kg'],
      ['i-salted', '60 g'],
    ]);
  });

  test('a food the stock covers by itself counts with the food that is short of the same item', () => {
    expect(
      kinds(
        [
          ['i-butter', g(10)],
          ['i-salted', g(80)],
        ],
        [salted],
      ),
    ).toEqual({
      list: [['i-salted', '70 g']],
      rows: [['i-salted', 20, 90]],
    });
    expect(
      kinds(
        [
          ['i-butter', g(80)],
          ['i-salted', g(10)],
        ],
        [salted],
      ).list,
    ).toEqual([['i-butter', '70 g']]);
    // 10 g of plain butter are there beside it: the 10 g line needs none of the salted.
    const plain = item('s2', 'i-butter', g(10));
    expect(
      kinds(
        [
          ['i-butter', g(10)],
          ['i-salted', g(80)],
        ],
        [salted, plain],
      ).list,
    ).toEqual([['i-salted', '60 g']]);
    expect(
      kinds(
        [
          ['i-butter', g(25)],
          ['i-salted', g(80)],
        ],
        [salted, plain],
      ).list,
    ).toEqual([['i-salted', '75 g']]);
  });

  test('two foods with stock of their own, or that each fit but not together, stay as they are', () => {
    const clarified = item('s2', 'i-clarified', g(30));
    expect(
      kinds(
        [
          ['i-salted', g(80)],
          ['i-clarified', g(50)],
        ],
        [salted, clarified],
      ).list,
    ).toEqual([
      ['i-salted', '60 g'],
      ['i-clarified', '20 g'],
    ]);
    const plenty = item('s1', 'i-salted', g(100));
    expect(
      kinds(
        [
          ['i-butter', g(50)],
          ['i-salted', g(80)],
        ],
        [plenty],
      ).list,
    ).toEqual([]);
  });

  test('a dish that is not there is said so', () => {
    expect(dishReport(input, 'nothing')).toEqual({ ok: false, error: { code: 'unknown-dish' } });
  });
});

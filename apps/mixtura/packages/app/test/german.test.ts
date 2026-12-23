// What the screens show on a German device, read from the view models: the language is chosen when
// the modules load, so they are loaded again with a German navigator.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { appLang as defaultLang } from '../src/lang';
import { dateDe, decimal } from '../src/written';

const load = async () => {
  const [lang, format, amounts, spec, seed, fixture, delta, batch, model] = await Promise.all([
    import('../src/lang'),
    import('../src/screens/spec/format'),
    import('../src/screens/editor/amount-entry'),
    import('../src/screens/spec/view-model'),
    import('../src/de/seed'),
    import('./browse-fixture'),
    import('../src/screens/spec/swap-delta'),
    import('../src/screens/spec/swap-state'),
    import('../src/screens/browse/model'),
  ]);
  return {
    ...lang,
    ...format,
    ...amounts,
    ...spec,
    ...seed,
    ...fixture,
    ...delta,
    ...batch,
    ...model,
  };
};

test('without a choice an English device shows English', () => {
  expect(defaultLang).toBe('en');
  expect(decimal('22.5 ml')).toBe('22.5 ml');
});

test('dates and numbers as German writes them', () => {
  expect(decimal('22.5 ml, 1.25 oz', 'de')).toBe('22,5 ml, 1,25 oz');
  expect(dateDe('2026-11-17')).toBe('17.11.2026');
  expect(dateDe('not a date')).toBe('not a date');
});

describe('on a German device', () => {
  let app: Awaited<ReturnType<typeof load>>;
  beforeAll(async () => {
    vi.stubGlobal('navigator', { languages: ['de-DE', 'en'] });
    vi.resetModules();
    app = await load();
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('the app is German', () => {
    expect(app.appLang).toBe('de');
  });

  test('amounts have German units and a decimal comma', () => {
    expect(app.amountText({ amount: 22.5, unit: 'ml' }, 'metric')).toBe('22,5 ml');
    expect(app.amountText({ amount: 1, amountMax: 2, unit: 'drop' }, 'metric')).toBe('1–2 Tropfen');
    expect(app.amountText({ amount: 1, unit: 'top' }, 'metric')).toBe('Auffüllen');
    expect(app.signed(1.4, 1)).toBe('+1,4');
    expect(app.listNames(['Gin', 'Lime Juice', 'Syrup'])).toBe('Gin, Lime Juice und Syrup');
  });

  test('every unit the editor offers is read back as itself', () => {
    for (const unit of app.UNIT_CHOICES) {
      if (unit.id === 'top') continue;
      const shown = app.storedText({ amount: 2.5, unit: unit.id });
      const ounce = unit.id === 'oz_imp' ? 'imperial' : 'us';
      expect(app.readAmount(shown, 'ml', ounce), shown).toMatchObject({
        ok: true,
        amount: 2.5,
        unit: unit.id,
      });
    }
    expect(app.readAmount('ein Schuss', 'ml')).toMatchObject({
      ok: true,
      amount: 1,
      unit: 'splash',
    });
    expect(app.readAmount('1–2 Dashes', 'ml')).toMatchObject({ ok: true, amount: 1, amountMax: 2 });
  });

  test('a refused amount says why in German', () => {
    expect(app.readAmount('3 Eimer', 'ml')).toEqual({
      ok: false,
      message: 'Diese Einheit kennt die App nicht.',
    });
    expect(app.parseSwapAmount('0', 'ml')).toMatchObject({
      message: expect.stringMatching(/0,01/),
    });
  });

  test('a drink page has no English word of the app in it', () => {
    const model = app.seedModel(app.seedInGerman);
    const drink = model.drinks.find((d) => d.spec.name === 'Daiquiri');
    if (!drink) throw new Error('no Daiquiri in the seed');
    const vm = app.specVM(model, drink.spec, 'metric', {
      origin: 'seed',
      batch: true,
      servings: 4,
    });
    const { lines, name, source, ...rest } = vm;
    expect(name).toBe('Daiquiri');
    expect(source).toMatch(/^Aus /);
    expect(lines[0]?.role?.label).toBe('Basis');
    const words = JSON.stringify([
      rest.tags.map((t) => t.text),
      rest.balance.title,
      rest.balance.figures.map((f) => [f.name, f.footer, f.label]),
      rest.balance.more,
      rest.balance.details,
      rest.batch?.title,
      rest.batch?.rows,
      rest.batch?.notes,
    ]);
    expect(words).not.toMatch(
      /\b(the|and|or|of|range|usual|water|sugar|acid|serving|drinks|unknown|assumed)\b/,
    );
    expect(words).not.toMatch(/\d\.\d/);
  });
});

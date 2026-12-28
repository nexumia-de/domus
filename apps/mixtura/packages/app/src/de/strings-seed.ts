// German words for the built-in data that is not a name of a drink or an ingredient: methods,
// glasses, the names and notes of the templates' variants, the notes on their slots and the notes
// of the example drinks. By the ids of the data; written for this project from the English notes of
// packages/engine/data. The names of ingredients are in ingredients.json; names of drinks stay.

export const methodsDe: Readonly<Record<string, string>> = {
  blend: 'Mixen',
  build: 'Im Glas bauen',
  layer: 'Schichten',
  muddle: 'Zerstoßen',
  shake: 'Schütteln',
  stir: 'Rühren',
};

export const glassesDe: Readonly<Record<string, string>> = {
  absinthe: 'Absinthglas',
  champagne: 'Champagnerglas',
  cocktail: 'Cocktailglas',
  'copper-mug': 'Kupferbecher',
  coupe: 'Cocktailschale',
  fizzio: 'Fizzio',
  'glass-mug': 'Glas mit Henkel',
  highball: 'Highballglas',
  hurricane: 'Hurricaneglas',
  julep: 'Julepbecher',
  lowball: 'Tumbler',
  margarita: 'Margaritaglas',
  'nick-and-nora': 'Nick-and-Nora-Glas',
  shot: 'Shotglas',
  tiki: 'Tikibecher',
  wine: 'Weinglas',
};

const OWN_BAND = 'Bereich hier gewählt, nicht aus einer Quelle.';
const SEASONING = `eine Würze oder Garnitur, zerstoßen oder dazugegeben: Minze, eine Scheibe Obst, eine Lake, Tropfen einer Salzlösung. ${OWN_BAND}`;
const BITTERS = `ein paar Dashes Bitters. ${OWN_BAND}`;
const NO_ALCOHOL_BASE = '2 oz (60 ml) Tee, Kräutertee oder ein alkoholfreies Destillat';

/** Where the ratios come from, for the Details of a drink; the full research note is English. */
const codex = (chapter: string): string =>
  `Alex Day, Nick Fauchald, David Kaplan: Cocktail Codex (Ten Speed Press, 2018), Kapitel ${chapter}; die Mengen dort gelesen, die Bereiche hier berechnet`;
const fromParent = (name: string): string =>
  `Verhältnisse der Vorlage ${name}; die Bereiche mit einer Basis ohne Alkohol hier berechnet`;

export interface TemplateDe {
  name?: string;
  notes?: string;
  source: string;
  /** By slot id. */
  slots: Readonly<Record<string, string>>;
}

export const templatesDe: Readonly<Record<string, TemplateDe>> = {
  'old-fashioned': {
    source: codex('1, Old-Fashioned'),
    slots: {
      spirit: '2 oz (60 ml) Spirituose',
      sugar: 'etwa 1 Teelöffel (5 ml) Sirup oder ein Zuckerwürfel',
      bitters: '2 Dashes Bitters (1,8 ml)',
      modifier: `ein ausgeschwenktes Glas oder etwas Likör wie im Sazerac, oder ein Schuss Likörwein. ${OWN_BAND}`,
      accent: SEASONING,
    },
  },
  martini: {
    source: codex('2, Martini'),
    slots: {
      spirit: '2 oz (60 ml) Gin, Wodka oder eine andere Spirituose',
      fortified:
        '1 oz (30 ml) Wermut, ein anderer Likörwein oder ein Likör; bis hinunter zu 1/4 oz für einen trockenen Martini',
      'fortified-2':
        'ein zweiter Likörwein oder Likör, wie im Manhattan mit süßem und trockenem Wermut',
      bittersweet:
        'ein Bitterlikör wie im Negroni oder Boulevardier, oder ein paar Dashes aromatische Bitters wie im Manhattan',
      sugar: `ein Dash oder ein Teelöffel Sirup oder Zucker. ${OWN_BAND}`,
    },
  },
  daiquiri: {
    source: codex('3, Daiquiri'),
    slots: {
      spirit: '2 oz (60 ml) Rum oder eine andere Spirituose',
      acid: '3/4 oz (22,5 ml) Limetten- oder Zitronensaft',
      sweet:
        '3/4 oz (22,5 ml) Zuckersirup; bis hinunter zu 1/4 oz für einen trockeneren Sour (Emburys 8 : 2 : 1)',
      liqueur: `etwas Likör neben dem Sirup, wie im Mai Tai. ${OWN_BAND}`,
      mixer: `Soda, Ginger Beer oder Schaumwein, der den Sour lang macht, wie in Collins, Fizz, Mule oder French 75. ${OWN_BAND}`,
      bitters: BITTERS,
      accent: SEASONING,
    },
  },
  sidecar: {
    source: codex('4, Sidecar'),
    slots: {
      spirit: '2 oz (60 ml) Cognac oder eine andere Spirituose',
      acid: '1 oz (30 ml) Zitronen- oder Limettensaft',
      liqueur:
        '1 1/3 oz (40 ml) Orangenlikör; bis hinunter zu 1/4 oz für einen trockeneren Sour (Emburys 8 : 2 : 1)',
      sugar: `ein Teelöffel Zuckersirup oder etwas mehr. ${OWN_BAND}`,
      'liqueur-2': `ein zweiter Likör oder Likörwein, wie in Sours zu gleichen Teilen, etwa Corpse Reviver No. 2 oder Last Word. ${OWN_BAND}`,
      bitters: BITTERS,
      mixer: `Saft oder Soda, der den Sour lang macht, wie der Cranberrysaft im Cosmopolitan. ${OWN_BAND}`,
      accent: SEASONING,
    },
  },
  highball: {
    source: codex('5, Highball'),
    slots: {
      spirit: '2 oz (60 ml) Spirituose',
      mixer:
        '4 bis 6 oz (120 bis 180 ml) Soda oder ein anderer Filler; bis hinunter zu 2 oz für gleiche Teile, wie im ersten Screwdriver (1944)',
      sour: `ein Spritzer Zitrussaft, bis etwa 1/3 oz (10 ml). ${OWN_BAND}`,
      sweet: `etwas Sirup oder Zucker. ${OWN_BAND}`,
      modifier: `ein Schuss Likör oder Likörwein, der den Drink nicht bestimmt. ${OWN_BAND}`,
      bitters: BITTERS,
    },
  },
  flip: {
    source: codex('6, Flip'),
    slots: {
      spirit: '2 oz (60 ml) Spirituose oder Likörwein',
      sugar: '1/2 oz (15 ml) Sirup',
      egg: 'ein ganzes Ei, etwa 1 1/2 oz (45 ml)',
      liqueur: `etwas Likör neben dem Sirup. ${OWN_BAND}`,
      cream: `Sahne, Milch oder Kokoscreme, etwa 1 oz (30 ml); bis 3 oz in einem Eggnog mit mehr Sahne als Spirituose. ${OWN_BAND}`,
      accent: `eine Prise Salz oder geriebene Muskatnuss, wie auf Flip oder Eggnog. ${OWN_BAND}`,
    },
  },
  'na-sour': {
    source: fromParent('Daiquiri'),
    name: 'Alkoholfreier Sour',
    notes:
      'Der Daiquiri ohne Alkohol: Tee, Kräutertee oder ein alkoholfreies Destillat ersetzt die Spirituose. Für den Alkohol gibt es keinen Bereich; Zucker und Säure sind die des Daiquiri, weil die Basis Menge für Menge getauscht wird.',
    slots: {
      spirit: NO_ALCOHOL_BASE,
      acid: '3/4 oz (22,5 ml) Zitrussaft, Verjus oder eine Säurelösung',
      sweet: '3/4 oz (22,5 ml) Sirup',
    },
  },
  'na-highball': {
    source: fromParent('Highball'),
    name: 'Alkoholfreier Highball oder Spritz',
    notes:
      'Der Highball ohne Alkohol. Auf den optionalen Platz für Bitteres kommt ein alkoholfreier Aperitif, dann ist es ein Spritz; bei einem Drink mit Shrub kommt der Shrub auf den Platz der Basis. Für den Alkohol gibt es keinen Bereich. Etwas Vergorenes wie Kombucha als Filler bringt etwas Alkohol mit, ein solcher Drink wird deshalb nach seinem berechneten Alkoholgehalt eingeordnet.',
    slots: {
      spirit: NO_ALCOHOL_BASE,
      bitter: `ein alkoholfreier Aperitif, der daraus einen Spritz macht. ${OWN_BAND}`,
      mixer:
        '4 bis 6 oz (120 bis 180 ml) Soda, Tonic oder Ginger Beer; etwas Vergorenes wie Kombucha bringt Alkohol mit',
    },
  },
  'na-foamed': {
    source: fromParent('Flip'),
    name: 'Alkoholfreier Drink mit Schaum',
    notes:
      'Der Flip ohne Alkohol, mit Aquafaba statt Ei. Für den Alkohol gibt es keinen Bereich; der Zucker ist der des Flips, weil Aquafaba das Ei Menge für Menge ersetzt.',
    slots: {
      spirit: NO_ALCOHOL_BASE,
      sweet: '1/2 oz (15 ml) Sirup',
      foam: 'Aquafaba statt Ei, etwa 1 1/2 oz (45 ml)',
    },
  },
  'low-stirred': {
    source: 'Verhältnisse nach der Vorlage Martini, hier gewählt',
    name: 'Gerührter Drink mit wenig Alkohol',
    notes:
      'Ein Martini, dessen Basis ein Likörwein oder aromatisierter Wein ist. Der Drink hat also etwas Alkohol und zeigt den berechneten Gehalt. Übliche Bereiche gibt es nicht: Dafür wurde keine Quelle gelesen.',
    slots: {
      base: '2 oz (60 ml) Sherry, Wermut oder ein anderer Likörwein oder aromatisierter Wein; wähle dafür im Editor die Rolle Basis',
      modifier: `1 oz (30 ml) Wermut oder ein anderer Likörwein. ${OWN_BAND}`,
      bitter: `ein paar Dashes Bitters oder ein Bitterlikör. ${OWN_BAND}`,
    },
  },
};

/** The notes of Mixtura's own example drinks (packages/engine/data/mixtura/specs.json), by spec id. */
export const specNotesDe: Readonly<Record<string, string>> = {
  'nominal-low-stirred':
    'Rechenbeispiel zur Vorlage „Gerührter Drink mit wenig Alkohol“: 2 Teile Likörwein (als Basis) auf 1 Teil Wermut, das Verhältnis des Martini. Mit den voreingestellten Grenzen liegt der berechnete Alkoholgehalt über 10 %, der Drink zählt also nicht als alkoholarm, sondern als normal; die Einordnung wird berechnet.',
  'nominal-na-foamed':
    'Rechenbeispiel zur Vorlage „Alkoholfreier Drink mit Schaum“: die Mengen des Flips (60 Basis, 15 Sirup, 45 Schaum) mit aufgebrühtem Tee und Aquafaba.',
  'nominal-na-highball':
    'Rechenbeispiel zur Vorlage „Alkoholfreier Highball oder Spritz“: 2 Teile Basis auf 5 Teile Soda, das Verhältnis des Highballs, mit aufgebrühtem Rooibostee als Basis.',
  'nominal-na-sour':
    'Rechenbeispiel zur Vorlage „Alkoholfreier Sour“: 2 : 0,75 : 0,75 Teile, das Verhältnis des Daiquiri, mit aufgebrühtem Tee als Basis.',
};

/** "as the Daiquiri, Cocktail Codex, ch. 3": a citation, with German words around the titles. */
export const ratioSourceDe = (text: string): string =>
  text
    .replace(/^as the /, 'wie ')
    .replace(/^after the /, 'nach ')
    .replace(/\bch\. /g, 'Kap. ');

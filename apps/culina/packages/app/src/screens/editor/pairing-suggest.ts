// "Goes with" while a dish is put together: under the slots, the ingredients of the catalogue
// that stand out with what the draft already holds (docs/decisions/flavordb.md), each a button
// that adds it as a slot, grouped by the role a cook looks for (vegetable, protein, spice, sauce,
// finish; src/pairing/roles.ts). The data is loaded when the draft first has an ingredient, not before.
// The wording says what was computed and never that something is right or missing.
import type { ComponentRef } from '@culina/engine';
import { adoptEntry } from '../../catalogue/adopt';
import { currentLang } from '../../classics/lang';
import { catalogueEntries, ingredientLabel, loadNames } from '../../classics/names';
import { getIngredient } from '../../notebook';
import { AFFINITIES, affinityRows } from '../../pairing/affinity';
import { loadPairings, type LoadedPairings } from '../../pairing/load';
import { groupByRole, offerRoleOf, slotRoleOf } from '../../pairing/roles';
import { pairingView, type PairingLine, type PairingRow } from '../../pairing/view';
import { el } from '../../shell/el';
import { stageText } from '../../stage/view';
import { strings } from '../../strings';
import { storeText } from './store-text';

const t = strings.pairing;

export interface PairingSuggest {
  element: HTMLElement;
  /** Draws the section again when the ingredients of the draft have changed. */
  refresh(): void;
}

export const pairingSuggest = (options: {
  /** The ingredients the draft holds now. */
  lines: () => readonly PairingLine[];
  /** Adds the ingredient to the draft as a slot; `role` is the role of a dish it belongs to. */
  onAdd(ref: ComponentRef, role: string): void;
  load?: () => Promise<LoadedPairings | undefined>;
}): PairingSuggest => {
  const element = el('section', 'pairing-suggest');
  const body = el('div', 'pairing-body');
  element.append(el('h2', undefined, t.heading), body);
  let loaded: LoadedPairings | undefined;
  let state: 'idle' | 'loading' | 'failed' | 'ready' = 'idle';
  let drawnFor: string | undefined;
  let problem = '';

  const lookup = (id: string) => getIngredient(id) ?? catalogueEntries().get(id);

  const add = async (row: PairingRow): Promise<void> => {
    // An ingredient of the notebook is taken as it is; one of the catalogue is copied first.
    if (getIngredient(row.ingredient) !== undefined) {
      options.onAdd({ kind: 'ingredient', id: row.ingredient }, slotRoleOf(row.ingredient, lookup));
      return;
    }
    const catalogue = await loadNames();
    const entry = catalogue.get(row.ingredient);
    if (entry === undefined) return;
    const done = await adoptEntry(entry, catalogue);
    if (done.ok) options.onAdd(done.ref, slotRoleOf(row.ingredient, lookup));
    else {
      problem = storeText(done.error.code);
      drawnFor = undefined;
      refresh();
    }
  };

  const addList = (
    rows: readonly PairingRow[],
    label: string,
    className: string,
    parentOf: (id: string) => string | undefined,
  ): HTMLElement => {
    const wrap = el('div', 'pairing-groups');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', label);
    for (const { role, rows: group } of groupByRole(rows, (r) =>
      offerRoleOf(r.ingredient, lookup),
    )) {
      const section = el('div', 'pairing-group');
      section.dataset['role'] = role;
      section.append(
        el('h4', 'pairing-role', t.roleHeading[role]),
        addGroup(group, className, parentOf),
      );
      wrap.append(section);
    }
    return wrap;
  };

  const addGroup = (
    rows: readonly PairingRow[],
    className: string,
    parentOf: (id: string) => string | undefined,
  ): HTMLElement => {
    const list = el('ul', `pairing-list pairing-adds ${className}`);
    for (const row of rows) {
      const item = el('li', 'pairing-row');
      item.dataset['ingredient'] = row.ingredient;
      const button = el('button', 'btn quiet pairing-add');
      button.type = 'button';
      button.setAttribute('aria-label', t.add(row.name));
      button.append(el('span', 'pairing-name', row.name));
      if (row.with.length > 0)
        button.append(el('span', 'muted pairing-with', t.rowWith(row.with.join(', '))));
      // When it goes into the pan: the app's judgement, nothing where the table has no stage.
      const stage = stageText(row.ingredient, parentOf, strings.stages, currentLang());
      if (stage !== undefined) {
        const line = el('span', 'muted pairing-stage', stage.text);
        if (stage.note !== undefined) line.append(el('span', 'pairing-stage-note', stage.note));
        button.append(line);
      }
      button.addEventListener('click', () => void add(row));
      item.append(button);
      list.append(item);
    }
    return list;
  };

  const draw = (lines: readonly PairingLine[]): void => {
    if (lines.length === 0) {
      body.replaceChildren(el('p', 'muted pairing-empty', t.editorEmpty));
      return;
    }
    const lang = currentLang();
    const names = {
      parentOf: (id: string) => (getIngredient(id) ?? catalogueEntries().get(id))?.parentId,
      nameOf: (id: string) => ingredientLabel(id, lang),
    };
    const parts: HTMLElement[] = problem === '' ? [] : [el('p', 'hint', problem)];
    // Proven together: the project's own table, there at once.
    const proven = affinityRows(lines, AFFINITIES, names);
    const shown: PairingRow[] = [...proven];
    if (proven.length > 0) {
      parts.push(
        el('h3', 'pairing-sub', t.provenHeading),
        el('p', 'muted', `${t.provenBasis} ${t.tapToAdd}`),
        addList(proven, t.provenListLabel, 'pairing-proven', names.parentOf),
      );
    }
    // From the flavour data: computed, loaded on demand, without what stands above.
    parts.push(el('h3', 'pairing-sub', t.computedHeading));
    if (loaded === undefined) {
      parts.push(el('p', 'muted', state === 'failed' ? t.notLoaded : t.loading));
    } else {
      const view = pairingView(lines, loaded, names);
      const above = new Set(proven.map((row) => row.ingredient));
      const rows =
        view.kind === 'rows' ? view.rows.filter((row) => !above.has(row.ingredient)) : [];
      shown.push(...rows);
      if (rows.length === 0) {
        parts.push(el('p', 'muted', view.kind === 'unknown' ? t.unknown : t.none));
      } else {
        parts.push(
          el('p', 'muted', t.editorIntro),
          addList(rows, t.listLabel, 'pairing-computed', names.parentOf),
          el('p', 'muted', t.hint),
          el('p', 'muted', `${t.source} ${t.links}`),
        );
      }
    }
    // Once, under the lists: whose judgement the stage lines are.
    const staged = shown.some((row) =>
      stageText(row.ingredient, names.parentOf, strings.stages, lang),
    );
    if (staged) parts.push(el('p', 'muted pairing-stage-basis', strings.stages.basis));
    if (parts.some((p) => p.querySelector('.pairing-group') !== null))
      parts.push(el('p', 'muted pairing-role-basis', t.roleBasis));
    body.replaceChildren(...parts);
  };

  const refresh = (): void => {
    const lines = options.lines();
    if (lines.length > 0 && state === 'idle') {
      state = 'loading';
      void (options.load ?? loadPairings)().then((result) => {
        loaded = result;
        state = result === undefined ? 'failed' : 'ready';
        drawnFor = undefined;
        refresh();
      });
    }
    // The catalogue's size in the key: the groups above an offer and its role come from it.
    const key = `${state}|${currentLang()}|${catalogueEntries().size}|${lines.map((l) => `${l.ingredient}=${l.name}`).join('|')}`;
    if (key === drawnFor) return;
    drawnFor = key;
    draw(lines);
    problem = '';
  };

  return { element, refresh };
};

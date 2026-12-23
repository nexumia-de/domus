// The cards of today's ideas: the main idea (a large card with course and cuisine, the reason in
// plain words, "Cook this" and "Something else") and the smaller rows below it. The reason is the
// one line a cook chooses by and stands once; where the data comes from is not shown here.
import { characterLabel } from '../../characters/view';
import { currentLang } from '../../classics/lang';
import type { Idea } from '../../dishes/ideas';
import { applyFillings } from '../../dishes/without-shopping';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { courseLabel, cuisineLabel } from '../dish-filter';

const t = strings.cook;

/** The reason an idea is offered, in plain words. */
export const reasonOf = (idea: Idea): string => {
  if (idea.kind === 'proven') {
    const when = t.ago(idea.daysAgo);
    if (idea.why === 'favourite') return t.ideaProvenFavourite(when);
    return idea.why === 'good' ? t.ideaProvenGood(when) : t.ideaProvenOwn(when);
  }
  if (idea.kind === 'close') {
    if (idea.option !== undefined) return t.ideaCloseOption(idea.like.name, idea.option.name);
    const shared = idea.shared.map((id) => characterLabel(id, currentLang())).join(', ');
    return t.ideaCloseLike(idea.like.name, shared);
  }
  if (idea.kind === 'season') return t.ideaSeasonNames(idea.names.join(', '));
  if (idea.kind === 'quick') return t.ideaQuick;
  if (idea.kind === 'known') return t.ideaKnown;
  if (idea.kind === 'again')
    return t.ideaAgain(idea.daysAgo >= 28 ? t.ago(idea.daysAgo) : t.agoRecent(idea.daysAgo));
  return t.ideaNew;
};

/** Course and cuisine of the dish, as the list rows say them, and its time in minutes. */
const kindOf = (idea: Idea): string =>
  [
    idea.entry.course === undefined ? '' : courseLabel(idea.entry.course),
    idea.entry.cuisine === undefined ? '' : cuisineLabel(idea.entry.cuisine),
    idea.entry.time === undefined ? '' : t.timeSpan[idea.entry.time],
  ]
    .filter((s) => s !== '')
    .join(' · ');

/** A frame offered with another filling opens with it chosen, as its page would (never stored). */
const chooseOption = (link: HTMLElement, idea: Idea): void => {
  if (idea.kind !== 'close' || idea.option === undefined) return;
  const { filling } = idea.option;
  link.addEventListener('click', () => applyFillings(new Map([[idea.entry.id, filling]])));
};

/** One small idea: a row that opens the dish. */
export const smallIdea = (idea: Idea): HTMLElement => {
  const item = el('li');
  item.dataset.idea = idea.kind;
  const a = el('a', 'entry-row row-link idea-row');
  a.href = idea.entry.href;
  chooseOption(a, idea);
  a.append(
    el('span', 'entry-name', idea.entry.name),
    el('span', 'entry-meta idea-reason', reasonOf(idea)),
  );
  const meta = kindOf(idea);
  if (meta !== '') a.append(el('span', 'entry-meta idea-meta', meta));
  item.append(a);
  return item;
};

/**
 * The main idea: the dish, why, and the two actions.
 * @param onElse - "Something else"; without it (no other dish is left) the button is not there.
 */
export const mainIdea = (idea: Idea, onElse?: () => void): HTMLElement => {
  const card = el('article', 'idea-main');
  card.dataset.idea = idea.kind;
  const name = el('h3', 'idea-main-name', idea.entry.name);
  const meta = kindOf(idea);
  const actions = el('div', 'idea-main-actions');
  const cook = el('a', 'btn idea-cook', t.ideaCook);
  cook.href = idea.entry.href;
  chooseOption(cook, idea);
  cook.setAttribute('aria-label', `${t.ideaCook}: ${idea.entry.name}`);
  actions.append(cook);
  if (onElse !== undefined) {
    const other = el('button', 'btn quiet idea-else', t.ideaElse);
    other.type = 'button';
    other.setAttribute('aria-label', t.ideaElseLabel);
    other.addEventListener('click', onElse);
    actions.append(other);
  }
  card.append(name);
  if (meta !== '') card.append(el('p', 'muted idea-meta', meta));
  card.append(el('p', 'idea-reason', reasonOf(idea)), actions);
  return card;
};

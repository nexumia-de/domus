// The one step-by-step screen: #/classic/<id>/cook (a shipped dish), #/dishes/<id>/cook (an own
// dish) and #/components/<id>/cook (an own component). One step on the screen with the part it
// belongs to, what it uses with the amounts for the portions chosen on the dish screen, time and
// temperature, the note of its skill while the skill is not learned, the handling rules of its
// ingredients, "Instead" on an ingredient line, large Back and Next, progress, the whole recipe
// (ingredients and method) in a tap, and the screen kept awake. A dish runs through its components
// in the order of its slots and then through its assembly; a component that is ready in stock is
// one step; a filling swapped on the dish screen (`src/dishes/session.ts`) is the one cooked. At the
// end a shipped dish can be kept in the notebook (and records no day of cooking); an own one keeps
// today as the day it was cooked (docs/behaviour.md#the-date-a-dish-was-cooked) and leads back.
// A dish also has today's learning point (docs/behaviour.md#todays-learning-point): a line at the
// first step, a mark on the note of the step that uses it, and "Got it?" at the end. It is chosen
// when the screen opens, so marking another technique as learned on the way does not change it.
import type { Classic, FavouriteOrigin } from '@culina/engine';
import { characterLookup } from '../characters/lookup';
import { asChosen, withChoices } from '../classics/choices';
import { classicOf, handlingRulesList, techniques } from '../classics/content';
import type { StepView } from '../classics/cook-view';
import type { ComponentView, LineView } from '../classics/dish-view';
import { handlingNotes, type HandlingNote } from '../classics/handling-view';
import { currentLang } from '../classics/lang';
import { learningPoint, type LearningPoint } from '../classics/learning-point';
import { ingredientLabel, loadNames, pieceNoun } from '../classics/names';
import { portionsOf, setStarted, setStep, startedOf, stepOf } from '../classics/session';
import { catalogueTree } from '../classics/tree';
import { componentLines, ownCookView } from '../components/steps-view';
import { withSwaps } from '../dishes/alternatives';
import { swapsOf } from '../dishes/session';
import { shownOfClassic, shownOfDish } from '../dishes/shown';
import {
  getComponent,
  getDish,
  learnedSkills,
  markCooked,
  notebook,
  setLearned,
} from '../notebook';
import { formatDate } from '../shared/locale';
import { hashFor } from '../router';
import { el } from '../shell/el';
import { keepAwake } from '../shell/wake-lock';
import { strings } from '../strings';
import { stockOptions } from './dish-detail';
import { finishPanel } from './classics/finish';
import { pointAnswer, pointQuestion, pointStart } from './classics/learning-point';
import { ingredientsBlock, methodBlock } from './classics/recipe';
import { insteadFor } from './classics/substitute-block';
import { readyScreen } from './cook-ready';
import { rescueButton } from './cook-rescue';
import { stepBody } from './cook-step';
import { cookTimers } from './cook-timers';
import { endVerdict } from './dish-verdict';
import { storeText } from './editor/store-text';
import { pageHead } from '../shell/page-head';

const t = strings.classics;

/** What is cooked, for what is learned so far: the steps and the whole recipe. */
interface Cooked {
  name: string;
  steps: StepView[];
  components: readonly ComponentView[];
  slots: readonly LineView[];
}

/** What the screen cooks: where Back leads, the view, and what the end shows. */
interface Cookable {
  id: string;
  name: string;
  backHash: string;
  /** The address of this cooking screen, where a timer's banner leads. */
  cookHash: string;
  backLabel: string;
  view: (learned: ReadonlySet<string>) => Cooked;
  /** The end of cooking under the status line; `total` is the number of steps. */
  finish: (total: number, status: HTMLElement) => HTMLElement[];
  /**
   * Called once when Finish moves past the last step (not when the screen opens at the end): an
   * own dish keeps today as the day it was cooked. Gives the sentence for the status line.
   */
  onFinish?: () => Promise<string>;
  /** True for a dish: it has a learning point. */
  learning?: boolean;
}

const unknown = (backHash: string, backLabel: string, title: string, text: string): HTMLElement => {
  const section = el('section', 'screen cook-steps');
  pageHead({ title, back: { label: backLabel, href: backHash } });
  section.append(el('p', 'note-quiet', text));
  return section;
};

const context = (learned: ReadonlySet<string>) => {
  const lang = currentLang();
  return {
    lang,
    nameOf: (id: string) => ingredientLabel(id, lang),
    lookup: characterLookup,
    known: techniques(),
    learned,
    nounOf: (id: string, many: boolean) => pieceNoun(id, lang, many),
  };
};

const cookScreen = (cooked: Cookable): HTMLElement => {
  const section = el('section', 'screen cook-steps');
  const lang = currentLang();
  const instead = insteadFor(lang, (id) => ingredientLabel(id, lang));
  const setHead = pageHead({
    title: cooked.name,
    back: { label: cooked.backLabel, href: cooked.backHash },
  });

  const progress = el('progress', 'cook-progress');
  progress.setAttribute('aria-hidden', 'true');
  const body = el('div', 'cook-body');
  const buttons = el('div', 'cook-buttons');
  const prev = el('button', 'btn cook-prev', t.back);
  const next = el('button', 'btn primary cook-next', t.next);
  prev.type = 'button';
  next.type = 'button';
  buttons.append(prev, next);
  const whole = el('details', 'cook-whole');
  const recipe = el('div', 'cook-whole-body');
  whole.append(el('summary', undefined, t.recipeHeading), recipe);
  let total = 0;
  let shown = 0;
  let name = cooked.name;
  const goToStep = (step: number): void => {
    setStarted(cooked.id, true);
    go(step - 1, total);
  };
  const timers = cookTimers(
    () => ({ id: cooked.id, name, href: cooked.cookHash }),
    section,
    () => shown,
    goToStep,
  );
  const tools = el('div', 'cook-tools');
  tools.append(rescueButton());
  section.append(progress, tools, timers.bar, body, buttons, whole);

  const go = (step: number, total: number): void => {
    const from = Math.min(stepOf(cooked.id), total);
    const to = Math.max(0, Math.min(total, step));
    setStep(cooked.id, to);
    draw(true);
    if (to !== total || from >= total || cooked.onFinish === undefined) return;
    // The end's heading keeps the focus; the status line says what was kept, or why not.
    void cooked.onFinish().then((text) => {
      const status = body.querySelector('[role="status"]');
      if (status !== null && stepOf(cooked.id) >= total) status.textContent = text;
    });
  };

  let message: string | undefined;
  // The learning point is chosen at the first draw with steps and kept; `today` is it while it is not learned.
  let chosen: LearningPoint | undefined;
  let chosenAlready = false;
  let today: LearningPoint | undefined;
  // What stands in place of "Got it?" once answered; true while "Yes" is being written.
  let pointDone: string | undefined;
  let pointBusy = false;
  let rules = new Map<number, HandlingNote[]>();
  const draw = (moveFocus: boolean): void => {
    const learned = learnedSkills();
    const view = cooked.view(learned);
    const { steps } = view;
    name = view.name;
    setHead({ title: name, back: { label: cooked.backLabel, href: cooked.backHash } });
    rules = handlingNotes(steps, handlingRulesList(), catalogueTree(), learned);
    if (!chosenAlready && steps.length > 0) {
      chosenAlready = true;
      if (cooked.learning === true) chosen = learningPoint(steps, learned);
    }
    today = chosen !== undefined && !learned.has(chosen.technique.id) ? chosen : undefined;
    total = steps.length;
    const at = Math.min(stepOf(cooked.id), total);
    // "Get ready" comes before step 1, once; Back from step 1 returns to it.
    const ready = total > 0 && at === 0 && !startedOf(cooked.id);
    shown = ready || at >= total ? 0 : at + 1;
    buttons.hidden = ready;
    timers.reset();
    progress.max = Math.max(total, 1);
    progress.value = at;
    const method = methodBlock(steps);
    recipe.replaceChildren(
      ingredientsBlock(view.components, view.slots, instead),
      ...(method === undefined ? [] : [method]),
    );
    prev.disabled = false;
    next.hidden = at >= total;
    next.textContent = at === total - 1 ? t.finish : t.next;
    prev.onclick = () => {
      if (at > 0) go(at - 1, total);
      else {
        setStarted(cooked.id, false);
        draw(true);
      }
    };
    next.onclick = () => go(at + 1, total);
    const status = el('p', 'note-quiet');
    status.setAttribute('role', 'status');
    status.tabIndex = -1;
    status.textContent = message ?? '';
    const announced = message !== undefined;
    message = undefined;
    if (ready) {
      body.replaceChildren(
        readyScreen(cooked.id, view.components, view.slots, steps, () => {
          setStarted(cooked.id, true);
          draw(true);
        }),
      );
    } else if (at >= total) {
      const end = cooked.finish(total, status);
      const question = learningEnd(total);
      end.splice(end.indexOf(status) + 1, 0, ...question);
      body.replaceChildren(...end);
    } else {
      const step = steps[at] as StepView;
      body.replaceChildren(
        el('h2', 'cook-step-heading', t.stepHeading(step.number, total)),
        status,
        stepBody(step, {
          name,
          lang,
          instead,
          rules: rules.get(step.number - 1) ?? [],
          todayTechnique: today?.technique.id,
          learn,
          timer: timers.control,
        }),
        ...(at === 0 && today !== undefined ? [pointStart(today, lang)] : []),
      );
    }
    timers.refresh();
    const target = announced ? status : body.querySelector<HTMLElement>('h2');
    if (target !== null) target.tabIndex = -1;
    if (moveFocus) target?.focus();
  };

  const learn = (technique: string, label: string): void => {
    void setLearned(technique, true).then((done) => {
      message = done.ok ? t.learnedDone(label) : storeText(done.error.code);
      draw(true);
    });
  };

  /** "Got it?" for the learning point after the last step, or what it was answered with. */
  const learningEnd = (total: number): HTMLElement[] => {
    if (total === 0 || chosen === undefined) return [];
    if (pointDone !== undefined) return [pointAnswer(pointDone)];
    if (today === undefined) return [];
    const { technique } = today;
    // Answered in place, on the question shown now (a redraw may have replaced this one): a redraw
    // would empty the status line and a verdict line being typed.
    const answered = (text: string): void => {
      pointDone = text;
      const line = pointAnswer(text);
      body.querySelector('.learning-failed')?.remove();
      body.querySelector('.learning-end')?.replaceWith(line);
      line.focus();
    };
    // While "Yes" is written, neither button answers again.
    const busy = (on: boolean): void => {
      pointBusy = on;
      for (const button of body.querySelectorAll<HTMLButtonElement>('.learning-end button')) {
        button.disabled = on;
      }
    };
    const question = pointQuestion(today, lang, (yes) => {
      if (!yes) {
        answered(t.pointKept);
        return;
      }
      busy(true);
      void setLearned(technique.id, true).then((done) => {
        busy(false);
        if (done.ok) {
          answered(t.learnedDone(technique.name[lang]));
          return;
        }
        const line = pointAnswer(storeText(done.error.code));
        line.classList.add('learning-failed');
        body.querySelector('.learning-failed')?.remove();
        body.querySelector('.learning-end')?.after(line);
        line.focus();
      });
    });
    for (const button of question.querySelectorAll('button')) button.disabled = pointBusy;
    return [question];
  };

  draw(false);
  keepAwake(section);
  // The catalogue gives the names and the tree for the handling rules; draw again when it is there.
  void loadNames().then(() => {
    draw(false);
  });
  return section;
};

/** The end of an own recipe: a heading and the way back. */
const ownFinish =
  (
    noSteps: string,
    done: string,
    backHash: string,
    backLabel: string,
    verdictOf?: readonly [FavouriteOrigin, string],
  ) =>
  (total: number, status: HTMLElement): HTMLElement[] => {
    const link = el('a', 'btn primary', backLabel);
    link.href = backHash;
    const verdict =
      verdictOf === undefined || total === 0 ? [] : [endVerdict(verdictOf[0], verdictOf[1])];
    return [el('h2', 'cook-step-heading', total === 0 ? noSteps : done), status, ...verdict, link];
  };

export const cookClassicScreen = (id: string | undefined): HTMLElement => {
  const classic: Classic | undefined = id === undefined ? undefined : classicOf(id);
  if (classic === undefined) {
    return unknown(hashFor('browse'), strings.browse.backToList, t.classicsTitle, t.unknownDish);
  }
  const portions = portionsOf(classic.id);
  return cookScreen({
    id: classic.id,
    name: classic.id,
    backHash: hashFor('classic', classic.id),
    cookHash: hashFor('classic', classic.id, 'cook'),
    backLabel: t.backToRecipe,
    learning: true,
    view: (learned) => {
      const shown = shownOfClassic(asChosen(classic), portions, context(learned));
      return shown.ok ? shown.dish : { name: classic.id, steps: [], components: [], slots: [] };
    },
    finish: (total, status) => [
      ...(total === 0 ? [el('p', 'note-quiet', t.noSteps)] : []),
      status,
      ...(total === 0 ? [] : [endVerdict('shipped', classic.id)]),
      finishPanel(withChoices(classic), portions, currentLang()),
    ],
    // The day the dish was cooked: kept for the shipped dish by its id.
    onFinish: async () => {
      const done = await markCooked('shipped', classic.id);
      return done.ok
        ? strings.dishes.cookedKept(formatDate(done.date))
        : storeText(done.error.code);
    },
  });
};

export const cookComponentScreen = (id: string | undefined): HTMLElement => {
  const component = id === undefined ? undefined : getComponent(id);
  const own = strings.components;
  if (component === undefined) {
    return unknown(hashFor('components'), own.back, strings.screens.components.title, own.unknown);
  }
  const backHash = hashFor('components', component.id);
  return cookScreen({
    id: component.id,
    name: component.name,
    backHash,
    cookHash: hashFor('components', component.id, 'cook'),
    backLabel: own.backToComponent,
    view: (learned) => ({
      name: component.name,
      steps: ownCookView(notebook(), component, currentLang(), techniques(), learned),
      components: [
        { id: component.id, name: component.name, lines: componentLines(notebook(), component) },
      ],
      slots: [],
    }),
    finish: ownFinish(own.noSteps, own.cookDone, backHash, own.backToComponent),
  });
};

export const cookDishScreen = (id: string | undefined): HTMLElement => {
  const dish = id === undefined ? undefined : getDish(id);
  const own = strings.dishes;
  if (dish === undefined) {
    return unknown(hashFor('dishes'), own.back, strings.screens.dishes.title, own.unknown);
  }
  const backHash = hashFor('dishes', dish.id);
  // The portions chosen on the dish screen; before any choice the dish's own.
  const portions = portionsOf(dish.id, dish.portions ?? 1);
  return cookScreen({
    id: dish.id,
    name: dish.name,
    backHash,
    cookHash: hashFor('dishes', dish.id, 'cook'),
    backLabel: own.backToDish,
    learning: true,
    // What was swapped on the dish screen is cooked: the stored dish with those fillings.
    view: (learned) =>
      shownOfDish(
        notebook(),
        withSwaps(notebook(), dish, swapsOf(dish.id)).dish,
        portions,
        context(learned),
        stockOptions,
      ),
    finish: ownFinish(own.noSteps, own.cookDone, backHash, own.backToDish, ['own', dish.id]),
    // The day the dish was cooked: kept for its family, whichever version was cooked.
    onFinish: async () => {
      const done = await markCooked('own', dish.id);
      return done.ok ? own.cookedKept(formatDate(done.date)) : storeText(done.error.code);
    },
  });
};

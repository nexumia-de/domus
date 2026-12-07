import { feedbackDe, feedbackEn } from '@nexumia-de/hospes';
import { displayDe, displayEn, displaySettings, openReportDialog } from '@nexumia-de/hospes/frame';
import { currentLang, readLangChoice, writeLangChoice } from '../classics/lang';
import { engineLine } from '../engine-info';
import { applyTheme, browserStore, readTheme, writeTheme } from '../prefs';
import { addExamples, storeProblem } from '../notebook';
import { el } from '../shell/el';
import { persistenceState, type PersistenceState } from '../store/persistence';
import { strings } from '../strings';
import { storeText } from './editor/store-text';
import { classicsSettings } from './settings-classics';
import { dataSection } from './settings-data';
import { pageHead } from '../shell/page-head';

const STORAGE: Record<PersistenceState, string> = {
  persistent: strings.settings.storagePersistent,
  'best-effort': strings.settings.storageBestEffort,
  unsupported: strings.settings.storageUnsupported,
};

/**
 * The language and the theme as the frame's segmented buttons with the shared words; a choice is
 * applied at once and kept locally. A new language reloads the app (its texts are chosen at start).
 */
export const settingsScreen = (): HTMLElement => {
  const store = browserStore();
  const section = el('section', 'screen');
  const display = displaySettings({
    texts: currentLang() === 'de' ? displayDe : displayEn,
    lang: {
      current: readLangChoice(store),
      pick: (choice) => {
        const kept = writeLangChoice(store, choice);
        if (kept) window.location.reload();
        return kept;
      },
    },
    theme: {
      current: readTheme(store),
      pick: (theme) => {
        applyTheme(document.documentElement, theme);
        return writeTheme(store, theme);
      },
    },
  });

  const storage = el('p', 'muted');
  void persistenceState().then((state) => (storage.textContent = STORAGE[state]));

  const examples = el('section', 'examples');
  const problem = storeProblem();
  if (problem !== undefined) examples.append(el('p', 'note-quiet', storeText(problem)));
  else {
    const status = el('p', 'note-quiet');
    status.setAttribute('role', 'status');
    const add = el('button', 'btn quiet', strings.empty.addExamples);
    add.type = 'button';
    add.addEventListener('click', () => {
      void addExamples().then((done) => {
        // Adding redraws this screen, so the live status line is the one to write to.
        const live = document.querySelector('.examples [role="status"]') ?? status;
        live.textContent = done.ok ? strings.settings.examplesAdded : storeText(done.error.code);
      });
    });
    examples.append(el('h2', undefined, strings.settings.examplesHeading), add, status);
  }

  // Report a problem or an idea as a GitHub issue (docs/feedback.md in the root).
  const feedback = currentLang() === 'de' ? feedbackDe : feedbackEn;
  const report = el('button', 'btn quiet', feedback.open);
  report.type = 'button';
  report.addEventListener('click', () =>
    openReportDialog({
      texts: feedback,
      appName: strings.appName,
      app: "Cook's Workbench",
      version: 'web',
    }),
  );

  pageHead({ title: strings.settings.title });
  section.append(
    display,
    classicsSettings(),
    dataSection(problem === undefined),
    examples,
    el('p', 'muted', strings.settings.privacy),
    storage,
    el('p', 'muted', engineLine()),
    report,
  );
  return section;
};

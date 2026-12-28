// About: what the app is, where its built-in data comes from (with the notice and the licence
// the source asks for, both read from the seed, so they are there offline), how well the numbers
// are known, and Report a Problem.

import { feedbackDe, feedbackEn } from '@nexumia-de/hospes';
import { openReportDialog } from '@nexumia-de/hospes/frame';
import { h } from '../../dom';
import { appLang } from '../../lang';
import { type ScreenContext } from '../../screen';
import { type Attribution } from '../../store/seed';
import { strings } from '../../strings';
import { version } from '../../version';

const SOURCE_CODE = 'https://github.com/nexumia-de/domus';
const SUPPORT = 'https://liberapay.com/suitably';

/** The licence text is open: kept here, because every change of the state draws the page anew. */
let licenceOpen = false;

export function leaveAbout(): void {
  licenceOpen = false;
}

function externalLink(href: string, label: string): HTMLElement {
  return h(
    'a',
    {
      class: 'line-link',
      href,
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': strings.about.externalLink(label),
    },
    label,
  );
}

/** Texts of the sources are shown as written, in English; their hard line breaks are not. */
function sourceText(text: string): HTMLElement[] {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) =>
      h('p', { class: 'about-text', lang: 'en' }, paragraph.replace(/\s+/g, ' ')),
    );
}

function licence({ licence, holder, licenceText }: Attribution): HTMLElement | undefined {
  if (!licenceText) return undefined;
  const details = h(
    'details',
    { class: 'disclosure', 'data-licence': '', open: licenceOpen },
    h('summary', { 'data-focus': 'licence-text' }, strings.about.licenceText(licence, holder)),
    ...sourceText(licenceText),
  );
  details.addEventListener('toggle', () => {
    if (details.isConnected) licenceOpen = details.open;
  });
  return details;
}

function dataSources(attribution: Attribution): HTMLElement {
  const a = strings.about;
  return h(
    'section',
    { class: 'card', 'data-sources': '' },
    h('h2', {}, a.dataSources),
    ...sourceText(attribution.notice),
    externalLink(attribution.repository, a.dataWebsite(attribution.source)),
    licence(attribution),
  );
}

function app(): HTMLElement {
  const a = strings.about;
  const feedback = appLang === 'de' ? feedbackDe : feedbackEn;
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, strings.appName),
    h('span', {}, `${a.version} ${version}`),
    h('span', {}, a.licence),
    h('span', { class: 'hint' }, a.updates),
    h(
      'div',
      { class: 'about-links' },
      externalLink(SOURCE_CODE, a.sourceCode),
      externalLink(SUPPORT, a.support),
    ),
    // Report a problem or an idea as a GitHub issue (docs/feedback.md in the root).
    h(
      'button',
      {
        class: 'btn btn--tonal',
        type: 'button',
        onclick: () =>
          openReportDialog({
            texts: feedback,
            appName: strings.appName,
            app: 'Drink Builder',
            version,
          }),
      },
      feedback.open,
    ),
  );
}

export function about({ data }: ScreenContext): HTMLElement {
  // Absent only while the built-in data loads or when it did not (the banner says so).
  const { attribution } = data.catalog();
  return h(
    'div',
    { class: 'stack' },
    app(),
    attribution && dataSources(attribution),
    h(
      'section',
      { class: 'card' },
      h('h2', {}, strings.about.numbers),
      ...strings.about.numbersNotes.map((text) => h('p', { class: 'about-text' }, text)),
    ),
  );
}

import { feedbackDe, feedbackEn, isDeviceOnly } from '@nexumia-de/hospes';
import { openReportDialog } from '@nexumia-de/hospes/frame';
import { h } from '../dom';
import { problemOf } from '../logic/failures';
import { storageWords } from '../logic/storage';
import { COLLECTION } from '../logic/actions';
import { spaceToConnect } from '../logic/home-offer';
import { hashFor } from '../router';
import { failureText } from '../logic/words';
import type { Ctx } from './context';
import { appList } from './app-list';
import { homeJoin } from './home-join';
import { button, linkButton, notice, buttonRow } from './parts';
import { statusView } from './status-view';

export function homeScreen(ctx: Ctx): HTMLElement {
  const { t } = ctx;
  const page = h('div', { class: 'screen' });
  // The header above already shows the app's name, so the page's heading is for assistive
  // technology and the document outline only.
  page.append(
    h('h1', { class: 'visually-hidden' }, t.home.title),
    h('p', { class: 'lead' }, t.home.intro),
  );
  if (ctx.flash.text !== undefined) {
    page.append(notice('ok', ctx.flash.text));
    ctx.flash.text = undefined;
  }

  page.append(appList(t));

  // Sync
  const sync = h('section', { class: 'sync', 'aria-labelledby': 'sync-title' });
  sync.append(h('h2', { id: 'sync-title' }, t.home.syncTitle), h('p', {}, t.home.syncIntro));
  const spaces = h('div', { class: 'spaces' }, h('p', { class: 'muted' }, t.common.loading));
  sync.append(spaces);

  const join = homeJoin(ctx);
  sync.append(join.form);
  page.append(sync);

  // Report a problem or an idea as a GitHub issue (docs/feedback.md in the root).
  const feedback = ctx.lang === 'de' ? feedbackDe : feedbackEn;
  page.append(
    buttonRow(
      button(feedback.open, () =>
        openReportDialog({ texts: feedback, appName: t.appName, app: 'Household', version: 'web' }),
      ),
    ),
  );

  void (async () => {
    try {
      const list = await ctx.deps.store.listSpaces();
      const now = ctx.deps.now();
      const states = await Promise.all(
        list.map((space) => ctx.deps.store.readCollection(space.id, COLLECTION)),
      );
      if (list.length === 0) {
        spaces.replaceChildren(
          h('p', { class: 'empty', 'data-testid': 'empty' }, t.home.empty),
          buttonRow(
            linkButton(t.home.create, hashFor.new, { primary: true, testid: 'create-space' }),
            join.toggle,
          ),
        );
        return;
      }
      const items = h('ul', { class: 'space-list', 'aria-label': t.home.spacesLabel });
      list.forEach((space, index) => {
        const local = isDeviceOnly(space);
        items.append(
          h(
            'li',
            {},
            h(
              'a',
              { href: hashFor.space(space.id), class: 'space-card', 'data-testid': 'space-card' },
              h(
                'span',
                { class: 'card-text' },
                h('span', { class: 'name' }, space.name ?? t.join.unnamed),
                h(
                  'span',
                  { class: 'what' },
                  h('span', { 'data-testid': 'card-storage' }, storageWords(t, space.storage)),
                  // A space on this device only says what its page offers: connecting a storage.
                  ...(local
                    ? [' · ', h('span', { 'data-testid': 'card-action' }, t.space.connect)]
                    : []),
                ),
                // A space on this device only has no cycle, so no state and no failure.
                local
                  ? null
                  : statusView(t, space.storage.type, states[index]?.syncedAt, space.id, now),
              ),
            ),
          ),
        );
      });
      // While the device's own space has no storage, connecting it comes first: a new space
      // starts empty and the apps' data would stay behind (issue 97). The hint stands under
      // Create a space, before Join.
      const toConnect = spaceToConnect(list);
      const create = (primary: boolean): HTMLAnchorElement =>
        linkButton(t.home.create, hashFor.new, { primary, testid: 'create-space' });
      if (toConnect === undefined) {
        spaces.replaceChildren(items, buttonRow(create(true), join.toggle));
        return;
      }
      const name = toConnect.name ?? t.join.unnamed;
      spaces.replaceChildren(
        items,
        buttonRow(
          linkButton(t.home.connectLocal(name), hashFor.connect(toConnect.id), {
            primary: true,
            testid: 'connect-local',
          }),
          create(false),
        ),
        h('p', { class: 'hint', 'data-testid': 'create-hint' }, t.home.createHint(name)),
        buttonRow(join.toggle),
      );
    } catch (error) {
      spaces.replaceChildren(
        notice('error', failureText(t, problemOf(error))),
        buttonRow(join.toggle),
      );
    }
  })();
  return page;
}

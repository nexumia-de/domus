// "Our version": the one version of a drink the household makes, shared by everyone in the space
// (docs/tasting.md). Offered where a drink has more than one version.
import { h } from '../dom';
import { strings } from '../strings';

export interface PreferredCardVM {
  /** Whether the version shown is the preferred one. */
  preferred: boolean;
}

export function preferredCard(
  vm: PreferredCardVM | undefined,
  set: (preferred: boolean) => void,
): HTMLElement | null {
  if (!vm) return null;
  const t = strings.tasting;
  return h(
    'section',
    { class: 'card preferred-card', 'aria-labelledby': 'preferred-title', 'data-preferred': '' },
    h('h2', { id: 'preferred-title' }, t.preferredTitle),
    h('p', { class: 'note' }, vm.preferred ? t.isPreferred : t.notPreferred),
    h(
      'button',
      {
        type: 'button',
        class: vm.preferred ? 'btn' : 'btn btn--tonal',
        'data-action': 'preferred',
        'aria-pressed': String(vm.preferred),
        onclick: () => set(!vm.preferred),
      },
      vm.preferred ? t.clearPreferred : t.makePreferred,
    ),
  );
}

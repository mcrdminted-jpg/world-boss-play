import { h } from './dom.js';
import { formatBig } from '../shared/combat.js';
import { nameTag, openCard } from './players.js';
import { icon } from './icons.js';
import { ago } from './dom.js';

const SCOPES = [['state', 'State'], ['country', 'Country'], ['world', 'World']];
const PERIODS = [['current', 'This boss'], ['last', 'Last boss'], ['all', 'All time']];

export function createBoards(api, goProfile) {
  let scope = 'world', period = 'current';
  const body = h('div', { class: 'lb card' });
  const scopeSeg = h('div', { class: 'seg' });
  const periodSeg = h('div', { class: 'seg' });
  const el = h('div', { class: 'scroll boards' }, h('div', { class: 'store-head' }, icon('trophy', 28), h('h2', null, 'Leaderboard')), scopeSeg, periodSeg, body);

  function seg(root, items, cur, set) {
    root.replaceChildren(...items.map(([k, label]) => h('button', { class: k === cur ? 'on' : '', onclick: () => { set(k); render(); } }, label)));
  }

  const row = (x, me) => h('div', { class: `row${me ? ' me' : ''}`, onclick: () => openCard(api, x.pid) },
    h('span', { class: `n${x.rank <= 3 ? ` medal m${x.rank}` : ''}` }, x.rank), h('span', { class: 'nm' }, nameTag(x.name, x.badge, x.share)), h('span', { class: 'd' }, formatBig(x.damage)));

  async function render() {
    seg(scopeSeg, SCOPES, scope, (k) => { scope = k; });
    seg(periodSeg, PERIODS, period, (k) => { period = k; });
    body.replaceChildren(h('div', { class: 'empty' }, 'Loading...'));
    try {
      const r = await api.leaderboard(scope, period);
      // Last boss: which fight this was, how it ended, and the total, above everyone's damage and share.
      const b = r.boss;
      const head = b ? h('div', { class: 'lb-boss' },
        h('div', { class: 'lb-boss-top' }, h('b', null, b.label),
          h('span', { class: `hstat ${b.status === 'defeated' ? 'ok' : 'bad'}` }, b.status === 'defeated' ? 'Defeated' : 'Escaped')),
        h('small', null, [`${formatBig(b.damage)} dmg`, `${b.fighters} fighter${b.fighters === 1 ? '' : 's'}`,
          b.finalBlow ? `final blow ${b.finalBlow}` : null, b.endedAt ? ago(b.endedAt, Date.now()) : null].filter(Boolean).join(' \u00b7 '))) : null;
      const rows = r.top.map((x) => row(x, x.me));
      if (r.me && r.me.rank > r.top.length) rows.push(row(r.me, true));
      if (!rows.length) {
        const need = scope === 'state' && !r.me ? 'Pick your state in Profile to see state damage.'
          : period === 'last' && !b ? 'No boss has finished yet.' : 'No damage dealt here yet.';
        body.replaceChildren(head, h('div', { class: 'empty' }, need), scope === 'state' ? h('div', { style: 'text-align:center' }, h('button', { class: 'btn', onclick: goProfile }, 'Open Profile')) : null);
      } else body.replaceChildren(head, ...rows);
    } catch { body.replaceChildren(h('div', { class: 'empty' }, 'Could not load the leaderboard.')); }
  }

  return { el, render };
}

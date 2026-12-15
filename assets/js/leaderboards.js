/* Lawson Sport Performance — leaderboards rendering
   Competition ranking (ties share a rank) computed on the full gender
   list; overall rank is held when filtering by sport or search.
   Two events share one board: vertical jump (higher is better) and the
   10-yard fly (lower is better). #fly in the URL opens the fly board. */

function lbEsc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

const LB_EVENTS = [
  { key: 'vj', label: 'Vertical Jump', title: 'Vertical Jump',
    data: () => (typeof LEADERBOARDS !== 'undefined' ? LEADERBOARDS : null),
    lower: false,
    mark: m => `${m}"`,
    recordMark: m => `${m}"` },
  { key: 'fly', label: '10-Yard Fly', title: '10-Yard Fly',
    data: () => (typeof FLY_LEADERBOARD !== 'undefined' ? FLY_LEADERBOARD : null),
    lower: true,
    mark: m => `${m.toFixed(3)}s<small>${lbMph(m)} mph</small>`,
    recordMark: m => `${m.toFixed(3)}s · ${lbMph(m)} mph` }
];

function lbMph(seconds) {
  return (20.4545 / seconds).toFixed(1);
}

function renderLeaderboards() {
  const board = document.getElementById('lb-board');
  const recordMount = document.getElementById('lb-record');
  const countMount = document.getElementById('lb-count');
  const genderMount = document.getElementById('lb-toggle');
  const filterMount = document.getElementById('lb-filters');
  const searchInput = document.getElementById('lb-search-input');
  const eventMount = document.getElementById('lb-events');
  const titleMount = document.getElementById('lb-title-event');
  if (!board) return;

  const events = LB_EVENTS.filter(e => e.data());
  const startKey = (location.hash || '').replace('#', '');
  const state = {
    event: (events.find(e => e.key === startKey) || events[0]).key,
    gender: 'boys', sport: 'ALL', query: ''
  };

  function ranked(list) {
    // competition ranking: ties share the rank of the first equal mark
    return list.map((a, i) => {
      let rank = i + 1;
      while (rank > 1 && list[rank - 2].mark === a.mark) rank--;
      return { ...a, rank };
    });
  }

  function draw() {
    const ev = events.find(e => e.key === state.event);
    const data = ev.data();
    if (!data[state.gender]) state.gender = Object.keys(data)[0];
    const g = data[state.gender];

    if (eventMount) {
      eventMount.innerHTML = events.length < 2 ? '' : events.map(e =>
        `<button data-event="${e.key}"${e.key === state.event ? ' class="on"' : ''}>${lbEsc(e.label)}</button>`
      ).join('');
      eventMount.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
        state.event = btn.dataset.event;
        state.sport = 'ALL';
        state.query = '';
        searchInput.value = '';
        history.replaceState(null, '', state.event === events[0].key ? location.pathname : `#${state.event}`);
        draw();
      }));
    }
    if (titleMount) titleMount.textContent = ev.title;

    recordMount.innerHTML =
      `<span>Program Record</span> <b>${ev.recordMark(g.record.mark)}</b> <span>${lbEsc(g.record.name)} · ${lbEsc(g.record.sport)}</span>`;

    genderMount.innerHTML = Object.keys(data).map(key =>
      `<button data-gender="${key}"${key === state.gender ? ' class="on"' : ''}>${lbEsc(data[key].label)}</button>`
    ).join('');
    genderMount.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      state.gender = btn.dataset.gender;
      state.sport = 'ALL';
      state.query = '';
      searchInput.value = '';
      draw();
    }));

    filterMount.innerHTML = ['ALL', ...g.sports].map(s =>
      `<button data-sport="${lbEsc(s)}"${s === state.sport ? ' class="on"' : ''}>${lbEsc(s)}</button>`
    ).join('');
    filterMount.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      state.sport = btn.dataset.sport;
      draw();
    }));

    const sorted = [...g.athletes].sort((a, b) => ev.lower ? a.mark - b.mark : b.mark - a.mark);
    const all = ranked(sorted);
    const shown = all.filter(a =>
      (state.sport === 'ALL' || a.sports.includes(state.sport)) &&
      (!state.query || a.name.toLowerCase().includes(state.query))
    );

    const rec = g.record.mark;
    const pct = m => Math.max(3, Math.round((ev.lower ? rec / m : m / rec) * 100));
    board.innerHTML = shown.map(a => `
      <div class="lb-row${a.rank <= 3 ? ' top3' : ''}">
        <span class="lb-rank">${a.rank}</span>
        <span class="lb-name"><b>${lbEsc(a.name)}</b>${a.sports.map(s => `<span class="lb-tag">${lbEsc(s)}</span>`).join('')}</span>
        <span class="lb-bar"><span style="width:${pct(a.mark)}%"></span></span>
        <span class="lb-mark">${ev.mark(a.mark)}</span>
      </div>
    `).join('');

    countMount.textContent =
      `${shown.length} of ${all.length} athletes shown · overall rank held when filtering`;
  }

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value.trim().toLowerCase();
    draw();
  });

  draw();
}

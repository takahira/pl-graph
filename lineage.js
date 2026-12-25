// Flat lineage view: the selected node in the middle, one column per generation, what led to
// it on the left and what came from it on the right, each column in chronological order.
//
// Knows nothing about languages: the host passes adjacency lists and a few accessors.
//
//   const view = createLineageView({ root, inc, out, label, year, weight, dot, upLabel, downLabel, onPick, yearText });
//   (`year` sorts, `yearText` is what a row shows; it defaults to the plain year)
//   view.show(i); view.hide(); view.setDepth(2);
(() => {
  'use strict';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MIN_ROWS = 8;            // a column never collapses below this, however short the window
  const SPARE_ROWS = 2;          // slightly long columns are shown whole rather than hiding a row or two
  const UP = -1, DOWN = 1;

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  // Breadth-first generations: levels[0] are the direct neighbours, levels[1] theirs, ...
  function generations(start, neighbours, depth) {
    const seen = new Set([start]);
    const levels = [];
    let frontier = [start];
    for (let d = 0; d < depth; d++) {
      const next = [];
      for (const i of frontier) for (const j of neighbours[i]) if (!seen.has(j)) { seen.add(j); next.push(j); }
      levels.push(next);
      frontier = next;
    }
    return levels;
  }

  function createLineageView({ root, inc, out, label, year, weight, dot, upLabel, downLabel, onPick,
    yearText = (i) => year(i) ?? 'No year' }) {
    const board = el('div', 'lineage-board');
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    root.append(board);

    let center = -1, depth = 1;
    let expanded = { [UP]: 0, [DOWN]: 0 };   // columns up to this generation are shown in full
    let rows = new Map();                    // "side:generation:index" -> element
    let links = [];                          // { path, near, far } keys, `near` is closer to the centre

    const key = (side, gen, i) => `${side}:${gen}:${i}`;
    const byYear = (a, b) => (year(a) ?? Infinity) - (year(b) ?? Infinity) || label(a).localeCompare(label(b));

    function rowLimit() {
      const rowHeight = parseFloat(getComputedStyle(board).getPropertyValue('--row')) || 28;
      return Math.max(MIN_ROWS, Math.floor((root.clientHeight - 110) / rowHeight));
    }

    // Best-connected nodes first when a column is too long, but only ones that attach to something shown
    function pickShown(levels, neighbours, side) {
      const limit = rowLimit();
      let nearer = new Set([center]);
      return levels.map((level, d) => {
        const all = d < expanded[side] || level.length <= limit + SPARE_ROWS;
        const shown = all ? level : level.filter((i) => neighbours[i].some((j) => nearer.has(j)))
          .sort((a, b) => weight(b) - weight(a)).slice(0, limit);
        nearer = new Set(shown);
        return [...shown].sort(byYear);
      });
    }

    function makeRow(i, side, gen) {
      const row = el('button', 'lineage-row');
      row.type = 'button';
      row.title = label(i);
      const mark = el('i'); mark.style.background = dot(i);
      row.append(mark, el('span', 'name', label(i)), el('span', 'year', yearText(i)));
      row.addEventListener('click', () => onPick(i));
      const id = key(side, gen, i);
      row.addEventListener('pointerenter', () => trace(id));
      row.addEventListener('pointerleave', () => trace(null));
      row.addEventListener('focus', () => trace(id));
      row.addEventListener('blur', () => trace(null));
      rows.set(id, row);
      return row;
    }

    function makeColumn(side, gen, total, shown) {
      const column = el('section', `lineage-column ${side === UP ? 'up' : 'down'}`);
      const direct = side === UP ? upLabel : downLabel;
      const heading = el('h3', '', gen === 1 ? direct : `${gen} steps ${side === UP ? 'back' : 'on'}`);
      heading.append(el('span', '', String(total)));
      column.append(heading);
      if (!total) column.append(el('p', 'lineage-none', 'None recorded'));
      for (const i of shown) column.append(makeRow(i, side, gen));
      if (shown.length < total) {
        const more = el('button', 'lineage-more', `Show ${total - shown.length} more`);
        more.type = 'button';
        more.addEventListener('click', () => {
          const before = new Set(shown);
          expanded = { ...expanded, [side]: gen };   // nearer columns too, so nothing hangs loose
          render();
          const added = [...rows].find(([id]) => {
            const [s, g, i] = id.split(':').map(Number);
            return s === side && g === gen && !before.has(i);
          });
          if (added) added[1].focus({ preventScroll: true });
        });
        column.append(more);
      }
      return column;
    }

    function render() {
      rows = new Map(); links = [];
      const ups = generations(center, inc, depth), downs = generations(center, out, depth);
      const shownUps = pickShown(ups, out, UP), shownDowns = pickShown(downs, inc, DOWN);
      const middle = el('div', 'lineage-center');
      const mark = el('i'); mark.style.background = dot(center);
      middle.append(mark, el('strong', '', label(center)), el('span', 'year', yearText(center)));
      rows.set(key(0, 0, center), middle);

      const left = shownUps.map((s, d) => makeColumn(UP, d + 1, ups[d].length, s)).filter((_, d) => d === 0 || ups[d].length);
      const right = shownDowns.map((s, d) => makeColumn(DOWN, d + 1, downs[d].length, s)).filter((_, d) => d === 0 || downs[d].length);
      svg.replaceChildren();
      board.replaceChildren(svg, ...left.reverse(), middle, ...right);

      connect(shownUps, out, UP);
      connect(shownDowns, inc, DOWN);
      layoutLinks();
    }

    // Link each shown node to the shown nodes one generation nearer the centre
    function connect(levels, towards, side) {
      let nearer = [center], nearKey = () => key(0, 0, center);
      levels.forEach((level, d) => {
        const gen = d + 1, near = new Set(nearer);
        for (const i of level) for (const j of towards[i]) {
          if (!near.has(j)) continue;
          const path = document.createElementNS(SVG_NS, 'path');
          path.setAttribute('class', `${side === UP ? 'up' : 'down'}${gen === 1 ? ' direct' : ''}`);
          svg.append(path);
          links.push({ path, side, near: nearKey(j), far: key(side, gen, i) });
        }
        nearer = level; nearKey = (j) => key(side, gen, j);
      });
    }

    function layoutLinks() {
      if (center === -1) return;
      svg.setAttribute('width', board.scrollWidth); svg.setAttribute('height', board.scrollHeight);
      const base = board.getBoundingClientRect();
      const boxes = new Map([...rows].map(([id, row]) => {
        const r = row.getBoundingClientRect();
        return [id, { left: r.left - base.left, right: r.right - base.left, y: r.top - base.top + r.height / 2 }];
      }));
      for (const { path, side, near, far } of links) {
        const a = boxes.get(side === UP ? far : near), b = boxes.get(side === UP ? near : far);
        const bend = (b.left - a.right) / 2;
        path.setAttribute('d', `M${a.right} ${a.y}C${a.right + bend} ${a.y} ${b.left - bend} ${b.y} ${b.left} ${b.y}`);
      }
    }

    // Highlight every shortest route between one row and the centre
    function trace(id) {
      const lit = new Set(id ? [id] : []);
      board.classList.toggle('tracing', Boolean(id));
      for (const link of [...links].reverse()) {   // farthest generation first
        const on = lit.has(link.far);
        if (on) lit.add(link.near);
        link.path.classList.toggle('lit', on);
      }
      for (const [rowId, row] of rows) row.classList.toggle('lit', lit.has(rowId));
    }

    function scrollToCenter() {
      const middle = rows.get(key(0, 0, center));
      root.scrollLeft = middle.offsetLeft + middle.offsetWidth / 2 - root.clientWidth / 2;
      root.scrollTop = middle.offsetTop + middle.offsetHeight / 2 - root.clientHeight / 2;
    }

    let size = '';
    new ResizeObserver(() => {
      const next = `${root.clientWidth}x${root.clientHeight}`;
      if (center === -1 || !root.clientWidth || next === size) return;
      size = next;
      const hadFocus = board.contains(document.activeElement);
      if (hadFocus) layoutLinks(); else { render(); scrollToCenter(); }   // rebuilding would drop the focused row
    }).observe(root);

    return {
      show(i) { center = i; expanded = { [UP]: 0, [DOWN]: 0 }; render(); scrollToCenter(); },
      refresh() { if (center !== -1) render(); },   // same place, new colors
      hide() { center = -1; board.replaceChildren(); },
      setDepth(d) { depth = d; if (center !== -1) { render(); scrollToCenter(); } },
    };
  }

  window.createLineageView = createLineageView;
})();

// Sanity-check the prebuilt data.js artifact: shape, counts, edge indices, and
// that no raw wikitext markup leaked into display strings.
//
// data.js is the source of truth for the node/edge counts. Instead of pinning exact
// numbers here (which went stale on every data refresh), CI requires the counts quoted
// in README.md and the index.html <meta> tags to equal data.js -- see count-claims.mjs,
// which the publish step also uses to rewrite them -- plus a floor that catches a
// truncated artifact.
import { readFileSync } from 'node:fs';
import { mismatches } from './count-claims.mjs';

const src = readFileSync('data.js', 'utf8');
const sandbox = {};
new Function('window', src)(sandbox);
const G = sandbox.GRAPH;

const fail = (msg) => { console.error('FAIL: ' + msg); process.exit(1); };
// Floors well below the real data: a normal refresh passes, a gutted artifact fails.
const MIN_NODE_COUNT = 300;
const MIN_EDGE_COUNT = 900;
if (!G || !Array.isArray(G.nodes) || !Array.isArray(G.edges) || !Array.isArray(G.buckets)) fail('GRAPH shape');
if (G.nodes.length < MIN_NODE_COUNT) fail('unexpected node count: ' + G.nodes.length + ', expected >= ' + MIN_NODE_COUNT);
if (G.edges.length < MIN_EDGE_COUNT) fail('unexpected edge count: ' + G.edges.length + ', expected >= ' + MIN_EDGE_COUNT);
let stale;
try {
  stale = mismatches('.', { nodes: G.nodes.length, edges: G.edges.length, fetched: G.fetched });
} catch (err) {
  fail('count claim not found: ' + err.message);
}
if (stale.length) fail('README/meta out of sync with data.js:\n  ' + stale.join('\n  '));
if (!G.edges.every(([s, t]) => Number.isInteger(s) && Number.isInteger(t) && s >= 0 && s < G.nodes.length && t >= 0 && t < G.nodes.length)) fail('edge index out of range');
if (!G.nodes.every((n) => typeof n.t === 'string' && typeof n.w === 'string')) fail('node missing t/w');
// `p` is present only for languages with several paradigms; its first entry is `g`.
const validParadigms = (n) => n.p === undefined
  || (Array.isArray(n.p) && n.p.length > 1 && n.p[0] === n.g && n.p.every((g) => G.buckets[g] !== undefined));
if (!G.nodes.every(validParadigms)) fail('invalid paradigm list: ' + G.nodes.filter((n) => !validParadigms(n)).map((n) => n.t).join(', '));

// `y` is the second way to color: an index into `typings`, absent where no source states it.
const MIN_TYPED_COUNT = 350;
if (!Array.isArray(G.typings) || G.typings.length !== 4) fail('typings is not the list of four');
const badTyping = G.nodes.filter((n) => n.y !== undefined && G.typings[n.y] === undefined);
if (badTyping.length) fail('typing index out of range: ' + badTyping.map((n) => n.t).join(', '));
const typedCount = G.nodes.filter((n) => n.y !== undefined).length;
if (typedCount < MIN_TYPED_COUNT) fail('only ' + typedCount + ' languages have a typing, expected >= ' + MIN_TYPED_COUNT);

// `r` drives the size and the influence axis: exactly 1 for a language that influenced
// nobody (the viewer puts those on a ring of their own), more than 1 for every other.
const influential = new Set(G.edges.map(([s]) => s));
const wrongInfluence = G.nodes.filter((n, i) => !Number.isFinite(n.r) || (influential.has(i) ? n.r <= 1 : n.r !== 1));
if (wrongInfluence.length) fail('influence score disagrees with the edges: ' + wrongInfluence.map((n) => n.t).join(', '));

const residue = G.nodes.filter((n) => n.d && (/\[\[|\[http|\{\{|''/.test(n.d) || n.d.trim().startsWith('*')));
if (residue.length) fail('wikitext residue in d: ' + residue.map((n) => n.t).join(', '));

// The card renders `d` as "By <d>", so a designer value that begins mid-sentence
// reads as "By with indirect influence from" (COBOL did). A full scan of all
// nodes found exactly one such record, so this is a bounded, precise check --
// not a heuristic that will start eating real designer names.
const midSentence = G.nodes.filter((n) => n.d && /^(?:with|and|also|from)\b/i.test(n.d.trim()));
if (midSentence.length) fail('infobox label residue in d: ' + midSentence.map((n) => n.t).join(', '));

// KNOWN-RECORD ASSERTIONS.
//
// Every check above accepted four "first appeared" years that actually held a
// STABLE RELEASE date, placing 1990s languages among the modern ones and
// inverting the single ordering this site exists to show. Shape checks cannot
// catch a well-formed wrong number, so hand-verified records are pinned here.
//
// `a` is the year of first appearance. `null` means unknown, which the viewer
// places on a separate "No year" ring -- deliberately preferred over a wrong year.
const EXPECTED = [
  // Regression pins: these carried a stable-release year (2022-2025). Their articles
  // do give the year of first appearance, in the infobox or in the text.
  ['JADE (programming language)', { a: 1996 }],
  ['OpenCL', { a: 2009 }],
  ['Visual Prolog', { a: 1986 }],
  ['XSB', { a: 1993 }],
  // Found by enumerating ALL records that depended on the stable-release
  // fallback rather than filtering on `a >= 2018`; wrong the same way, but too
  // old-looking to stand out.
  ['Mirah (programming language)', { a: 2008 }],
  ['Script.NET', { a: null }],
  // The language, not the engine it ships in.
  ['Godot (game engine)', { t: 'GDScript' }],
  // Every name was lost while text inside {{nowrap|...}} was dropped.
  ['COBOL', { a: 1960, d: 'Howard Bromberg, Norman Discount, Vernon Reeves, Jean E. Sammet, William Selden, Gertrude Tierney, with indirect influence from Grace Hopper' }],
  // Anchors: if the year pipeline breaks wholesale, these move too. Rust is
  // 2012 (the 0.1 release), not 2015 (1.0) -- the very distinction being pinned.
  ['Fortran', { a: 1957 }],
  ['Lisp (programming language)', { a: 1960 }],
  ['C (programming language)', { a: 1972 }],
  // Optional annotations do not make Python static; TypeScript's optional static types count as both.
  ['Python (programming language)', { a: 1991, y: 1 }],
  ['TypeScript', { y: 2 }],
  ['Rust (programming language)', { a: 2012, y: 0 }],
  // The infobox says only "multi-paradigm"; the article's categories name them.
  ['Perl', { p: [0, 2] }],
];
const byArticle = new Map(G.nodes.map((n) => [n.w, n]));
for (const [article, want] of EXPECTED) {
  const node = byArticle.get(article);
  if (!node) fail('expected record missing: ' + article);
  for (const [k, v] of Object.entries(want)) {
    if (JSON.stringify(node[k]) !== JSON.stringify(v)) {
      fail(article + ': ' + k + ' is ' + JSON.stringify(node[k]) + ', expected ' + JSON.stringify(v));
    }
  }
}

console.log('data OK: ' + G.nodes.length + ' nodes / ' + G.edges.length + ' edges / ' + G.buckets.length + ' buckets');

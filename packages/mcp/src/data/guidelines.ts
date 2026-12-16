/**
 * Guidelines: the design records of docs/design/ and the decision records of docs/ADR/, served as
 * committed, Spanish included (OQ10), each with the status its header line records.
 */
import { bundle, type Guideline } from './bundle.js';
import { closest, echo, ToolInputError } from './errors.js';

const records = bundle.guidelines;
const byId = new Map(records.map((r) => [r.id, r]));
const byFile = new Map(records.map((r) => [r.file, r]));

/** The record every design starts from (docs/design/README.md). */
const START = 'design/design-priorities';

export function listGuidelines() {
  return {
    start: byId.has(START) ? START : null,
    topics: records.map((r) => ({ id: r.id, title: r.title, status: r.status, owns: r.owns })),
    source: [...new Set(records.map((r) => r.file.slice(0, r.file.lastIndexOf('/') + 1)))],
  };
}

/** `design/consistency`, `consistency`, `adr/0014`, `0014`, `14` or a record's file name. */
function resolveTopic(topic: string): Guideline | undefined {
  const t = topic.trim().toLowerCase().replace(/\.md$/, '');
  if (byId.has(t)) return byId.get(t);
  const adr = /^(?:adr\/)?(\d{1,4})(?:-.*)?$/.exec(t);
  if (adr) return byId.get(`adr/${adr[1]!.padStart(4, '0')}`);
  const design = t.replace(/^design\//, '');
  return byId.get(`design/${design}`);
}

/** Normalize `a/b/../c` to `a/c`. */
function normalize(path: string): string {
  const out: string[] = [];
  for (const segment of path.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') out.pop();
    else out.push(segment);
  }
  return out.join('/');
}

/**
 * Rewrite each relative link: to a get_guideline id where it points at another record, to a repo
 * path otherwise. External links and in-page anchors stay as they are.
 */
export function rewriteLinks(record: Guideline): string {
  const dir = record.file.slice(0, record.file.lastIndexOf('/'));
  return record.markdown.replace(/(\[[^\]]*\]\()([^)\s]+)(\))/g, (whole, open, target, close) => {
    if (/^([a-z][a-z0-9+.-]*:|#)/i.test(target)) return whole;
    const hashAt = target.indexOf('#');
    const path = hashAt === -1 ? target : target.slice(0, hashAt);
    const anchor = hashAt === -1 ? '' : target.slice(hashAt);
    if (!path) return whole;
    const trailing = path.endsWith('/') ? '/' : '';
    const repoPath = normalize(path.startsWith('/') ? path : `${dir}/${path}`) + trailing;
    const linked = byFile.get(repoPath);
    return `${open}${linked ? linked.id : repoPath}${anchor}${close}`;
  });
}

export function getGuideline(topic: string) {
  const record = resolveTopic(topic);
  if (!record) {
    const ids = records.map((r) => r.id);
    throw new ToolInputError(
      `No guideline topic "${echo(topic)}". Closest: ${closest(topic, ids).join(', ')}. ` +
        'Call get_guideline without topic to list every topic.',
    );
  }
  return {
    id: record.id,
    title: record.title,
    status: record.status,
    markdown: rewriteLinks(record),
    source: [record.file],
  };
}

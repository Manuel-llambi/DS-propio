import { describe, expect, it } from 'vitest';
import { getGuideline, listGuidelines } from '../src/data/guidelines.js';

describe('get_guideline', () => {
  it('lists every record with its status, starting at design-priorities', () => {
    const r = listGuidelines();
    expect(r.start).toBe('design/design-priorities');
    expect(r.topics.find((t) => t.id === 'adr/0014')).toMatchObject({
      status: 'Accepted',
      owns: null,
    });
    expect(r.topics.find((t) => t.id === 'design/consistency')?.title).toBe('Consistency');
    expect(r.topics.some((t) => /readme|template/i.test(t.id))).toBe(false);
  });

  it('resolves short and long topic forms to one record', () => {
    for (const topic of ['adr/0014', '0014', '14', 'ADR/0014'])
      expect(getGuideline(topic).id).toBe('adr/0014');
    expect(getGuideline('consistency').id).toBe('design/consistency');
  });

  it('rewrites links to other records as topic ids and the rest as repo paths', () => {
    const md = getGuideline('adr/0014').markdown;
    expect(md).toContain('](adr/0004)');
    expect(md).toContain('](docs/research/0002-css-modules-as-a-style-contract.md)');
    expect(md).toContain('](scripts/style-contract.mjs)');
  });

  it('fails an unknown topic with the closest ids', () => {
    expect(() => getGuideline('consistncy')).toThrow(/design\/consistency.*without topic/);
  });
});

import { describe, expect, it } from 'vitest';
import { searchTokens } from '../src/data/tokens.js';

const search = (args: Partial<Parameters<typeof searchTokens>[0]> & { query: string }) =>
  searchTokens({ limit: 20, ...args }) as any;

describe('search_tokens', () => {
  it('finds a semantic colour with its alias and value per theme', () => {
    const r = search({ query: 'brand.default' });
    expect(r.count).toBe(1);
    expect(r.tokens[0]).toEqual({
      path: 'color.brand.default',
      category: 'color',
      tier: 'semantic',
      cssVar: '--ds-color-brand-default',
      use: 'var(--ds-color-brand-default)',
      themes: {
        light: { aliasOf: 'color.primary.500', value: '#ff8a2b' },
        dark: { aliasOf: 'color.primary.400', value: '#fea161' },
      },
      figmaVariable: 'Color semantic/color/brand/default',
      description: null,
    });
  });

  it('prints a token outside the theme with value', () => {
    const r = search({ query: 'spacing.16' });
    expect(r.tokens[0]).toMatchObject({ path: 'spacing.16', tier: null, value: '16px' });
  });

  it('matches a hex through the primitive it aliases, semantic first', () => {
    const r = search({ query: '#ff8a2b', theme: 'light' });
    const paths = r.tokens.map((t: any) => t.path);
    expect(paths.indexOf('color.brand.default')).toBeLessThan(paths.indexOf('color.primary.500'));
    expect(Object.keys(r.tokens[0].themes)).toEqual(['light']);
  });

  it('matches a length in rem at a 16px root', () => {
    const r = search({ query: '1rem', category: 'spacing' });
    expect(r.tokens.map((t: any) => t.path)).toEqual(['spacing.16']);
  });

  it('filters by tier', () => {
    const r = search({ query: 'brand', tier: 'primitive' });
    expect(r.count).toBe(0);
  });

  it('returns the nearest tokens for a value with no match, never as a match', () => {
    const r = search({ query: '15px', category: 'spacing' });
    expect(r.count).toBe(0);
    expect(r.nearest.map((t: any) => t.path).slice(0, 2)).toEqual(['spacing.16', 'spacing.12']);
    expect(r.nearest.every((t: any) => t.exact === false)).toBe(true);
  });

  it('rejects a blank query instead of matching every token (REL-003)', () => {
    expect(() => search({ query: '   ' })).toThrow(/query is empty/);
  });

  it('cuts a long query when the hint repeats it (RISK-003)', () => {
    const r = search({ query: 'q'.repeat(200) });
    expect(r.count).toBe(0);
    expect(r.hint).toContain(`"${'q'.repeat(60)}…"`);
    expect(r.hint).not.toContain('q'.repeat(61));
  });
});

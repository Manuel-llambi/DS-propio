import { describe, expect, it } from 'vitest';
import { validateUsage } from '../src/data/validate.js';

const run = (
  code: string,
  language: 'css' | 'tsx' | 'auto' = 'auto',
  theme: 'light' | 'dark' = 'light',
) => validateUsage({ code, language, theme }) as any;

describe('validate_usage', () => {
  it('reports the spec example exactly', () => {
    const r = run('.card { padding: 16px; background: #ff8a2b; gap: var(--ds-spacing-15); }');
    expect(r.ok).toBe(false);
    expect(r.checked).toBe(3);
    expect(r.findings).toEqual([
      {
        line: 1,
        column: 18,
        property: 'padding',
        found: '16px',
        rule: 'hardcoded-value',
        severity: 'error',
        suggest: [{ token: 'spacing.16', use: 'var(--ds-spacing-16)', exact: true }],
      },
      {
        line: 1,
        column: 36,
        property: 'background',
        found: '#ff8a2b',
        rule: 'hardcoded-value',
        severity: 'error',
        suggest: [
          { token: 'color.brand.default', use: 'var(--ds-color-brand-default)', exact: true },
          {
            token: 'color.primary.500',
            use: 'var(--ds-color-primary-500)',
            exact: true,
            note: 'primitive; prefer the semantic role',
          },
        ],
      },
      {
        line: 1,
        column: 50,
        property: 'gap',
        found: 'var(--ds-spacing-15)',
        rule: 'unknown-token',
        severity: 'error',
        suggest: [
          { token: 'spacing.16', use: 'var(--ds-spacing-16)', exact: false },
          { token: 'spacing.12', use: 'var(--ds-spacing-12)', exact: false },
        ],
      },
    ]);
  });

  it('maps the property to the category: 16px is size on width, font-size on font-size', () => {
    const r = run('.a {\n  width: 16px;\n  font-size: 16px;\n  border-radius: 9999px;\n}');
    expect(r.findings.map((f: any) => [f.line, f.suggest[0].token])).toEqual([
      [2, 'size.16'],
      [3, 'font-size.16'],
      [4, 'radius.full'],
    ]);
  });

  it('reports an off-scale value as a warning with the nearest tokens', () => {
    const r = run('.a { padding: 15px; }');
    expect(r.ok).toBe(true);
    expect(r.findings[0]).toMatchObject({ rule: 'off-scale', severity: 'warning' });
    expect(r.findings[0].suggest.every((s: any) => s.exact === false)).toBe(true);
  });

  it('reads rem, durations, rgb() and unitless weights', () => {
    const r = run(
      '.a { margin: 1rem; transition: opacity 150ms ease; color: rgb(255 138 43); font-weight: 700; z-index: 1000; }',
    );
    expect(r.findings.map((f: any) => f.suggest[0].token)).toEqual([
      'spacing.16',
      'duration.150',
      'color.brand.default',
      'font-weight.700',
      'z-index.popover',
    ]);
  });

  it('matches a colour against the theme asked for', () => {
    const r = run('.a { color: #fea161; }', 'css', 'dark');
    expect(r.findings[0].suggest.map((s: any) => s.token)).toContain('color.brand.default');
    const light = run('.a { color: #fea161; }', 'css', 'light').findings[0].suggest;
    expect(light.map((s: any) => s.token)).not.toContain('color.brand.default');
  });

  it('does not flag keywords, zero, percentages, known tokens or expressions', () => {
    const r = run(
      '.a { margin: 0 auto; width: 100%; color: currentColor; background: transparent; padding: var(--ds-spacing-16); height: calc(100% - 16px); }',
    );
    expect(r.findings).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it('flags a reference without the token prefix', () => {
    const r = run('.a { color: var(--brand); }');
    expect(r.findings[0]).toMatchObject({ rule: 'unprefixed-reference', found: 'var(--brand)' });
  });

  it('flags an unknown token inside an expression', () => {
    const r = run('.a { width: calc(var(--ds-size-99) * 2); }');
    expect(r.findings[0]).toMatchObject({ rule: 'unknown-token', found: 'var(--ds-size-99)' });
  });

  it('reads literals in TSX style objects, a bare number as px where React reads it so', () => {
    const r = run(
      'export const A = () => (\n  <div style={{ padding: 16, color: "#ff8a2b", zIndex: 10, margin: gap }} />\n);',
    );
    expect(r.language).toBe('tsx');
    expect(r.checked).toBe(3);
    expect(r.findings.map((f: any) => [f.property, f.found, f.suggest[0].token])).toEqual([
      ['padding', '16', 'spacing.16'],
      ['color', '#ff8a2b', 'color.brand.default'],
      ['zIndex', '10', 'z-index.raised'],
    ]);
    expect(r.findings[0]).toMatchObject({ line: 2, column: 26 });
  });

  it('flags a shadow only when it matches a token exactly', () => {
    expect(run('.a { box-shadow: 0 0 3px red; }').findings).toEqual([]);
  });

  it('reads what it can of malformed input and says it is partial', () => {
    const r = run('.a { padding: 16px; .b { color: #ff8a2b', 'css');
    expect(r.partial).toBe(true);
    expect(r.findings.length).toBe(2);
  });

  it('reads a string literal with escapes in linear time (RISK-001)', () => {
    const backslashes = '\\'.repeat(5000);
    const start = performance.now();
    const r = run(`<div style={{ k: '${backslashes}' + 'y' }} />`);
    expect(performance.now() - start).toBeLessThan(200);
    expect(r.checked).toBe(0);
    // The accepted literals are unchanged: an escaped inner quote, double quotes, a template.
    const ok = run(
      `<div style={{ padding: '16px', margin: "16px", gap: \`16px\`, content: 'it\\'s', top: \`\${x}\` }} />`,
    );
    expect(ok.findings.map((f: any) => f.property)).toEqual(['padding', 'margin', 'gap']);
    expect(ok.checked).toBe(4);
    expect(run(`<div style={{ padding: 'a'b' }} />`).checked).toBe(0);
  });

  it('reads a long whitespace run in linear time, columns unchanged (RISK-002)', () => {
    const spaces = ' '.repeat(49_000);
    let start = performance.now();
    run(`.a { padding: 16px${spaces}x; }`, 'css');
    run(`<div style={{ padding: '16px'${spaces}x }} />`, 'tsx');
    run(`<div style={{ padding${spaces}: 16${spaces}}} />`, 'tsx');
    expect(performance.now() - start).toBeLessThan(200);
    start = performance.now();
    const css = run('.a { padding:  16px  !IMPORTANT ; }', 'css');
    expect(css.findings[0]).toMatchObject({ found: '16px', column: 16 });
    const tsx = run("<div style={{ padding :  16 , margin: ' 8px ' }} />", 'tsx');
    expect(tsx.findings.map((f: any) => [f.found, f.column])).toEqual([
      ['16', 26],
      ['8px', 41],
    ]);
  });

  it('reads CSS with @import or a comment that mentions export as CSS (REL-001)', () => {
    const imported = run('@import url("base.css");\n.a { padding: 16px; }');
    expect(imported.language).toBe('css');
    expect(imported.findings[0]).toMatchObject({ found: '16px', rule: 'hardcoded-value' });
    const commented = run('/* export default, () => x */\n.a { padding: 16px; }');
    expect(commented.language).toBe('css');
    expect(commented.checked).toBe(1);
  });

  it('says when it recognized nothing, never a silent clean (REL-001)', () => {
    const r = run('<div className="card" />');
    expect(r).toMatchObject({ ok: true, language: 'tsx', checked: 0 });
    expect(r.hint).toMatch(/Nothing was checked.*language: "css"/);
    expect(run('const a = 1', 'css').hint).toMatch(/language: "tsx"/);
    expect(run('   ').hint).toBeUndefined();
    expect(run('.a { padding: 16px; }').hint).toBeUndefined();
  });
});

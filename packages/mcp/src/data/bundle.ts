/**
 * The data bundle, typed. `src/generated/ds-data.json` is written by `pnpm mcp-data` from the
 * artifacts the repo already checks; it is imported at build time, so the server never reads a
 * file outside this package at run time (ADR 0018, rule 3).
 */
import raw from '../generated/ds-data.json' with { type: 'json' };

export type Origin = 'ds' | 'base-ui';

export interface Prop {
  type: string;
  default: string | null;
  required: boolean;
  origin: Origin;
}

export interface CatalogueModule {
  /** The module's `<Name>.props.json`, or null for a module that exports no component. */
  file: string | null;
  /** The module's folder under packages/react/src. */
  dir: string;
  components: Record<string, { props: Record<string, Prop> }>;
}

/** A style-contract value: `{ token }`, `{ keyword }`, `{ literal }`, `{ runtime }` or a shape. */
export type StyleValue = { [key: string]: unknown };

export interface StyleCell {
  part: string;
  slot?: string;
  when: { state?: string[]; [key: string]: unknown };
  props: Record<string, StyleValue>;
  [key: string]: unknown;
}

export interface ThemeValue {
  aliasOf: string | null;
  value: string;
}

export interface Token {
  path: string;
  category: string;
  tier: 'semantic' | 'primitive' | null;
  type: string;
  /** Set on a token outside the theme modifier. */
  value?: string;
  /** Set on a token of the theme modifier: its alias and value per theme. */
  themes?: Record<string, ThemeValue>;
  description: string | null;
  source: string[];
}

export interface FigmaFile {
  source: string;
  key: string;
  name: string;
  url: string;
}

export interface FigmaComponent {
  codePath: string | null;
  file: FigmaFile | null;
  componentSetId: string | null;
  componentId: string | null;
  assetType: string | null;
  variantCount: number | null;
  axes: Record<string, string[]> | null;
  dependsOn: string[];
  note: string | null;
}

export interface Guideline {
  id: string;
  kind: 'design' | 'adr';
  file: string;
  title: string;
  status: string;
  owns: string | null;
  markdown: string;
}

export interface Bundle {
  config: { name: string; scope: string; tokenPrefix: string; dataPrefix: string };
  catalogue: {
    schema: string;
    source: Record<string, string>;
    modules: Record<string, CatalogueModule>;
  };
  styles: Record<string, { file: string; cells: StyleCell[] }>;
  tokens: {
    resolver: string;
    files: string[];
    themes: string[];
    defaultTheme: string | null;
    list: Token[];
  };
  figma: {
    manifest: string;
    components: Record<string, FigmaComponent>;
    variables: Record<string, string>;
  };
  guidelines: Guideline[];
}

export const bundle = raw as unknown as Bundle;

/** Where the components map lives, for `source`. */
export const FIGMA_COMPONENTS_MAP = '.figma/maps/components.json';
export const FIGMA_TOKENS_MAP = '.figma/maps/tokens.json';
export const PROP_CATALOGUE = 'packages/react/prop-catalogue.json';

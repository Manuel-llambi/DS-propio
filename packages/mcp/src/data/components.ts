/**
 * Components: what the library exports per module (the prop catalogue), how each module is styled
 * (its style contract) and where it is in Figma (the components map).
 */
import {
  bundle,
  FIGMA_COMPONENTS_MAP,
  PROP_CATALOGUE,
  type CatalogueModule,
  type FigmaComponent,
  type Prop,
  type StyleCell,
  type StyleValue,
} from './bundle.js';
import { byCodePoint, closest, echo, ToolInputError } from './errors.js';
import { cssVar, figmaUrl, importLine } from './naming.js';

export const INCLUDE = ['props', 'summary', 'style', 'figma'] as const;
export type Include = (typeof INCLUDE)[number];
export const DEFAULT_INCLUDE: Include[] = ['props', 'summary', 'figma'];

const modules = bundle.catalogue.modules;
const moduleNames = Object.keys(modules).sort(byCodePoint);
/** Own keys only: `constructor` or `__proto__` must not resolve to an Object.prototype member. */
const isModule = (name: string) => Object.hasOwn(modules, name);

/** The component names of a module, in code-point order. */
function componentsOf(mod: CatalogueModule): string[] {
  return Object.keys(mod.components).sort(byCodePoint);
}

/** What a module exports by name: `Accordion` for `Accordion.Trigger`, `Button` for `Button`. */
function exportsOf(mod: CatalogueModule): string[] {
  return [...new Set(componentsOf(mod).map((c) => c.split('.')[0]!))].sort(byCodePoint);
}

/** The Figma entry whose `codePath` is the module's folder, with its component name. */
function figmaEntry(mod: CatalogueModule): { name: string; entry: FigmaComponent } | null {
  for (const name of Object.keys(bundle.figma.components).sort(byCodePoint)) {
    const entry = bundle.figma.components[name]!;
    if (entry.codePath === mod.dir) return { name, entry };
  }
  return null;
}

// ---- list_components ----------------------------------------------------------------------------

export function listComponents(query: string | undefined, limit: number) {
  const q = query?.trim().toLowerCase() ?? '';
  const matched = moduleNames.filter((name) => {
    if (!q) return true;
    if (name.includes(q)) return true;
    return componentsOf(modules[name]!).some((c) => c.toLowerCase().includes(q));
  });
  const shown = matched.slice(0, limit).map((name) => {
    const mod = modules[name]!;
    return {
      module: name,
      components: componentsOf(mod),
      import: importLine(exportsOf(mod)),
      styled: Object.hasOwn(bundle.styles, name),
      inFigma: figmaEntry(mod) !== null,
    };
  });
  const result: Record<string, unknown> = {
    count: shown.length,
    total: moduleNames.length,
    modules: shown,
  };
  if (!matched.length) {
    result.hint = `No module or component matches "${echo(query ?? '')}". Call list_components without query to see all ${moduleNames.length} modules.`;
  } else if (matched.length > shown.length) {
    result.hint = `${matched.length} modules match; raise limit to see the other ${matched.length - shown.length}.`;
  }
  result.source = [PROP_CATALOGUE, ...(shown.some((m) => m.inFigma) ? [FIGMA_COMPONENTS_MAP] : [])];
  return result;
}

// ---- name resolution ------------------------------------------------------------------------------

interface Resolved {
  module: string;
  /** Set when the name was one component (`Accordion.Trigger`). */
  component: string | null;
}

/**
 * A module (`alert-dialog`), its export (`AlertDialog`) or one component (`Accordion.Trigger`),
 * case-insensitive.
 */
export function resolveComponent(name: string): Resolved {
  const n = name.trim();
  const lower = n.toLowerCase();
  if (isModule(lower)) return { module: lower, component: null };

  const [head, ...rest] = n.split('.');
  const headLower = head!.toLowerCase();
  const owner = moduleNames.find((m) =>
    exportsOf(modules[m]!).some((e) => e.toLowerCase() === headLower),
  );
  if (owner) {
    const mod = modules[owner]!;
    // An export (`AlertDialog`, `Button`) names the whole module.
    if (!rest.length) return { module: owner, component: null };
    const component = componentsOf(mod).find((c) => c.toLowerCase() === lower);
    if (component) return { module: owner, component };
    throw new ToolInputError(
      `Module "${owner}" has no component "${echo(n)}". Its components: ${componentsOf(mod).join(', ')}.`,
    );
  }

  const candidates = moduleNames.flatMap((m) => [m, ...exportsOf(modules[m]!)]);
  const suggestions = [
    ...new Set(closest(n, candidates, 10).map((c) => (isModule(c) ? c : moduleOfExport(c)))),
  ].slice(0, 5);
  throw new ToolInputError(
    `No module or component is named "${echo(n)}". Closest modules: ${suggestions.join(', ')}. ` +
      'Call list_components to see every module.',
  );
}

function moduleOfExport(exportName: string): string {
  return moduleNames.find((m) => exportsOf(modules[m]!).includes(exportName)) ?? exportName;
}

// ---- props ------------------------------------------------------------------------------------------

/** Own props first, then Base UI's, each group in code-point order (OQ6). */
export function orderProps(props: Record<string, Prop>): Record<string, Prop> {
  const names = Object.keys(props).sort(byCodePoint);
  const own = names.filter((p) => props[p]!.origin === 'ds');
  const upstream = names.filter((p) => props[p]!.origin !== 'ds');
  return Object.fromEntries([...own, ...upstream].map((p) => [p, props[p]!]));
}

// ---- style ------------------------------------------------------------------------------------------

/** The part a cell styles, with its slot: `root`, `root > icon`. */
export function partKey(cell: StyleCell): string {
  return cell.slot ? `${cell.part} > ${cell.slot}` : cell.part;
}

/** Every token a value references, shapes included. */
function tokensIn(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const v = value as StyleValue;
  if (typeof v.token === 'string') return [v.token];
  return Object.values(v).flatMap(tokensIn);
}

/** The tokens each part uses, across all its variants and states, and each token's CSS name. */
export function styleSummary(cells: StyleCell[]) {
  const parts = new Map<string, Set<string>>();
  for (const cell of cells) {
    const key = partKey(cell);
    if (!parts.has(key)) parts.set(key, new Set());
    for (const value of Object.values(cell.props))
      for (const t of tokensIn(value)) parts.get(key)!.add(t);
  }
  const all = new Set<string>();
  const out: Record<string, string[]> = {};
  for (const key of [...parts.keys()].sort(byCodePoint)) {
    const tokens = [...parts.get(key)!].sort(byCodePoint);
    tokens.forEach((t) => all.add(t));
    out[key] = tokens;
  }
  return {
    parts: out,
    cssVars: Object.fromEntries([...all].sort(byCodePoint).map((t) => [t, cssVar(t)])),
  };
}

/** A value as the contract records it, with `cssVar` added beside every `token`. */
function withCssVar(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withCssVar);
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = withCssVar(v);
  if (typeof out.token === 'string') out.cssVar = cssVar(out.token);
  return out;
}

export function filterCells(
  module: string,
  cells: StyleCell[],
  part: string | undefined,
  state: string | undefined,
) {
  let selected = cells;
  if (part !== undefined) {
    const parts = [...new Set(cells.map((c) => c.part))].sort(byCodePoint);
    const wanted = parts.find((p) => p.toLowerCase() === part.trim().toLowerCase());
    if (!wanted)
      throw new ToolInputError(
        `Module "${module}" has no part "${echo(part)}". Its parts: ${parts.join(', ')}.`,
      );
    selected = selected.filter((c) => c.part === wanted);
  }
  if (state !== undefined) {
    const s = state.trim();
    selected =
      s.toLowerCase() === 'default'
        ? selected.filter((c) => !c.when.state)
        : selected.filter((c) => c.when.state?.includes(s));
  }
  return selected.map((cell) => withCssVar(cell) as StyleCell);
}

/** Every state a module's cells name, for a hint when a state filter selects nothing. */
function statesOf(cells: StyleCell[]): string[] {
  return [...new Set(cells.flatMap((c) => c.when.state ?? []))].sort(byCodePoint);
}

// ---- get_component ----------------------------------------------------------------------------------

export function getComponent(args: {
  name: string;
  include?: Include[];
  part?: string;
  state?: string;
}) {
  const include = new Set(args.include?.length ? args.include : DEFAULT_INCLUDE);
  if ((args.part !== undefined || args.state !== undefined) && !include.has('style')) {
    const given = [args.part !== undefined && 'part', args.state !== undefined && 'state'].filter(
      Boolean,
    );
    throw new ToolInputError(
      `${given.join(' and ')} ${given.length > 1 ? 'filter' : 'filters'} the full style contract, which is returned only when include has "style". ` +
        `Call get_component again with include: ["style"].`,
    );
  }

  const { module, component } = resolveComponent(args.name);
  const mod = modules[module]!;
  const contract = Object.hasOwn(bundle.styles, module) ? bundle.styles[module]! : null;
  const figma = figmaEntry(mod);
  const source: string[] = [];
  const result: Record<string, unknown> = { module, import: importLine(exportsOf(mod)) };

  if (include.has('props')) {
    const names = component ? [component] : componentsOf(mod);
    result.components = Object.fromEntries(
      names.map((c) => [c, { props: orderProps(mod.components[c]!.props) }]),
    );
    if (mod.file) source.push(mod.file);
  }
  if (include.has('summary')) {
    result.styleSummary = contract ? styleSummary(contract.cells) : null;
  }
  if (include.has('style')) {
    if (contract) {
      const cells = filterCells(module, contract.cells, args.part, args.state);
      const style: Record<string, unknown> = { cells };
      if (!cells.length && args.state !== undefined)
        style.hint = `No cell of "${module}" matches state "${echo(args.state)}". Its states: ${statesOf(contract.cells).join(', ') || 'none'}; "default" selects the cells with no state.`;
      result.style = style;
    } else result.style = null;
  }
  if ((include.has('summary') || include.has('style')) && contract) source.push(contract.file);
  if (include.has('figma')) {
    if (figma?.entry.file) {
      const nodeId = figma.entry.componentSetId ?? figma.entry.componentId;
      result.figma = {
        name: figma.name,
        nodeId,
        url: nodeId ? figmaUrl(figma.entry.file.url, nodeId) : null,
        assetType: figma.entry.assetType,
        axes: figma.entry.axes,
        note: figma.entry.note,
      };
      source.push(FIGMA_COMPONENTS_MAP);
    } else result.figma = null;
  }
  result.source = source;
  return result;
}

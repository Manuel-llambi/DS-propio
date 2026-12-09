// Rendered to static markup with react-dom/server, so no DOM environment is needed, as in
// Input.test.tsx. This is the check ADR 0012 rule 3 asks for: that Base UI's Field labels the
// <textarea> and marks it invalid and disabled, as it does an <input>. The label association is
// checked as markup — the label's `for` is the textarea's `id` — since there is no DOM to query by
// label. The ref is checked on the element tree the component returns.
import { createRef, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Field } from '../field/Field';
import { TextArea } from './TextArea';
import styles from './TextArea.module.css';

function attributesOf(tag: string, markup: string): Record<string, string> {
  const open = new RegExp(`<${tag}([^>]*)>`).exec(markup);
  if (!open) throw new Error(`no <${tag}>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1]!, m[2] ?? '']),
  );
}

describe('TextArea', () => {
  it('renders a <textarea> with our class, not an <input>', () => {
    const markup = renderToStaticMarkup(<TextArea />);
    expect(markup.startsWith('<textarea')).toBe(true);
    expect(markup).not.toContain('<input');
    expect(attributesOf('textarea', markup).class).toBe(styles.textarea);
  });

  it('passes native textarea attributes through', () => {
    const markup = renderToStaticMarkup(<TextArea rows={3} placeholder="Notes" name="notes" />);
    const textarea = attributesOf('textarea', markup);
    expect(textarea.rows).toBe('3');
    expect(textarea.placeholder).toBe('Notes');
    expect(textarea.name).toBe('notes');
  });

  it('renders defaultValue as the content of the textarea', () => {
    const markup = renderToStaticMarkup(<TextArea defaultValue="Some notes" />);
    expect(markup).toMatch(/<textarea[^>]*>Some notes<\/textarea>/);
  });

  it('is associated with the Field label: the label points at the textarea id', () => {
    const markup = renderToStaticMarkup(
      <Field.Root>
        <Field.Label>Notes</Field.Label>
        <TextArea />
      </Field.Root>,
    );
    const label = attributesOf('label', markup);
    const textarea = attributesOf('textarea', markup);
    expect(textarea.id).toBeTruthy();
    expect(label.for).toBe(textarea.id);
  });

  it('sets data-invalid when the Field is invalid', () => {
    const valid = renderToStaticMarkup(
      <Field.Root>
        <TextArea />
      </Field.Root>,
    );
    expect(attributesOf('textarea', valid)).not.toHaveProperty('data-invalid');

    const invalid = renderToStaticMarkup(
      <Field.Root invalid>
        <TextArea />
      </Field.Root>,
    );
    expect(attributesOf('textarea', invalid)).toHaveProperty('data-invalid');
  });

  it('is disabled, with data-disabled, when the Field is disabled', () => {
    const markup = renderToStaticMarkup(
      <Field.Root disabled>
        <TextArea />
      </Field.Root>,
    );
    const textarea = attributesOf('textarea', markup);
    expect(textarea).toHaveProperty('data-disabled');
    expect(textarea).toHaveProperty('disabled');
  });

  it('takes the name of its Field', () => {
    const markup = renderToStaticMarkup(
      <Field.Root name="notes">
        <TextArea />
      </Field.Root>,
    );
    expect(attributesOf('textarea', markup).name).toBe('notes');
  });

  it('places a string className after ours', () => {
    const markup = renderToStaticMarkup(<TextArea className="theirs" />);
    expect(attributesOf('textarea', markup).class).toBe(`${styles.textarea} theirs`);
  });

  it('calls a className function with the state and places its result after ours', () => {
    const markup = renderToStaticMarkup(
      <TextArea disabled className={(state) => (state.disabled ? 'off' : 'on')} />,
    );
    expect(attributesOf('textarea', markup).class).toBe(`${styles.textarea} off`);
  });

  it('forwards the ref to the Field control that renders the textarea', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const render = (
      TextArea as unknown as { render: (props: object, ref: unknown) => ReactElement }
    ).render;
    const element = render({}, ref) as ReactElement<{ ref?: unknown; render?: unknown }>;
    expect(element.props.ref).toBe(ref);
    expect((element.props.render as ReactElement).type).toBe('textarea');
  });

  it('does not let a render prop replace the textarea', () => {
    const markup = renderToStaticMarkup(<TextArea {...({ render: <input /> } as object)} />);
    expect(markup.startsWith('<textarea')).toBe(true);
  });
});

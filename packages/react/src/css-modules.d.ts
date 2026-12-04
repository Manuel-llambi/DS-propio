// The type of a `*.module.css` import: the scoped class names, keyed by the names in the file. The
// bundler (Vite in Storybook) does the scoping; this declaration only tells TypeScript the shape.
// Under `noUncheckedIndexedAccess` a lookup is `string | undefined`, so a misspelt class name
// reaches `withClassName` as `undefined` and the part renders without our class.
declare module '*.module.css' {
  const classes: { readonly [className: string]: string };
  export default classes;
}

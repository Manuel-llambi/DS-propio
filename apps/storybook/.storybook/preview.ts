import type { Decorator, Preview } from '@storybook/react-vite';
import '@ds/tokens/tokens.css';
import './preview.css';
// The data-attribute prefix and the theme contexts are read from their sources, never restated here.
import config from '../../../ds.config.json';
import resolver from '../../../packages/tokens/tokens/tokens.resolver.json';

const { contexts, default: defaultTheme } = resolver.modifiers.theme;
const themeAttribute = `data-${config.dataPrefix}-theme`;

// ADR 0009, rule 6: the theme attribute goes on the root element, because Base UI renders popups
// in a portal outside the story's container.
const withTheme: Decorator = (Story, context) => {
  document.documentElement.setAttribute(themeAttribute, String(context.globals.theme));
  return Story();
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: Object.keys(contexts),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: defaultTheme },
  decorators: [withTheme],
};

export default preview;

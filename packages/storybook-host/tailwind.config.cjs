// How an app uses the design system's Tailwind preset; here it styles the example screens.
// Preflight stays off so Storybook's own docs pages keep their look.
module.exports = {
  presets: [require('@design-system/tokens/preset')],
  content: { relative: true, files: ['./src/**/*.ts'] },
  corePlugins: { preflight: false },
};

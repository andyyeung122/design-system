// Tailwind v3 builds the one shadow stylesheet every component adopts (src/styles.css → src/generated/styles.ts).
// The host preset maps utilities to the private `--_*` variables, so app tokens win when set.
module.exports = {
  presets: [require('@design-system/tokens/host-preset')],
  content: {
    relative: true,
    files: [
      './src/lib/**/*.ts',
      '!./src/lib/**/*.stories.ts',
      '!./src/lib/**/*.spec.ts',
    ],
  },
  corePlugins: { preflight: false },
};

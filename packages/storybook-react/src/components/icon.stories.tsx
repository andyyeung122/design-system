import { Icon, iconConfig } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';

// Served by this Storybook's staticDirs; a host app sets this to wherever it hosts its icons.
iconConfig.path = '/icons';

const meta = {
  title: 'Components/Icon',
  component: Icon,
  args: { src: 'check', label: 'Approved' },
} satisfies Meta<typeof Icon>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  play: upgraded('ds-icon'),
};

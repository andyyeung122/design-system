import { storybookHost } from './storybook-host.js';

describe('storybookHost', () => {
  it('should work', () => {
    expect(storybookHost()).toEqual('storybook-host');
  });
});

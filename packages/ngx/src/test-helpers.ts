import { TestBed } from '@angular/core/testing';

/**
 * Creates `host` with `template` and waits for the first change detection. The template
 * is set at runtime (JIT) so one host class serves every ds-* tag under test.
 */
export async function mount<T>(host: new () => T, template: string) {
  TestBed.overrideTemplate(host, template);
  const fixture = TestBed.createComponent(host);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

import '@angular/compiler';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';

// Zoneless, the Angular 22 default; fail on unknown properties so a binding typo is caught.
setupTestBed({ errorOnUnknownProperties: true });

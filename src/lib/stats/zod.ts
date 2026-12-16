import { z } from 'zod';

// The site's CSP has no 'unsafe-eval', and zod's check for it (a caught `new Function`) still shows up as a CSP violation
// in the browser, which costs Lighthouse's best practices. Without the JIT, parsing a few envelopes is still quick.
z.config({ jitless: true });

export { z };

// tests/cli-flags.test.mjs — unit and integration tests for lib/cli-flags.mjs
import { pass, fail, run, NODE, ROOT } from './helpers.mjs';
import { join } from 'path';
import { pathToFileURL } from 'url';

console.log('\nlib/cli-flags.mjs — flag validation library');
try {
  const cliFlags = await import(pathToFileURL(join(ROOT, 'lib/cli-flags.mjs')).href);

  // ── Unit tests (validateFlags function) ──────────────────────────

  // Test 1: valid flags only
  const result1 = cliFlags.validateFlags(['--summary'], ['--summary', '--help']);
  if (result1.valid === true && result1.unknownFlags === undefined) {
    pass('validateFlags() accepts valid flags');
  } else {
    fail(`validateFlags() should accept valid flags: ${JSON.stringify(result1)}`);
  }

  // Test 2: no flags
  const result2 = cliFlags.validateFlags([], ['--summary', '--help']);
  if (result2.valid === true && result2.unknownFlags === undefined) {
    pass('validateFlags() accepts empty argv');
  } else {
    fail(`validateFlags() should accept empty argv: ${JSON.stringify(result2)}`);
  }

  // Test 3: unknown single flag
  const result3 = cliFlags.validateFlags(['--no-such-flag'], ['--summary', '--help']);
  if (result3.valid === false && Array.isArray(result3.unknownFlags)
      && result3.unknownFlags.includes('--no-such-flag')
      && typeof result3.error === 'string') {
    pass('validateFlags() rejects unknown flags and lists them');
  } else {
    fail(`validateFlags() should reject unknown flags: ${JSON.stringify(result3)}`);
  }

  // Test 4: mixed valid and unknown flags
  const result4 = cliFlags.validateFlags(['--summary', '--typo'], ['--summary', '--help']);
  if (result4.valid === false && Array.isArray(result4.unknownFlags)
      && result4.unknownFlags.includes('--typo')
      && !result4.unknownFlags.includes('--summary')) {
    pass('validateFlags() identifies only unknown flags in a mixed list');
  } else {
    fail(`validateFlags() should isolate unknown flags: ${JSON.stringify(result4)}`);
  }

  // Test 5: help flag
  const result5 = cliFlags.validateFlags(['--help'], ['--summary', '--help']);
  if (result5.valid === true) {
    pass('validateFlags() accepts --help flag');
  } else {
    fail(`validateFlags() should accept --help: ${JSON.stringify(result5)}`);
  }

  // Test 6: -h short form
  const result6 = cliFlags.validateFlags(['-h'], ['--summary', '--help', '-h']);
  if (result6.valid === true) {
    pass('validateFlags() accepts short flags like -h');
  } else {
    fail(`validateFlags() should accept -h: ${JSON.stringify(result6)}`);
  }

  // Test 7: error message includes valid flags
  const result7 = cliFlags.validateFlags(['--bad'], ['--flag1', '--flag2']);
  if (result7.error && result7.error.includes('--flag1') && result7.error.includes('--flag2')) {
    pass('validateFlags() error message lists valid flags');
  } else {
    fail(`validateFlags() error should list valid flags: ${result7.error}`);
  }

  // Test 8: multiple unknown flags
  const result8 = cliFlags.validateFlags(['--bad1', '--bad2'], ['--good']);
  if (result8.valid === false && result8.unknownFlags.length === 2
      && result8.unknownFlags.includes('--bad1') && result8.unknownFlags.includes('--bad2')) {
    pass('validateFlags() reports multiple unknown flags');
  } else {
    fail(`validateFlags() should report multiple unknowns: ${JSON.stringify(result8)}`);
  }

  // ── Integration tests (stats.mjs CLI behavior) ────────────────────

  // Test 9: stats.mjs --summary still works
  const summaryOut = run(NODE, [join(ROOT, 'stats.mjs'), '--summary']);
  if (summaryOut && summaryOut.includes('Pipeline Stats')) {
    pass('stats.mjs --summary still works (integration)');
  } else {
    fail('stats.mjs --summary should produce output with Pipeline Stats');
  }

  // Test 10: stats.mjs --help still works
  const helpOut = run(NODE, [join(ROOT, 'stats.mjs'), '--help']);
  if (helpOut && helpOut.length > 0) {
    pass('stats.mjs --help produces output (integration)');
  } else {
    fail('stats.mjs --help should produce output');
  }

  // Test 11: stats.mjs with no flags still works
  const noFlagsOut = run(NODE, [join(ROOT, 'stats.mjs')]);
  if (noFlagsOut && noFlagsOut.startsWith('{')) {
    pass('stats.mjs with no flags still produces JSON (integration)');
  } else {
    fail('stats.mjs with no flags should produce JSON output');
  }

  // Test 12: stats.mjs --no-such-flag exits non-zero
  try {
    const { execFileSync } = await import('child_process');
    try {
      execFileSync(NODE, [join(ROOT, 'stats.mjs'), '--no-such-flag'], { cwd: ROOT, encoding: 'utf-8' });
      fail('stats.mjs --no-such-flag should exit non-zero');
    } catch (e) {
      if (e.status !== 0 && e.stderr) {
        const hasError = e.stderr.includes('unrecognized') || e.stderr.includes('unknown');
        if (hasError) {
          pass('stats.mjs --no-such-flag exits non-zero with error message');
        } else {
          fail(`stats.mjs --no-such-flag error message unclear: ${e.stderr}`);
        }
      } else {
        fail(`stats.mjs --no-such-flag exit status: ${e.status}`);
      }
    }
  } catch (e) {
    fail(`Integration test setup failed: ${e.message}`);
  }

  // Test 13: stats.mjs rejects typo flag (--sumary instead of --summary)
  try {
    const { execFileSync } = await import('child_process');
    try {
      execFileSync(NODE, [join(ROOT, 'stats.mjs'), '--sumary'], { cwd: ROOT, encoding: 'utf-8' });
      fail('stats.mjs --sumary (typo) should exit non-zero');
    } catch (e) {
      if (e.status !== 0 && (e.stderr.includes('--sumary') || e.stderr.includes('unrecognized'))) {
        pass('stats.mjs rejects mistyped flags like --sumary');
      } else {
        fail(`stats.mjs --sumary error unclear: ${e.stderr || e.message}`);
      }
    }
  } catch (e) {
    fail(`Typo test setup failed: ${e.message}`);
  }

} catch (e) {
  fail(`cli-flags tests crashed: ${e.message}`);
}

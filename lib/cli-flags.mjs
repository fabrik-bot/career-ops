/**
 * lib/cli-flags.mjs — Centralized flag validation for CLI tools.
 *
 * Detects unknown flags early and reports them with a helpful error message
 * listing valid alternatives. Used by stats.mjs and other CLI utilities to
 * prevent silent bugs when users mistype flag names.
 */

/**
 * Validate process argv against a set of known flags.
 *
 * @param {string[]} argv - Process argv slice (e.g., process.argv.slice(2))
 * @param {string[]|Set<string>} knownFlags - Valid flag names (e.g., ['--summary', '--help'])
 * @returns {{valid: boolean, unknownFlags?: string[], error?: string}}
 *   - valid: true if all flags are known
 *   - unknownFlags: array of unknown flag names (only when valid=false)
 *   - error: human-readable error message (only when valid=false)
 */
export function validateFlags(argv, knownFlags) {
  const flagSet = new Set(
    Array.isArray(knownFlags) ? knownFlags : [...knownFlags]
  );

  const unknownFlags = argv.filter(arg => arg.startsWith('-') && !flagSet.has(arg));

  if (unknownFlags.length === 0) {
    return { valid: true };
  }

  const flagList = [...flagSet].sort().join(', ');
  const unknownList = unknownFlags.join(', ');
  const error = `Error: unrecognized flag(s): ${unknownList}. Valid flags: ${flagList}`;

  return {
    valid: false,
    unknownFlags,
    error,
  };
}

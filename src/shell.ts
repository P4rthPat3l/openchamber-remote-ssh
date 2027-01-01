/** Private OSC the shell uses to report its working folder. */
export const CWD_OSC = 697;

/** Quotes and backslashes stand outside the single quotes, because fish reads a backslash inside them as an escape. */
export const quoteShellWord = (value: string) => `'${value.replace(/['\\]/g, "'\\$&'")}'`;

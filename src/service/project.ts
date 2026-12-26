import { realpath } from 'node:fs/promises';
import { runCommand } from './command.ts';

const projects = new Map<string, Promise<string | null>>();

// Without a project, OpenChamber gives each chat a folder of its own. A server saved for one would show in no other chat.
const CHAT_FOLDER = /\/chats\/\d{4}-\d\d-\d\d\/session-[^/]+$/;

async function find(directory: string): Promise<string | null> {
  if (CHAT_FOLDER.test(directory)) return null;
  try {
    return (await runCommand('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: directory, timeout: 3000 })).trim();
  } catch {
    // Not a repository, or no Git.
    return realpath(directory).catch(() => directory);
  }
}

/** What a server of This project belongs to: the repository with all its worktrees, or the plain folder. A chat without a project has none. */
export function projectOf(directory: string): Promise<string | null> {
  const known = projects.get(directory) ?? find(directory);
  projects.set(directory, known);
  return known;
}

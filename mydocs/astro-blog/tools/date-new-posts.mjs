#!/usr/bin/env node
// Date staged posts; respect GIT_INDEX_FILE used by git commit --only.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const root = git('rev-parse', '--show-toplevel').trim();
const prefix = 'mydocs/astro-blog/src/content/posts/';
const getPaths = filter => git('diff', '--cached', '--name-only', `--diff-filter=${filter}`, '-z', '--', prefix)
  .split('\0').filter(path => path.startsWith(prefix) && /\.(md|mdx)$/i.test(path));
const paths = [...getPaths('A').map(path => ({path, isNew: true})), ...getPaths('M').map(path => ({path, isNew: false}))];
const renames = git('diff', '--cached', '--name-status', '--diff-filter=R', '-z', '--', prefix).split('\0');
for (let i = 0; i + 2 < renames.length; i += 3) {
  const [status, , path] = renames.slice(i, i + 3);
  if (status !== 'R100' && path.startsWith(prefix) && /\.(md|mdx)$/i.test(path)) paths.push({path, isNew: false});
}
const timestamp = new Date().toISOString();
const edits = [];
try {
  for (const {path, isNew} of paths) {
    const file = join(root, path);
    const working = readFileSync(file);
    const stagedHash = git('rev-parse', `:${path}`).trim();
    const workingHash = git('hash-object', `--path=${path}`, '--', file).trim();
    if (stagedHash !== workingHash) throw new Error(`${path}: working file differs from the staged version; stage all changes before committing.`);
    const text = working.toString('utf8');
    const match = /^(\uFEFF?---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/.exec(text);
    if (!match) throw new Error(`${path}: missing YAML frontmatter.`);
    const newline = match[1].includes('\r\n') ? '\r\n' : '\n';
    const field = /^pubDatetime[ \t]*:[^\r\n]*/gm;
    const found = [...match[2].matchAll(field)];
    if (found.length > 1) throw new Error(`${path}: multiple pubDatetime fields.`);
    if (!isNew && !found.length) throw new Error(`${path}: existing post is missing pubDatetime.`);
    const modifiedField = /^modDatetime[ \t]*:[^\r\n]*/gm;
    if ([...match[2].matchAll(modifiedField)].length > 1) throw new Error(`${path}: multiple modDatetime fields.`);
    let body = match[2];
    if (isNew) {
      body = found.length ? body.replace(field, `pubDatetime: ${timestamp}`) : `${body}${newline}pubDatetime: ${timestamp}`;
      body = body.replace(/^modDatetime[ \t]*:[^\r\n]*(?:\r?\n|$)/gm, '').replace(/\r?\nmodDatetime[ \t]*:[^\r\n]*$/gm, '');
    } else {
      body = modifiedField.test(body) ? body.replace(modifiedField, `modDatetime: ${timestamp}`) : `${body}${newline}modDatetime: ${timestamp}`;
    }
    edits.push({ path, file, isNew, content: match[1] + body + match[3] + text.slice(match[0].length) });
  }
  for (const edit of edits) writeFileSync(edit.file, edit.content, 'utf8');
  if (edits.length) execFileSync('git', ['add', '--', ...edits.map(edit => edit.path)], { cwd: root, stdio: 'inherit' });
  for (const edit of edits) console.log(`Set ${edit.isNew ? 'publication' : 'update'} time for ${edit.path}: ${timestamp}`);
} catch (error) {
  console.error(`Automatic post dating failed: ${error.message}`);
  process.exit(1);
}

// Lints src/js the way the page runs it: every file in name order inside ONE `{ ... }` block (tools/build.mjs), so a
// reference across files resolves as it does in the browser. Run: npm run lint (exits with an error on any finding).
// Checks:
//   t-shadowed            a call t('key') where `t` is a local (a time, a button, a twist), not the translator: «t is not a function»
//   no-use-before-define  a top-level statement touching a const/let of a later file (or later in its own file): a TDZ crash at load
//   no-undef              a name declared nowhere: a typo or a function that was renamed
import { ESLint } from 'eslint';
import globals from 'globals';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src/js');
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.js'))
  .sort();

// the bundle, and where each file starts in it, to name the file and line of a finding
let text = '{\n';
const starts = [];
for (const f of files) {
  starts.push([text.split('\n').length, f]);
  text += readFileSync(join(dir, f), 'utf8') + '\n';
}
text += '}\n';
const where = (line) => {
  let at = starts[0];
  for (const s of starts) if (s[0] <= line) at = s;
  return `src/js/${at[1]}:${line - at[0] + 1}`;
};

const tShadowed = {
  meta: { type: 'problem', messages: { local: "t('…') calls a local `t` declared at {{line}}, not the translator" } },
  create(context) {
    return {
      'CallExpression[callee.type="Identifier"][callee.name="t"]'(node) {
        const scope = context.sourceCode.getScope(node);
        let s = scope,
          v = null;
        while (s && !v) {
          v = s.set.get('t');
          s = s.upper;
        }
        // the translator is declared at the top of the bundle's block; anything deeper is a local
        if (v && v.scope.block.type !== 'BlockStatement') {
          const def = v.defs[0];
          context.report({ node, messageId: 'local', data: { line: where(def.name.loc.start.line) } });
        } else if (v && v.scope.upper && v.scope.upper.type !== 'global') {
          const def = v.defs[0];
          context.report({ node, messageId: 'local', data: { line: where(def.name.loc.start.line) } });
        }
      },
    };
  },
};

const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ['**/*.js'],
      languageOptions: {
        ecmaVersion: 2021, // iOS 15 Safari's syntax
        sourceType: 'script',
        globals: { ...globals.browser },
      },
      plugins: { kus: { rules: { 't-shadowed': tShadowed } } },
      rules: {
        'kus/t-shadowed': 'error',
        'no-use-before-define': ['error', { functions: false, classes: false, variables: false }],
        'no-undef': 'error',
      },
    },
  ],
});
const [res] = await eslint.lintText(text, { filePath: join(root, 'bundle.js') });
for (const m of res.messages) console.log(`${where(m.line)}  ${m.ruleId || 'parse'}  ${m.message}`);
console.log(res.messages.length ? `\n${res.messages.length} problem(s)` : `lint: ${files.length} files clean`);
process.exit(res.messages.length ? 1 : 0);

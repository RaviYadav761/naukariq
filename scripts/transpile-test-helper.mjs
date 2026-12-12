// Node 20 compatible - Vercel pe Node 20 chalta hai.
import fs from 'node:fs';
import ts from 'typescript';
const source = fs.readFileSync(new URL('../lib/github.ts', import.meta.url), 'utf8');
const { outputText, diagnostics = [] } = ts.transpileModule(source, {
  fileName: 'lib/github.ts',
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: true },
  reportDiagnostics: true,
});
const errors = diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error);
if (errors.length) throw new Error(ts.formatDiagnostics(errors, {
  getCurrentDirectory: () => process.cwd(), getCanonicalFileName: (f) => f, getNewLine: () => '\n',
}));
fs.writeFileSync(new URL('../lib/github-test.mjs', import.meta.url), outputText);

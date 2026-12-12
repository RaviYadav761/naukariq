// Node 20 compatible - Vercel pe Node 20 chalta hai.
// Strip TypeScript annotations from the shared data module before the static postbuild reads it.
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../lib/data.ts', import.meta.url), 'utf8');
const { outputText, diagnostics = [] } = ts.transpileModule(source, {
  fileName: 'lib/data.ts',
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    verbatimModuleSyntax: true,
  },
  reportDiagnostics: true,
});
const errors = diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error);
if (errors.length) {
  throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
    getCurrentDirectory: () => process.cwd(),
    getCanonicalFileName: (f) => f,
    getNewLine: () => '\n',
  }));
}
fs.writeFileSync(new URL('../lib/data.runtime.mjs', import.meta.url), outputText);
console.log('Transpiled lib/data.ts for Node 20 postbuild.');

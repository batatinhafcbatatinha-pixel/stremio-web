// Copyright (C) 2017-2026 Smart code 203358507

// Lets jest load the TypeScript sources (types are only stripped).
const ts = require('typescript');

module.exports = {
    process(source, filename) {
        const { outputText } = ts.transpileModule(source, {
            fileName: filename,
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true },
        });
        return { code: outputText };
    },
};

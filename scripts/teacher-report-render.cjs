const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

module.exports = function verifyTeacherReport(report) {
  const filename = path.resolve(__dirname, '../src/components/classes/TeacherHistoryView.tsx');
  const localRequire = createRequire(filename);
  const componentModule = { exports: {} };
  let width = 400, fontScale = 1;
  const element = tag => ({ children, accessibilityLabel }) => React.createElement(tag, { 'aria-label': accessibilityLabel }, children);
  const replacements = {
    'react-native': { StyleSheet: { create: value => value }, Text: element('span'), View: element('div'),
      useWindowDimensions: () => ({ width, fontScale }) },
    '../../classes/useClassRequests': { useClassQuery: () => ({ data: report, loading: false, error: '', refresh: async () => {} }) },
    './TeacherDetailLayout': { TeacherDetailLayout: ({ children }) => React.createElement(React.Fragment, null, children) },
    './ClassRequestStatus': { ClassRequestStatus: () => null },
    './ClassDialog': { ClassButton: element('button') },
  };
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText;
  vm.runInNewContext(source, { module: componentModule, exports: componentModule.exports,
    require: name => name in replacements ? replacements[name] : localRequire(name) }, { filename });
  const { TeacherHistoryView } = componentModule.exports;
  for (const dimensions of [[400, 1], [1200, 1], [1200, 2]]) {
    [width, fontScale] = dimensions;
    const html = renderToStaticMarkup(React.createElement(TeacherHistoryView, { accountId: 'fixture-teacher',
      classroom: { id: report.classId, className: report.className, studentCount: 1,
        createdAt: '2026-12-01T00:00:00Z' }, onBack() {}, onHome() {} }));
    const text = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const student = report.students[0];
    assert.ok(html.includes(`${student.username}, Saya: 2`), 'Most-used chart must use the returned top label/frequency');
    assert.ok(html.includes(`${student.username}, Total penggunaan kata: 5`), 'Total chart must use the returned total');
    assert.ok(text.includes('5 penggunaan kata dari 2 kalimat tercatat.'), 'Student totals disagree with the API');
    assert.ok(text.includes('1 Saya 2 2 minum 2 3 mau 1'), 'Ranked table disagrees with server frequencies');
    assert.ok(text.includes('Setiap kemunculan kartu dalam kalimat tercatat dihitung satu penggunaan kata.'));
    assert.ok(!text.includes('Jumlah Kalimat'), 'The word-frequency chart must not claim to count sentences');
  }
  return 3;
};

// 헤드리스 로더(세제 · 위험 시험용): index.html 순서대로 엔진 파일을 불러온다. skip에 든 파일은 빼고 불러온다(도입 전 엔진과 비교할 때).
const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = function (skip) {
  const root = path.resolve(__dirname, '../../..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]).filter(f => !/\/ui-|icons|notices|daily|onboard|share/.test(f) && !(skip || []).some(s => f.endsWith('/' + s + '.js')));
  const ctx = { console, Math, Date, JSON, Intl, setTimeout, clearTimeout }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  return ctx.MM;
};

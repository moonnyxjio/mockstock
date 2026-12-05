/* 테스트용: 화면(ui-*) 없이 게임 엔진 파일만 index.html 순서대로 불러온다. 엔진은 DOM을 쓰지 않는다. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
module.exports = function loadEngine() {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const files = html.match(/js\/[a-z0-9-]+\.js/g).filter(f => !/^js\/(ui-|icons|notices|onboard|daily|share)/.test(f));
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx.MM;
};
module.exports.ROOT = ROOT;

/* PORTFOLIO › 위험 분석 회귀 시험 (8.7.7)
   신규 상장(ipo) 종목 — 내 회사 · 세계 NPC 회사의 상장 주식 — 을 보유하면 MM.shock이 ETF 표에서 종목을 찾다 오류를 냈고,
   그 오류로 포트폴리오 화면 전체가 열리지 않았다(Jane 플레이 2026-12-08). */
const test = require('node:test'), assert = require('node:assert');
const MM = require('./load-engine')();

test('스트레스 테스트: 신규 상장(ipo) 종목도 모든 시나리오에서 유한한 값', () => {
  const G = MM.newGame({ seed: 11, camp: 'free', diff: 'normal' }), M = G.M, last = M.assets[M.stocks[0]].last;
  M.assets.TIPO = { sym: 'TIPO', cls: 'ipo', ko: '시험상장', d0: M.day, o: [last], h: [last], l: [last], c: [last], v: [1], last, active: true, cid: 1 };
  for (const k of Object.keys(MM.SCEN)) {
    const e = MM.shock(M, 'TIPO', MM.SCEN[k]); assert.ok(Number.isFinite(e) && e >= -0.95, k + ' → ' + e);
  }
  const rate = { dy: 0, dr: 1, oil: 0, sent: 0, fx: Math.exp(-0.035) - 1, gold: -0.024, hy: 0, crypto: -0.08 };
  assert.ok(Number.isFinite(MM.shock(M, 'TIPO', rate)));
});

test('스트레스 테스트: 기존 자산 전부(주식 · 채권 · 외환 · 원자재 · 가상자산 · ETF) 계속 계산됨', () => {
  const G = MM.newGame({ seed: 12, camp: 'free', diff: 'normal' }), M = G.M;
  for (const s of M.order) for (const k of Object.keys(MM.SCEN)) assert.ok(Number.isFinite(MM.shock(M, s, MM.SCEN[k])), s + ' ' + k);
});

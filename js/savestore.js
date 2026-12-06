/* MARKET MASTERS — 대용량 저장소 (IndexedDB) · SAVE SYSTEM 5단계 · PERFORMANCE 세션(2026-12-06)
   왜: 브라우저 localStorage는 약 500만 자까지라 100년 넘게 크게 키운 판(압축해도 553만 자)의 자동 저장이 실패했다.
   무엇: 같은 저장 문자열(MM.serialize 결과 · 형식 그대로)을 IndexedDB에 압축 없이 쓴다. 저장 형식 · 내보내기 · 불러오기는 바뀌지 않는다.
   칸(slot): main(최신 정상) · prev(직전 정상 — main이 바뀔 때마다 한 칸씩 밀림) · bak(10분마다 main 복사) · undo(복원 직전 상태) · rescue(읽지 못한 원본)
   지키는 것
   - 커밋은 한 트랜잭션: 지금 main을 prev로 옮기고 새 기록을 main에 쓴다. 트랜잭션이 실패하면 아무것도 바뀌지 않는다 → 직전 정상본 보존.
   - 오래된 요청이 최신을 덮지 않는다: 기록마다 seq(시각 기반 · 탭 안에서 늘 증가). main의 seq가 더 크면 쓰지 않는다(stale).
   - 기록마다 길이 · 검사값(h)을 둔다. 읽을 때 다르면 손상으로 보고 prev → bak 순으로 내려간다(원본은 rescue에 보관).
   - 용량을 무제한으로 가정하지 않는다: 실패(QuotaExceeded 등)는 그대로 알리고, navigator.storage.estimate()로 남은 공간을 보여 준다.
   - DOM에 기대지 않는다(엔진 시험에서 불러도 IndexedDB가 없으면 조용히 쓸 수 없음으로 답한다). */
(function (root) {
  const MM = (root.MM = root.MM || {});
  const DB = 'market-masters', STORE = 'saves', VER = 1;
  const idb = () => { try { return root.indexedDB || null; } catch (e) { return null; } };
  let dbp = null, seq0 = 0;
  /* 검사값: 길이 + 앞 · 뒤 4KB + 4,093자마다 한 글자의 FNV-1a — 16MB에서 1ms 안쪽. 잘림 · 빈 칸 · 다른 판으로 바뀜을 잡는다(내용 검증은 불러오기의 JSON · 시장 확인이 한다) */
  const check = s => { let h = 2166136261 >>> 0; const n = s.length, step = 4093, mix = c => { h ^= c; h = Math.imul(h, 16777619) >>> 0; };
    for (let i = 0; i < Math.min(n, 4096); i++) mix(s.charCodeAt(i)); for (let i = 4096; i < n - 4096; i += step) mix(s.charCodeAt(i)); for (let i = Math.max(4096, n - 4096); i < n; i++) mix(s.charCodeAt(i)); return n.toString(36) + '.' + h.toString(36); };
  const open = () => {
    if (dbp) return dbp; const I = idb(); if (!I) return (dbp = Promise.resolve(null));
    dbp = new Promise(res => { let r; try { r = I.open(DB, VER); } catch (e) { return res(null); }
      r.onupgradeneeded = () => { try { r.result.createObjectStore(STORE); } catch (e) { } };
      r.onsuccess = () => { const db = r.result; db.onversionchange = () => { try { db.close(); } catch (e) { } dbp = null; }; res(db); };
      r.onerror = () => res(null); r.onblocked = () => res(null); });
    return dbp;
  };
  const tx = (db, mode, fn) => new Promise((res, rej) => { let t, out; try { t = db.transaction(STORE, mode); } catch (e) { return rej(e); } const st = t.objectStore(STORE);
    t.oncomplete = () => res(out); t.onabort = () => rej(t.error || new Error('저장 트랜잭션이 취소됨')); t.onerror = () => { };
    try { fn(st, v => (out = v), t); } catch (e) { try { t.abort(); } catch (e2) { } rej(e); } });
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const reason = e => { const n = (e && e.name) || ''; return n === 'QuotaExceededError' || /quota/i.test(String(e && e.message)) ? 'quota' : n === 'InvalidStateError' || n === 'SecurityError' ? 'denied' : n === 'AbortError' ? 'abort' : 'error'; };

  const S = MM.SaveStore = {
    check,
    /* 이 탭에서 시각 기반으로 늘 증가하는 번호 */
    nextSeq() { const t = Date.now() * 1000; seq0 = Math.max(seq0 + 1, t); return seq0; },
    async available() { return !!(await open()); },
    async get(key, slot) { const db = await open(); if (!db) return null; return tx(db, 'readonly', (st, put) => { req(st.get(key + ':' + slot)).then(put); }).catch(() => null); },
    /* 읽고 검사: 길이 · 검사값이 맞을 때만 돌려준다 */
    async read(key, slot) { const r = await S.get(key, slot); if (!r || typeof r.data !== 'string') return null; const ok = r.data.length === r.len && (!r.h || check(r.data) === r.h); return Object.assign({}, r, { ok }); },
    /* 커밋: main → prev, 새 기록 → main (한 트랜잭션). 돌려줌 { ok, stale, reason } */
    async commit(key, data, meta) {
      const db = await open(); if (!db) return { ok: false, reason: 'unavailable' };
      const rec = Object.assign({ data, len: data.length, h: check(data), at: Date.now(), seq: S.nextSeq() }, meta || {}); let stale = false;
      let inner = null;                                                            // 트랜잭션 안 콜백에서 난 오류(예: 공간 부족) — 원인을 그대로 알리고 트랜잭션은 취소
      try { await tx(db, 'readwrite', (st, put, t) => { const g = st.get(key + ':main'); g.onsuccess = () => { try { const cur = g.result; if (cur && cur.seq > rec.seq) { stale = true; return; } if (cur) st.put(cur, key + ':prev'); st.put(rec, key + ':main'); } catch (e) { inner = e; try { t.abort(); } catch (e2) { } } }; }); }
      catch (e) { const x = inner || e; return { ok: false, reason: reason(x), err: String((x && x.message) || x) }; }
      if (inner) return { ok: false, reason: reason(inner), err: String(inner.message || inner) };
      return stale ? { ok: false, stale: true, reason: 'stale' } : { ok: true, rec: { at: rec.at, seq: rec.seq, len: rec.len, day: rec.day } };
    },
    async put(key, slot, data, meta) { const db = await open(); if (!db) return { ok: false, reason: 'unavailable' }; const rec = Object.assign({ data, len: data.length, h: check(data), at: Date.now(), seq: S.nextSeq() }, meta || {});
      try { await tx(db, 'readwrite', st => st.put(rec, key + ':' + slot)); return { ok: true }; } catch (e) { return { ok: false, reason: reason(e), err: String((e && e.message) || e) }; } },
    /* main을 bak으로 복사(같은 트랜잭션 안에서 읽고 씀) */
    async backup(key) { const db = await open(); if (!db) return { ok: false }; try { await tx(db, 'readwrite', st => { const g = st.get(key + ':main'); g.onsuccess = () => { if (g.result) st.put(g.result, key + ':bak'); }; }); return { ok: true }; } catch (e) { return { ok: false, reason: reason(e) }; } },
    async del(key, slot) { const db = await open(); if (!db) return false; try { await tx(db, 'readwrite', st => st.delete(key + ':' + slot)); return true; } catch (e) { return false; } },
    /* 칸 목록(데이터 없이): 복구 화면용 */
    async list(key) { const out = {}; for (const s of ['main', 'prev', 'bak', 'undo', 'rescue']) { const r = await S.get(key, s); if (r) out[s] = { at: r.at, day: r.day, len: r.len, seq: r.seq, ok: r.data && r.data.length === r.len && (!r.h || check(r.data) === r.h) }; } return out; },
    async estimate() { try { const e = await navigator.storage.estimate(); return { usage: e.usage, quota: e.quota }; } catch (e) { return null; } },
    /* 열린 연결을 닫는다(시험 · 저장소 지우기 전에) */
    async close() { const db = dbp ? await dbp : null; dbp = null; try { db && db.close(); } catch (e) { } },
    _reset() { dbp = null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

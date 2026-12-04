/* MARKET MASTERS — 저장 압축 (DOM 비의존, 외부 코드 없음).
   긴 게임의 저장(40년 ≈ 5MB)이 브라우저 저장소 한도(약 5MB)를 넘어 저장이 멈추던 문제를 막는다.
   형식: 'MMZ1' + 원문 길이(36진수) + ':' + LZW 부호를 15비트씩 묶어 U+0020~U+801F 문자로 쓴 문자열.
   대리 쌍(서로게이트) 범위를 쓰지 않아 localStorage·복사·붙여넣기에 안전하다.
   JSON 문자열 안의 한글 등은 압축 전에 \uXXXX 로 바꾼다 — JSON.parse 결과는 같다.
   옛 저장(평문 JSON)은 그대로 읽힌다: MM.unpack 은 'MMZ1'로 시작하지 않으면 손대지 않는다. */
(function (root) {
  const MM = (root.MM = root.MM || {});
  const TAG = 'MMZ1', OFF = 32, END = 256, FIRST = 257, MAXC = 65535;
  const width = next => Math.max(9, 32 - Math.clz32(next - 1));      // 지금까지 나올 수 있는 가장 큰 부호를 담는 비트 수
  MM.SAVE_TAG = TAG;
  MM.pack = function (json) {
    const str = String(json).replace(/[\u0080-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
    const dict = new Map(), out = []; let next = FIRST, w = -1, acc = 0, nb = 0;           // 사전 키 = 앞 부호 × 65536 + 다음 글자 (숫자 키라 빠르다)
    const emit = code => { const b = width(next); acc = (acc * (1 << b)) + code; nb += b; while (nb >= 15) { nb -= 15; const v = Math.floor(acc / 2 ** nb) & 0x7fff; out.push(v + OFF); acc -= v * 2 ** nb; } };
    for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); if (w < 0) { w = ch; continue; } const k = w * 65536 + ch, hit = dict.get(k); if (hit !== undefined) { w = hit; continue; } emit(w); if (next < MAXC) dict.set(k, next); next = Math.min(MAXC, next + 1); w = ch; }
    if (w >= 0) { emit(w); next = Math.min(MAXC, next + 1); }
    emit(END); if (nb > 0) out.push(((acc * 2 ** (15 - nb)) & 0x7fff) + OFF);
    let body = ''; for (let i = 0; i < out.length; i += 8192) body += String.fromCharCode.apply(null, out.slice(i, i + 8192));
    return TAG + str.length.toString(36) + ':' + body;
  };
  MM.unpack = function (s) {
    if (typeof s !== 'string' || s.slice(0, 4) !== TAG) return s;
    const c = s.indexOf(':'), n = parseInt(s.slice(4, c), 36), src = s.slice(c + 1); let pos = 0, acc = 0, nb = 0, next = FIRST, first = true;
    const read = () => { const b = width(first ? next : Math.min(MAXC, next + 1)); while (nb < b) { if (pos >= src.length) throw new Error('저장 압축 데이터가 잘렸습니다.'); acc = acc * 32768 + (src.charCodeAt(pos++) - OFF); nb += 15; } nb -= b; const v = Math.floor(acc / 2 ** nb); acc -= v * 2 ** nb; return v; };
    const dict = [], out = []; let w = null;
    for (;;) {
      const k = read(); if (k === END) break;
      let e; if (k < 256) e = String.fromCharCode(k); else if (dict[k] != null) e = dict[k]; else if (k === next && w != null) e = w + w[0]; else throw new Error('저장 압축 데이터가 손상됐습니다.');
      out.push(e); if (w != null) { if (next < MAXC) dict[next] = w + e[0]; next = Math.min(MAXC, next + 1); } w = e; first = false;
    }
    const r = out.join(''); if (r.length !== n) throw new Error('저장 압축 데이터의 길이가 맞지 않습니다.'); return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);

'use strict';
/* 2つのページで共有する部品：数字列の入力、できたロゴの枠、読み方と書き出し、対応図からの強調 */
(function () {
  const { logoSVG, legendBlock, mappingBlock, sheetSVG, clean, esc, group } = MN;
  const DEF = ['083668131698', '640367057080'];
  const SAMPLES = ['314159265358', '271828182845', '141421356237', '907214365580', '502871369451', '119922883344'];
  const $ = s => document.querySelector(s);

  /* ── 書き出し ── */
  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const saveSVG = (svg, name) => save(new Blob([svg], { type: 'image/svg+xml' }), name);
  function savePNG(svg, w, h, name) {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, w, h);
      x.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob(b => save(b, name), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); $('#warn').textContent = 'PNG の書き出しに失敗しました。SVG で書き出してください。'; };
    img.src = url;
  }

  /* ── 数字列の入力。S.A・S.B を更新し、12桁そろったら onChange を呼ぶ ── */
  function initNums(S, onChange) {
    const inA = $('#numA'), inB = $('#numB'), warn = $('#warn');
    function read() {
      const vals = [inA, inB].map(el => {
        const v = el.value.replace(/\D/g, '').slice(0, 12);
        if (v !== el.value) el.value = v;
        el.classList.toggle('bad', v.length !== 12);
        return v;
      });
      if (vals.every(v => v.length === 12)) { warn.textContent = ''; S.A = vals[0]; S.B = vals[1]; onChange(); }
      else warn.textContent = '数字列は12桁で入力してください。';
    }
    const set = (a, b) => { inA.value = a; inB.value = b; read(); };
    const rand = () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('');
    inA.addEventListener('input', read);
    inB.addEventListener('input', read);
    $('#btnRandom').addEventListener('click', () => set(rand(), rand()));
    $('#btnReset').addEventListener('click', () => set(DEF[0], DEF[1]));
    set(DEF[0], DEF[1]);
  }

  /* ── できたロゴ(選択肢の横に常に見せる枠) ── */
  const sheetOf = (r, S) => sheetSVG({ rule: r, A: S.A, B: S.B, title: S.title, sid: S.sid, name: S.name });
  function stageHTML(r, S) {
    const logo = dg => `<div class="logo">${logoSVG(r, dg)}<p class="digits">${group(dg)}</p></div>`;
    return `<p class="stage-label">できたロゴ</p>
      <div class="logos">${logo(S.A)}${logo(S.B)}</div>
      <div class="stage-info"><span class="cat">${r.cat}</span><h2>${r.name}</h2><p>${r.sum}</p></div>
      <div class="thumbs"><div class="t">${logoSVG(r, S.A)}</div><div class="t">${logoSVG(r, S.B)}</div><p>一辺 30mm に縮小した見本。小さくしても2つを見分けられるかを確かめます。</p></div>`;
  }
  function renderStage(r, S) {
    const el = $('#stage');
    el.hidden = !r;
    el.innerHTML = r ? stageHTML(r, S) : '';
  }

  /* ── ルールの詳細：読み方と書き出し。o.n は見出しの番号、o.back は一覧へ戻るボタン ── */
  function detailHTML(r, S, o) {
    o = o || {};
    const lg = legendBlock(r, 150), mp = mappingBlock(r, S.A, S.B, 6);
    const h = (i, t) => `<h2 class="step-h">${o.n ? `<span class="no">${o.n[i]}</span>` : ''}${t}</h2>`;
    const dl = key => `<div class="dl"><span>ロゴ ${key}<small>${group(S[key])}</small></span><button type="button" data-dl="svg" data-key="${key}">SVG</button><button type="button" data-dl="png" data-key="${key}">PNG</button></div>`;
    return `
      ${o.back ? '<button type="button" class="back" data-back>← 一覧へ戻る</button>' : ''}
      <section class="panel legend">
        ${h(0, 'このロゴの読み方')}
        <p class="lead">どの桁が、ロゴのどの部分になっているかを示します。下の図の桁や項目に触れると、ロゴの該当する部分だけが残ります。</p>
        <button type="button" class="primary" data-play>読み方を見る(1桁目から順に)</button>
        <h3>数字と表現の対応</h3>
        <svg id="mapSvg" viewBox="-1 0 152 ${mp.h}" role="img" aria-label="${r.map.map(([p, v, l]) => p.join('・') + '桁目は' + v + '：' + l).join('、')}">${mp.inner}</svg>
        <h3>凡例(数字 0〜9 がどう変わるか)</h3>
        <svg viewBox="-1 0 152 ${lg.h}" role="img" aria-label="数字と造形の対応">${lg.inner}</svg>
        <h3>つくり方の手順</h3>
        <ol class="steps">${r.steps.map(t => `<li>${t}</li>`).join('')}</ol>
        <h3>ほかの数字列での例</h3>
        <div class="vars">${SAMPLES.map(n => `<figure>${logoSVG(r, n)}<figcaption>${n}</figcaption></figure>`).join('')}</div>
      </section>
      <section class="panel">
        ${h(1, '書き出す')}
        <p class="lead">ロゴを1点ずつ画像にするか、提出用の A3 シートにまとめます。</p>
        <div class="dls">${dl('A')}${dl('B')}</div>
        <details class="sheet"${S.sheetOpen ? ' open' : ''}>
          <summary>提出用に A3 シートにまとめる</summary>
          <p class="lead">ロゴ2点、数字列、縮小見本、手順、凡例を、A3 横の1枚にまとめます。</p>
          <div class="sheet-form">
            <label>タイトル<input id="fTitle" value="${esc(S.title)}" placeholder="${r.name}"></label>
            <label>学生番号<input id="fSid" value="${esc(S.sid)}" placeholder="12345678"></label>
            <label>氏名<input id="fName" value="${esc(S.name)}" placeholder="氏名"></label>
            <button type="button" data-sheet="svg">SVG</button>
            <button type="button" data-sheet="png">PNG</button>
            <button type="button" class="primary" data-sheet="print">印刷</button>
          </div>
          <div class="sheet-box" id="sheetBox">${sheetOf(r, S)}</div>
        </details>
      </section>`;
  }

  /* ── 詳細表示の中の操作。getRule() は表示中のルール(なければ null) ── */
  function bind(root, getRule, S) {
    // 対応図 → ロゴの強調。pos は桁番号(文字列)の配列、null で解除
    function highlight(pos) {
      document.querySelectorAll('.logos').forEach(box => {
        box.classList.toggle('hl', !!pos);
        box.querySelectorAll('[data-d]').forEach(el => {
          el.classList.toggle('on', !!pos && el.dataset.d.split(' ').some(n => pos.includes(n)));
        });
      });
      const key = pos ? pos.join(' ') : null;
      root.querySelectorAll('.hit').forEach(el => el.classList.toggle('now', el.dataset.pos === key));
    }
    let pinned = null, timer = null, playBtn = null;
    function stop() {
      if (!timer) return;
      clearInterval(timer); timer = null;
      if (playBtn && playBtn.isConnected) playBtn.textContent = '読み方を見る(1桁目から順に)';
      highlight(pinned);
    }
    function play(btn) {
      let i = 0;
      pinned = null; playBtn = btn;
      btn.textContent = '止める';
      const tick = () => { if (!btn.isConnected || ++i > 12) return stop(); highlight([String(i)]); };
      tick();
      timer = setInterval(tick, 800);
    }

    root.addEventListener('click', e => {
      const hit = e.target.closest('.hit');
      if (hit) {   // タップでも使えるよう、押した桁や項目を強調したままにする。もう一度押すと解除
        stop();
        const pos = hit.dataset.pos.split(' ');
        pinned = hit.classList.contains('now') && pinned && pinned.join(' ') === hit.dataset.pos ? null : pos;
        return highlight(pinned);
      }
      const b = e.target.closest('button'), r = getRule();
      if (!b || !r) return;
      if ('play' in b.dataset) return timer ? stop() : play(b);
      stop();
      if (b.dataset.dl) {
        const dg = S[b.dataset.key], svg = clean(logoSVG(r, dg, 2000)), name = `${r.id}_${dg}`;
        b.dataset.dl === 'svg' ? saveSVG(svg, name + '.svg') : savePNG(svg, 2000, 2000, name + '.png');
      } else if (b.dataset.sheet) {
        const svg = sheetOf(r, S), name = `${r.id}_A3`;
        if (b.dataset.sheet === 'svg') saveSVG(svg, name + '.svg');
        else if (b.dataset.sheet === 'png') savePNG(svg, 4961, 3508, name + '.png');
        else { $('#printArea').innerHTML = svg; window.print(); }
      }
    });
    root.addEventListener('toggle', e => { if (e.target.matches('details.sheet')) S.sheetOpen = e.target.open; }, true);
    root.addEventListener('input', e => {
      const k = { fTitle: 'title', fSid: 'sid', fName: 'name' }[e.target.id], r = getRule();
      if (!k || !r) return;
      S[k] = e.target.value;
      $('#sheetBox').innerHTML = sheetOf(r, S);
    });

    const posOf = e => { const t = e.target.closest && e.target.closest('.hit'); return t ? t.dataset.pos.split(' ') : null; };
    const over = e => { const p = posOf(e); if (p && !timer) highlight(p); };
    const out = e => { if (posOf(e) && !timer) highlight(pinned); };
    root.addEventListener('pointerover', over);
    root.addEventListener('pointerout', out);
    root.addEventListener('focusin', over);
    root.addEventListener('focusout', out);
    root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.hit')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  }

  MN.view = { initNums, detailHTML, renderStage, bind };
})();

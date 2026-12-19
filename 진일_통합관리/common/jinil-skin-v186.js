/* 진일 통합관리 V1.8.7 | 부서 화면 공통 표시층
   업무 코드·서버 연동·권한·id는 변경하지 않습니다. 하는 일:
   (1) 저장된 연결 설정이 없을 때 프로젝트 주소·공개용 키(공개값)를 채웁니다.
   (2) 로그인 영역을 V1.8.5 로그인 화면 모양으로 바꾸고 로그인 후에는 얇은 상태줄로 접습니다.
   (3) 개발용 안내 문구를 한 줄로 줄이고, 발주 한 줄 글자를 칸으로 나눠 보여줍니다. */
(function () {
  'use strict';
  var PUB = {url: 'https://hjkcdaqzbsnmwpvpvpti.supabase.co', key: 'sb_publishable_LpBmejeme6ViqGyKuGrchw_F8Z8cVVk'};
  try {
    var c = JSON.parse(localStorage.getItem('jinil_config') || '{}');
    if (!c.url || !c.key) localStorage.setItem('jinil_config', JSON.stringify({url: c.url || PUB.url, key: c.key || PUB.key}));
  } catch (e) {}

  var SYM = "<svg class=\"symbol\" viewBox=\"0 0 42 42\" fill=\"none\" aria-hidden=\"true\"><rect x=\"1\" y=\"1\" width=\"40\" height=\"40\" rx=\"12\" fill=\"#204b42\"/><path d=\"M12 23.5c0 8.8 14 9.5 14-.5V12M19 12h11\" stroke=\"#fff\" stroke-width=\"3.7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"13\" cy=\"12\" r=\"2.2\" fill=\"#d4b477\"/></svg>", BP = "<svg class=\"blueprint\" viewBox=\"0 0 500 260\" fill=\"none\" aria-hidden=\"true\"><defs><pattern id=\"g\" width=\"24\" height=\"24\" patternUnits=\"userSpaceOnUse\" patternTransform=\"skewY(-30)\"><path d=\"M24 0H0V24\" stroke=\"#c2dcd3\" stroke-opacity=\".18\"/></pattern><g id=\"plate\" stroke-width=\"1.4\" stroke-linejoin=\"round\"><path d=\"M0 0v22l128 72 130-72V0\" fill=\"#2e6056\"/><path d=\"M0 0l130-73L258 0 128 72Z\" fill=\"#264f46\"/><path d=\"M128 72v22\"/><ellipse cx=\"129\" cy=\"0\" rx=\"44\" ry=\"25\"/><ellipse cx=\"129\" cy=\"0\" rx=\"33\" ry=\"18\"/><ellipse cx=\"52\" cy=\"0\" rx=\"7\" ry=\"4\"/><ellipse cx=\"206\" cy=\"0\" rx=\"7\" ry=\"4\"/><ellipse cx=\"130\" cy=\"-44\" rx=\"7\" ry=\"4\"/><ellipse cx=\"130\" cy=\"44\" rx=\"7\" ry=\"4\"/></g></defs><path d=\"M0 0h500v260H0z\" fill=\"url(#g)\"/><use href=\"#plate\" x=\"126\" y=\"190\" stroke=\"#73978e\"/><use href=\"#plate\" x=\"126\" y=\"148\" stroke=\"#9ebbb3\"/><use href=\"#plate\" x=\"126\" y=\"105\" stroke=\"#eadab2\"/><path d=\"M103 90v107m303-107v107M255 0v230\" stroke=\"#b9d7ce\" stroke-dasharray=\"4 5\" opacity=\".55\"/></svg>", ARROW = "<svg viewBox=\"0 0 24 24\" width=\"17\" height=\"17\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></svg>", EYE = "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>";
  var PREVIEW = /[?&]preview=1/.test(location.search);
  var $ = function (id) { return document.getElementById(id); };
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function authed() {
    var e = $('editor'), w = $('workspace');
    if (e) return !e.hidden;
    if (w) return !w.hidden;
    var s = $('svwho');
    return !!s && /\/\s*(staff|admin|super_admin)/.test(s.textContent);
  }
  function sync() { document.body.classList.toggle('jv-authed', PREVIEW || authed()); }

  function skinLogin(main, title) {
    var pw = $('password') || $('svpass');
    var login = pw && pw.closest('section');
    if (!login || login.classList.contains('jv-login')) return !!login;
    login.classList.add('jv-login');
    document.body.classList.add('jv-has-login');
    var h2 = login.querySelector('h2');
    if (h2) {
      h2.textContent = '로그인';
      h2.parentNode.insertBefore(mk('p', 'jv-sub', '진일에 등록한 회원 계정으로 접속하세요.'), h2.nextSibling);
    }
    ['url', 'key', 'svurl', 'svkey'].forEach(function (id) {
      var el = $(id), lab = el && el.closest('label');
      if (lab) lab.classList.add('jv-hide');
    });
    var w = mk('div', 'jv-welcome');
    w.innerHTML = '<div class="jv-brand">' + SYM + '<b>진일 통합관리</b><small>V1.8.7</small></div>' +
      '<div class="jv-intro"><small></small><div class="jv-headline">발주부터 납품까지<br>한곳에서 관리하세요.</div><p>총무부 · 생산부 · 가공부 · 테프론부</p></div>' + BP;
    w.querySelector('.jv-intro small').textContent = title || 'JINIL / WORKSPACE';
    login.insertBefore(w, login.firstChild);
    var go = $('connect') || $('login') || $('svlogin');
    if (go) { go.classList.add('jv-primary'); go.innerHTML = '로그인 ' + ARROW; }
    var wrap = mk('span', 'jv-pw');
    pw.parentNode.insertBefore(wrap, pw);
    wrap.appendChild(pw);
    var eye = mk('button', 'jv-eye'); eye.type = 'button'; eye.setAttribute('aria-label', '비밀번호 표시'); eye.innerHTML = EYE;
    eye.onclick = function () { pw.type = pw.type === 'password' ? 'text' : 'password'; };
    wrap.appendChild(eye);
    [$('email'), $('svmail'), pw].forEach(function (i) {
      if (i) i.addEventListener('keydown', function (e) { if (e.key === 'Enter' && go) { e.preventDefault(); go.click(); } });
    });
    return true;
  }

  function init() {
    var main = document.querySelector('body>main');
    if (!main || main.getAttribute('data-jv')) return;
    var h1 = main.querySelector('h1');
    var title = h1 ? h1.textContent.trim() : '';
    if (!skinLogin(main, title) && !$('records') && !$('workspace')) return;
    main.setAttribute('data-jv', '1');
    document.body.classList.add('jv186');

    /* 개발용 안내: 한 줄로 접고 마우스를 올리면 전체 표시 */
    Array.prototype.forEach.call(main.children, function (el) {
      if (el.tagName === 'SECTION' || el.tagName === 'H1' || el.querySelector('a[href]')) return;
      if (el.matches('p.notice,p.warning,p.hint') || (el.tagName === 'P' && /V72|개발용|이식|미리보기|시험/.test(el.textContent))) {
        el.classList.add('jv-dev'); el.title = el.textContent.trim(); el.tabIndex = 0;
      }
    });

    /* 발주 저장·송부 영역: 발주서 작성 화면이 아니면 접이식 */
    var ed = $('editor'), no = $('orderNo'), sec = no && no.closest('section');
    if (ed && sec && !/발주서\s*작성/.test(title)) {
      var d = mk('details', 'jv-compose'), h = sec.querySelector('h2');
      d.appendChild(mk('summary', null, h ? h.textContent : '발주 저장 및 송부'));
      if (h) h.remove();
      var body = mk('div', 'jv-compose-body');
      while (sec.firstChild) body.appendChild(sec.firstChild);
      d.appendChild(body); sec.parentNode.replaceChild(d, sec);
    } else if (ed && sec) {
      sec.classList.add('jv-form-grid');
    }

    /* 발주 목록: 칸 머리글 + 한 줄 칸 나누기 */
    var rec = $('records');
    if (rec && $('department') && !rec.parentNode.classList.contains('jv-listbox')) {
      var box = mk('div', 'jv-listbox'), head = mk('div', 'jv-listhead');
      head.setAttribute('aria-hidden', 'true');
      ['발주번호', '업체', '상태', '처리'].forEach(function (t) { head.appendChild(mk('span', null, t)); });
      rec.parentNode.insertBefore(box, rec); box.appendChild(head); box.appendChild(rec);
      var decorate = function () {
        Array.prototype.forEach.call(rec.querySelectorAll('.record:not([data-d])'), function (b) {
          b.setAttribute('data-d', '1');
          var s = b.querySelector('strong'); if (!s) return;
          var p = s.textContent.split(' / '); if (p.length < 3) return;
          var st = p[p.length - 1].trim(), badge = mk('span', 'c-st', st);
          badge.setAttribute('data-s', st); b.setAttribute('data-status', st);
          s.textContent = '';
          s.appendChild(mk('span', 'c-no', p[0].trim())); s.appendChild(document.createTextNode(' '));
          s.appendChild(mk('span', 'c-co', p.slice(1, -1).join(' / ').trim() || '-')); s.appendChild(document.createTextNode(' '));
          s.appendChild(badge);
        });
      };
      new MutationObserver(decorate).observe(rec, {childList: true, subtree: true});
      decorate();
    }

    /* 부서 선택·새로고침·검색을 한 줄 도구줄로 */
    var dep = $('department');
    if (dep && rec && !document.querySelector('.jv-toolbar')) {
      var depLab = dep.closest('label') || dep, parts = [depLab, $('reload'), $('lastSync')];
      var so = $('orderSearch'), sd = so && so.closest('div');
      if (sd && !sd.contains(rec) && sd !== main && sd.id !== 'editor') parts.push(sd);
      var tb = mk('div', 'jv-toolbar');
      depLab.parentNode.insertBefore(tb, depLab);
      parts.forEach(function (e) { if (e && e.parentNode) tb.appendChild(e); });
    }

    /* ---- 테스트 미리보기(?preview=1): 로그인 없이 화면만 확인. 서버 접속·저장 없음, 샘플 데이터 표시 ---- */
    if (PREVIEW) {
      document.body.classList.add('jv-preview', 'jv-authed');
      var showAll = function () { ['editor', 'workspace'].forEach(function (id) { var e = $(id); if (e && e.hidden) e.hidden = false; }); };
      showAll();
      var NO = ['JI-2612-001', 'JI-2612-002', 'JI-2612-003', 'JI-2612-004', 'JI-2612-005', 'JI-2612-006'];
      var CO = ['(주)한빛정밀', '대성금속', '동양테크', '(주)세진산업', '유진소재', '삼호기계'];
      var ST = ['대기', '확인', '완료', '대기', '확인', '취소'];
      var IT = ['SUS304 환봉 Ø20', 'AL6061 판재 10T', 'PTFE 로드 Ø30', 'S45C 환봉 Ø25', '브라스 파이프', 'PEEK 로드 Ø15'];
      var cell = function (h, i) {
        h = h.replace(/\s+/g, '');
        if (/발주번호/.test(h)) return NO[i];
        if (/업체|거래처/.test(h)) return CO[i];
        if (/품목|소재|품명/.test(h)) return IT[i];
        if (/규격/.test(h)) return ['Ø20×3000', '10×1000×2000', 'Ø30×1000', 'Ø25×3000', '25A×2000', 'Ø15×500'][i];
        if (/수량/.test(h)) return String([120, 40, 30, 200, 15, 8][i]);
        if (/단위/.test(h)) return 'EA';
        if (/위치/.test(h)) return ['A-01', 'A-02', 'B-01', 'B-03', 'C-02', 'C-04'][i];
        if (/일|날짜/.test(h)) return '2026-12-' + String(10 + i * 2).padStart(2, '0');
        if (/상태/.test(h)) return ST[i];
        if (/담당/.test(h)) return ['김과장', '이대리', '박부장', '최사원', '정팀장', '한과장'][i];
        if (/전화/.test(h)) return '010-1234-56' + (10 + i);
        if (/이메일|메일/.test(h)) return 'sample' + (i + 1) + '@example.com';
        if (/주소/.test(h)) return '경기도 시흥시 샘플로 ' + (i + 1) + '길';
        if (/비고/.test(h)) return i % 2 ? '긴급' : '-';
        return '샘플';
      };
      var fill = function () {
        showAll();
        var r2 = $('records');
        if (r2 && !r2.querySelector('.record') && !r2.querySelector('[data-sample]')) {
          r2.replaceChildren();
          for (var i = 0; i < 6; i++) {
            var a = mk('article', 'record'), st = mk('strong', null, NO[i] + ' / ' + CO[i] + ' / ' + ST[i]);
            a.setAttribute('data-sample', '1'); a.appendChild(st);
            if (ST[i] === '대기' || ST[i] === '확인') a.appendChild(mk('button', null, ST[i] === '대기' ? '확인' : '완료'));
            r2.appendChild(a);
          }
        }
        var cols = $('columns');
        if (cols && !cols.querySelector('.order-row') && !cols.querySelector('[data-sample]')) {
          cols.replaceChildren();
          ['대기', '확인', '완료'].forEach(function (stt, ci) {
            var col = mk('div', 'order-column'), body = mk('div', 'order-column-body'), n = 0;
            for (var i = 0; i < 6; i++) if (ST[i] === stt || (stt === '완료' && ST[i] === '취소')) {
              var row = mk('div', 'order-row'); row.setAttribute('data-sample', '1');
              row.dataset.status = ci === 0 ? 'waiting' : ci === 1 ? 'checked' : 'done';
              row.appendChild(mk('strong', null, CO[i])); row.appendChild(mk('div', null, '[총무부] 발주 ' + NO[i])); row.appendChild(mk('small', null, IT[i] + ' · ' + [120, 40, 30, 200, 15, 8][i]));
              body.appendChild(row); n++;
            }
            col.appendChild(mk('div', 'order-column-head', stt + ' (' + n + ')')); col.appendChild(body); cols.appendChild(col);
          });
        }
        var ol = $('orders');
        if (ol && !ol.children.length) {
          for (var k = 0; k < 6; k++) {
            var lb = mk('label', 'entry'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.name = 'order'; cb.value = 'sample' + k;
            lb.setAttribute('data-sample', '1'); lb.appendChild(cb); lb.appendChild(mk('span', null, NO[k] + ' · ' + CO[k] + ' · ' + IT[k] + ' · 2026-12-1' + k)); ol.appendChild(lb);
          }
        }
        Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
          var tb = t.tBodies[0], hs = t.querySelectorAll('thead th');
          if (!tb || !hs.length || tb.querySelector('[data-sample]')) return;
          var empty = !tb.children.length || (tb.children.length === 1 && tb.querySelectorAll('td').length <= 1);
          if (!empty) return;
          tb.replaceChildren();
          for (var i = 0; i < 6; i++) {
            var tr = mk('tr'); tr.setAttribute('data-sample', '1');
            Array.prototype.forEach.call(hs, function (th) {
              var td = mk('td'), h = th.textContent.trim();
              if (/관리|처리/.test(h)) { td.appendChild(mk('button', null, '수정')); } else td.textContent = cell(h, i);
              tr.appendChild(td);
            });
            tb.appendChild(tr);
          }
        });
      };
      [300, 1200, 2600].forEach(function (ms) { setTimeout(fill, ms); });
      var tag = mk('div', 'jv-preview-tag', '테스트 미리보기 · 샘플 데이터 (저장·서버 연결 없음)');
      document.body.appendChild(tag);
    }

    sync();
    var mo = new MutationObserver(function () { if (PREVIEW) { ['editor', 'workspace'].forEach(function (id) { var e = $(id); if (e && e.hidden) e.hidden = false; }); } sync(); });
    ['editor', 'workspace'].forEach(function (id) { var e = $(id); if (e) mo.observe(e, {attributes: true, attributeFilter: ['hidden']}); });
    var sw = $('svwho'); if (sw) mo.observe(sw, {childList: true, characterData: true, subtree: true});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', init);
})();

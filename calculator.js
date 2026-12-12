import {venues,examples} from './config.js';

export function initCalculator() {
  const pane = document.getElementById('calculatorPane');
  const $ = id => document.getElementById('calc-' + id);
  const KEY = 'btc-loan-v2';
  const EX = Object.fromEntries(Object.entries(venues).map(([key, v]) => [key, {
    name: v.name, init: v.init, mc: v.m, liq: v.l, weight: v.weight,
    delay: key === 'bybit' ? 93 : null
  }]));

  const amounts = {btc:examples.collateral,free:examples.wallet,debt:examples.debt,own:examples.target,entry:examples.entry};
  const S = {
    btc: null, free: null, debt: null, own: null, entry: null,
    ex: 'binance', mc: null, liq: null, weight: null,
    lv: Object.fromEntries(Object.keys(EX).map(k => [k, { mc: EX[k].mc, liq: EX[k].liq, weight: EX[k].weight }])),
    buy: 0, back: false, src: 'live', manual: null
  };

  const isNum = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const isLv = v => v === null || (isNum(v) && v <= 100);
  function restore() {
    let d;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); }
    catch { return false; }
    if (d && typeof d === 'object') {
      for (const k of Object.keys(amounts)) {
        const entered = k === 'entry' || d.touched === true || d.mine?.[k] === true || !d.mine && d.touched !== false;
        S[k] = entered && isNum(d[k]) ? d[k] : null;
      }
      if (Object.prototype.hasOwnProperty.call(EX, d.ex)) {
        S.ex = d.ex;
        for (const k of Object.keys(EX)) {
          const v = d.lv && d.lv[k];
          if (v && isLv(v.mc) && isLv(v.liq)) {
            S.lv[k].mc = v.mc; S.lv[k].liq = v.liq;
            if (k === 'bybit' && isLv(v.weight)) S.lv[k].weight = v.weight;
          }
        }
      }
      S.manual = d.src === 'manual' && isNum(d.manual) && d.manual > 0 ? d.manual : null;
      S.src = S.manual ? 'manual' : 'live';
      return true;
    }
    return false;
  }
  restore();
  const loadLevels = () => Object.assign(S, S.lv[S.ex]);
  loadLevels();
  const save = () => {
    try {
      const { buy, back, mc, liq, weight, ...keep } = S;
      localStorage.setItem(KEY, JSON.stringify(keep));
    } catch (e) {}
  };

  const T = '\u202f', U = '\u00a0';
  const mk = (max, min = 0) => {
    const f = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: max, minimumFractionDigits: min });
    return v => f.format(v).replace(/\s/g, T);
  };
  const f0 = mk(0), f1 = mk(1, 1), f2 = mk(2), f3 = mk(3), f8 = mk(8);
  // Ввод числа. Понимает «12 345,5», «12,345.50» и «12.345,50»: когда есть оба знака, дробный тот, что правее.
  // money: в сумме и цене одиночный знак перед ровно тремя цифрами считается разделителем тысяч («12,345»).
  const parse = (s, money) => {
    let t = String(s).replace(/[^\d.,]/g, '');
    const c = t.lastIndexOf(','), d = t.lastIndexOf('.');
    if (c >= 0 && d >= 0) {
      const dec = c > d ? ',' : '.';
      t = t.split(dec === ',' ? '.' : ',').join('').replace(dec, '.');
    } else if (c >= 0 || d >= 0) {
      const parts = t.split(c >= 0 ? ',' : '.');
      const groups = parts.length > 2 || (money && parts[1].length === 3 && /^[1-9]\d{0,2}$/.test(parts[0]));
      t = parts.join(groups ? '' : '.');
    }
    const v = parseFloat(t);
    return Number.isFinite(v) ? v : null;
  };
  const usd = v => '$' + f0(Math.round(v));
  const pct = v => f1(v) + T + '%';
  const btc = v => (v < 0.01 ? f8(v) : f3(v)) + U + 'BTC';
  const btcX = v => f8(v) + U + 'BTC';
  const rel = (a, b) => {
    const d = (a / b - 1) * 100;
    return (d < 0 ? '−' : '+') + f1(Math.abs(d)) + T + '%';
  };
  const set = (id, text, tone) => {
    const el = $(id);
    if (el.textContent !== text) el.textContent = text;
    if (tone !== undefined) { if (tone) el.dataset.tone = tone; else delete el.dataset.tone; }
  };


  let price = S.src === 'manual' ? S.manual : null;
  let live = price ? 'manual' : 'wait';
  const mobile = matchMedia('(max-width: 860px)');
  const form = $('loanForm'), dialog = $('loanDialog');
  let setup = !(S.btc > 0 && S.debt !== null);
  function moveForm() {
    pane.classList.toggle('setup', setup);
    if ((!mobile.matches || setup) && dialog.open) dialog.close();
    const target = mobile.matches && !setup ? $('loanSlot') : $('dock');
    if (form.parentNode !== target) target.append(form);
  }
  function openModal(el) {
    if (!el.open) el.showModal();
    el.querySelector('.modalBody').scrollTop = 0;
  }
  mobile.addEventListener('change', moveForm);
  $('openLoan').addEventListener('click', () => openModal(dialog));
  function editField(id) {
    if (mobile.matches) openModal(dialog);
    $(id).focus({ preventScroll: true });
    $(id).scrollIntoView({ block: 'nearest' });
  }
  $('setEntry').onclick=()=>editField('entry');
  $('setOwn').onclick=()=>editField('own');

  function start() {
    const bad = !(S.btc > 0) ? 'btc' : S.debt === null ? 'debt' : !(S.weight > 0) ? 'weight' : !(S.liq > 0) ? 'liq' : null;
    if (bad) {
      if ($(bad).closest('details')) $('exFold').open = true;
      set('missing', {btc:'Укажите залог в BTC больше нуля.',debt:'Укажите долг в USDT. Если долга нет, введите 0.',weight:'Укажите долю залога.',liq:'Укажите порог ликвидации.'}[bad]);
      $('missing').hidden = false;
      $(bad).setAttribute('aria-invalid','true');
      $(bad).focus();
      return;
    }
    setup = false;
    moveForm();
    window.scrollTo(0,0);
    $('stateT').focus({preventScroll:true});
  }
  $('start').onclick = start;
  function clear(persist=true){
    closeNote();
    for (const key of Object.keys(amounts)) {
      S[key] = null;
      show[key]();
      $(key).removeAttribute('aria-invalid');
    }
    S.buy = 0; S.back = false; backEl.checked = false;
    show.buy();
    $('exFold').open = false; plan.open = false;
    $('missing').hidden = true;
    setup = true;
    moveForm(); render();
    if(persist)save();
  }

  const FIELDS = { btc: [f8, null], free: [f8, null], debt: [f2, null, true], own: [f8, null], entry: [f2, null, true],
    mc: [f2, null], liq: [f2, null], weight: [f2, null], buy: [f8, 0] };
  const show = {};
  for (const k of Object.keys(FIELDS)) {
    const el = $(k), [fmt, empty, money] = FIELDS[k], isLevel = Object.hasOwn(S.lv[S.ex], k);
    if (k in amounts) el.placeholder = amounts[k];
    if (k === 'buy') el.placeholder = '0';
    show[k] = () => { el.value = S[k] === null || k === 'buy' && !S.buy ? '' : fmt(S[k]); };
    show[k]();
    el.addEventListener('input', () => {
      let v = parse(el.value, money);
      if (isLevel && v !== null) v = Math.min(v, 100);
      S[k] = v === null ? empty : v;
      if (isLevel) S.lv[S.ex][k] = S[k];
      $('missing').hidden = true;
      el.removeAttribute('aria-invalid');
      render(true); if (k !== 'buy') save();
    });
    el.addEventListener('focus', () => el.select());
    el.addEventListener('blur', show[k]);
    el.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || k==='entry') return;
      e.preventDefault();
      const next = {btc:'free', free:'debt', debt:'own', own:'entry', weight:'mc', mc:'liq'}[k];
      if (next) $(next).focus();
      else if (setup) start();
      else if (dialog.open) dialog.close();
      else el.blur();
    });
  }

  function showEx() {
    const ex = EX[S.ex];
    for (const k of ['mc','liq','weight']) $(k).placeholder = f2(ex[k]);
    $('weightRow').hidden = S.ex !== 'bybit';
    $('n-ex').textContent = 'Выдача до LTV ' + f2(ex.init) + T + '%. ' + (S.ex === 'bybit'
      ? 'Укажите весь залог и долг по всем криптозаймам с обеспечением только в BTC.'
      : 'Весь залог в BTC участвует в расчёте.');
    show.mc(); show.liq(); show.weight();
  }
  $('lvReset').addEventListener('click', () => {
    const ex = EX[S.ex];
    S.mc = S.lv[S.ex].mc = ex.mc; S.liq = S.lv[S.ex].liq = ex.liq;
    S.weight = S.lv[S.ex].weight = ex.weight;
    showEx(); render(true); save();
    $('exFold').querySelector('summary').focus({ preventScroll: true });
  });

  // Ползунок докупки: от нуля до удвоения всех BTC, в залоге и вне его
  const range = $('buyRange'), slider = $('slider'), tile = $('tile');
  const plan = $('plan');
  plan.addEventListener('toggle', () => {
    render();
    if (plan.open && !pane.hidden) {
      if (plan.getBoundingClientRect().top >= 0) $('what').scrollIntoView({block:'nearest'});
    } else if (openNote && plan.contains(openNote)) closeNote();
  });
  let rMax = 1, rStep = 0.01;
  const niceStep = m => {
    for (const s of [0.0001, 0.0005, 0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5, 10, 50, 100]) if (m / s <= 200) return s;
    return 1000;
  };
  // Центр бегунка шириной 28px ходит от 14px до 100% − 14px
  const pos = f => 'calc(14px + (100% - 28px) * ' + Math.min(1, Math.max(0, f)).toFixed(4) + ')';
  function syncRange() {
    const B = (S.btc || 0) + (S.free || 0);
    if (!(B > 0)) { range.disabled = true; range.value = 0; slider.style.setProperty('--p', pos(0)); return; }
    rStep = niceStep(B);
    rMax = Math.max(rStep, Math.floor(B / rStep + 1e-9) * rStep);
    range.disabled = false; range.step = rStep; range.max = rMax;
    const v = Math.min(S.buy || 0, rMax);
    range.value = v;
    slider.style.setProperty('--p', pos(v / rMax));
  }
  range.addEventListener('input', () => {
    S.buy = +(+range.value).toFixed(8);
    show.buy();
    render(true);
  });

  const backEl = $('back');
  backEl.addEventListener('change', () => { S.back = backEl.checked; render(true); });
  $('reset').addEventListener('click', () => {
    const had = document.activeElement === $('reset');
    S.buy = 0; S.back = false; backEl.checked = false;
    show.buy(); render(true);
    if (had) $('stateT').focus({ preventScroll: true });
  });

  const mcOn = () => S.mc > 0 && S.mc < S.liq;
  const delayed = () => EX[S.ex].delay && S.liq === EX[S.ex].liq && (!mcOn() || S.mc < EX[S.ex].delay);
  function position(coll, total, debt) {
    // Коэффициент применяется к оценке залога, но все монеты остаются в портфеле.
    const effective = coll * S.weight / 100;
    const ltv = debt / (effective * price);
    const at = level => debt / (effective * level / 100);
    const liqP = at(S.liq), mcP = mcOn() ? at(S.mc) : null;
    const graceP = delayed() ? at(EX[S.ex].delay) : null;
    // После погашения остаётся total − debt / P монет, или total × P − debt долларов.
    const surplus = total - S.own;
    const be = S.own > 0 && debt > 0 && surplus > 1e-12 ? debt / surplus : null;
    const recovered = debt === 0 && surplus >= -1e-12;
    const beUsd = S.own > 0 && S.entry > 0 ? (S.own * S.entry + debt) / total : null;
    return { ltv, liqP, mcP, graceP, be, recovered, beUsd };
  }

  function limits(coll, debt) {
    // После каждой покупки под её залог можно занять долю k от прошлой суммы.
    const k = EX[S.ex].init / 100 * (S.weight / 100);
    const once = Math.max(0, k * coll * price - debt);
    return { once, multi: once / (1 - k) };
  }

  let V = {};
  const NOTES = {
    ltv: () => 'Долг с начисленными процентами, делённый на зачтённую стоимость залога. '
      + (S.weight > 0 ? EX[S.ex].name + ' учитывает ' + f2(S.weight) + T + '% стоимости BTC в залоге.' : 'Укажите долю залога, которую учитывает биржа.'),
    gap: () => V.inGrace ? NOTES.grace() : V.atLiq ? NOTES.liq() : V.M != null
      ? 'На сколько должна упасть цена BTC, чтобы LTV дошёл до ' + f2(V.M) + T + '%. Тогда биржа попросит добавить залог или погасить часть долга.'
      : 'На сколько должна упасть цена BTC, чтобы LTV дошёл до ' + f2(S.liq || 0) + T + '%. Тогда биржа продаст залог.',
    mc: () => 'Курс BTC, при котором биржа попросит добавить залог или погасить часть долга. Долг делится на количество BTC в залоге, коэффициент учёта и порог маржин-колла.',
    liq: () => 'Курс BTC, при котором возможна немедленная ликвидация. Долг делится на количество BTC в залоге, коэффициент учёта и порог ликвидации.',
    grace: () => 'При LTV от 93 % Bybit даёт до 24 часов. Если LTV всё это время остаётся на уровне 93 % или выше, возможна ликвидация. При 95 % она наступает сразу. Оставшееся время проверяйте на бирже.',
    be: () => 'Курс BTC, при котором после погашения долга останется столько же монет, сколько вы вложили.'
      + (S.own > 0 ? ' Цель — ' + btcX(S.own) + '.' : '')
      + ' Пока есть долг, для достижения цели одним ростом курса нужно иметь больше BTC, чем вложено.',
    beUsd: () => 'Курс BTC, при котором после погашения долга восстановится стоимость вложенных монет в долларах.'
      + (S.entry > 0 && S.own > 0 ? ' Цель — ' + btcX(S.own) + ' × ' + usd(S.entry) + ' = ' + usd(S.own * S.entry) + '.' : ' Укажите вложенные BTC и цену входа.')
      + ' Чтобы получить этот курс, делим начальную стоимость вместе с долгом на все имеющиеся BTC.',
    left: () => 'Один и тот же остаток в BTC и долларах после продажи части монет для погашения долга. Под ним показана разница со стартовым портфелем. Докупка на заём по текущей цене этот остаток не меняет.',
    buy: () => 'Разовый заём доступен под текущий залог при начальном LTV до ' + EX[S.ex].init + T + '%. В серии займов каждый раз добавляют купленные BTC в залог и снова занимают по той же цене. Показан теоретический предел всей серии, включая первый заём. На шкале он отмечен красным, если попадает в её диапазон. Биржа может выдать меньше.',
    free: () => 'Все BTC этого портфеля, которые лежат вне залога. Они входят в остаток и расчёт безубытка, но не влияют на LTV, пока вы не вернёте их в залог.',
    own: () => 'Все свои BTC на старте, включая кошелёк, плюс последующие взносы. Не учитывайте повторно переводы между кошельком и залогом и монеты, купленные на заём.',
    entry: () => 'Цена одного BTC, по которой вы оцениваете исходный портфель в долларах. Для нескольких взносов используйте средневзвешенную цену. Поле нужно только для безубытка в долларах в разделе «Калькулятор».'
  };
  let openNote = null;
  const closeNote = () => {
    if (!openNote) return;
    document.getElementById(openNote.getAttribute('aria-controls')).hidden = true;
    openNote.setAttribute('aria-expanded', 'false');
    openNote = null;
  };
  const refreshNote = () => { if (openNote) document.getElementById(openNote.getAttribute('aria-controls')).textContent = NOTES[openNote.dataset.note](); };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openNote && openNote.closest('dialog') === e.target.closest('dialog')) {
      e.preventDefault();
      closeNote();
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-note]');
    if (!b) return;
    const same = openNote === b;
    closeNote();
    if (same) return;
    openNote = b;
    b.setAttribute('aria-expanded', 'true');
    document.getElementById(b.getAttribute('aria-controls')).hidden = false;
    refreshNote();
  });

  const say = text => set('live', text);

  function render(user) {
    syncRange();
    const ex = EX[S.ex];
    $('clear').hidden = !Object.keys(amounts).some(k => S[k] !== null) && !S.buy && !S.back;

    const free = S.free || 0;
    if (!(free > 0) && S.back) { S.back = false; backEl.checked = false; }
    $('backRow').hidden = !(free > 0);
    $('backLbl').textContent = 'Вернуть в залог ' + btcX(free);

    const L = S.liq, M = mcOn() ? S.mc : null;
    const Lc = Math.min(L || 0, 100);
    $('tick').style.left = Lc + '%';
    $('zone').style.width = (100 - Lc) + '%';
    $('tick2').hidden = $('zone2').hidden = M === null;
    if (M !== null) {
      $('tick2').style.left = M + '%';
      $('zone2').style.left = M + '%';
      $('zone2').style.width = (Lc - M) + '%';
    }
    $('gapL').textContent = M !== null ? 'До маржин-колла' : 'До ликвидации';
    $('posSum').textContent = S.btc > 0 && S.debt !== null ? btc(S.btc) + ' в залоге · долг ' + f2(S.debt) + U + 'USDT' : 'введите залог и долг';
    const custom = S.mc !== ex.mc || L !== ex.liq || S.weight !== ex.weight;
    $('exSum').textContent = ex.name + ' · ' + (L > 0 && S.weight > 0
      ? (custom ? 'свои ' : '') + (M !== null ? f2(M) + ' / ' : '') + f2(L) + T + '%'
      : 'проверьте условия');
    const mcBad = S.mc > 0 && L > 0 && S.mc >= L;
    $('lvReset').hidden = !custom;
    $('mcErr').hidden = !mcBad;
    $('weight').setAttribute('aria-invalid', S.weight > 0 ? 'false' : 'true');
    $('mc').setAttribute('aria-invalid', mcBad ? 'true' : 'false');
    if (mcBad) $('mc').setAttribute('aria-describedby', 'calc-mcErr'); else $('mc').removeAttribute('aria-describedby');

    const buy = S.buy || 0, ret = S.back ? free : 0;
    const ready = S.btc > 0 && S.debt !== null && L > 0 && S.weight > 0 && price > 0;
    $('graceRow').hidden = !ready || !delayed() || !(S.debt > 0 || buy > 0);
    if ($('graceRow').hidden && openNote?.dataset.note === 'grace') closeNote();
    $('setEntry').hidden = !ready || S.entry > 0;
    $('setOwn').hidden = !ready || S.own > 0;
    const on = ready && (buy > 0 || ret > 0);
    tile.dataset.on = on || plan.open ? '1' : '0';
    $('reset').hidden = !(buy > 0 || ret > 0);
    $('miniRisk').hidden = !on && !plan.open;
    const changes = [buy > 0 && '+' + btcX(buy) + ' на заём', ret > 0 && btcX(ret) + ' с кошелька'].filter(Boolean);
    set('planSummary', changes.join(' · ') || (free > 0 ? 'Покупка на заём или перевод с кошелька' : 'Покупка на заём'));
    const noPrice = S.src !== 'live' ? 'Введите цену BTC' : live === 'error' ? 'Нет связи, введите цену' : 'Загружаю цену…';
    const stateTitle = !ready
      ? !(price > 0) ? noPrice : !(S.weight > 0) ? 'Укажите долю залога' : !(L > 0) ? 'Задайте порог ликвидации' : 'Введите залог и долг'
      : !on ? 'Сейчас' : buy > 0 && ret > 0 ? 'После изменений' : buy > 0 ? 'После докупки' : 'После перевода';
    set('stateT', stateTitle);

    V = { M };
    if (!ready) {
      set('ltv', '—'); set('gap', '—', ''); set('gapWord', '', ''); set('ltvWas', '');
      for (const id of ['mcP','liqP','graceP','be','beUsd','left','leftUsd','onceBtc','multiBtc']) set(id, '—', '');
      for (const id of ['mcSub','liqSub','beSub','beUsdSub','leftSub','leftUsdSub','mcWas','liqWas','beWas','beUsdWas','onceUsd','multiUsd','capLim','capFx']) set(id, '', '');
      $('fill').style.width = '0%'; $('ghost').hidden = true;
      $('oneTick').hidden = $('limTick').hidden = true; slider.style.setProperty('--l', '100%');
      range.setAttribute('aria-valuetext', btcX(buy));
      set('miniRisk', stateTitle, '');
      for (const id of ['nowLtv','nowMc','nowLiq']) set(id, '—');
      refreshNote();
      return;
    }

    const total = S.btc + free;
    const now = position(S.btc, total, S.debt);
    const cost = buy * price;
    const coll2 = S.btc + buy + ret, debt2 = S.debt + cost;
    const aft = on ? position(coll2, total + buy, debt2) : now;

    // LTV: число цветом текста, состояние несут полоса и слово у порога
    const ltvP = aft.ltv * 100, ltv0 = now.ltv * 100;
    const tone = M !== null
      ? (ltvP >= M ? 'bad' : ltvP >= 0.85 * M ? 'warn' : 'ok')
      : (ltvP >= 0.94 * L ? 'bad' : ltvP >= 0.8 * L ? 'warn' : 'ok');
    set('ltv', pct(ltvP));
    $('fill').style.width = Math.min(100, ltvP) + '%';
    $('fill').dataset.tone = tone;
    const moved = on && pct(ltv0) !== pct(ltvP);
    set('ltvWas', moved ? 'было ' + pct(ltv0) : '');
    $('ghost').hidden = !moved;
    $('ghost').style.left = Math.min(100, ltv0) + '%';

    // Запас до ближайшего порога
    const thr = M !== null ? aft.mcP : aft.liqP;
    let gapText, gapTone = '', word = '', wordTone = '';
    if (!(debt2 > 0)) { gapText = '—'; word = 'долга нет'; }
    else if (aft.liqP >= price) { V.atLiq = true; $('gapL').textContent = 'Ликвидация'; gapText = 'LTV ≥ ' + f2(L) + T + '%'; gapTone = 'bad'; }
    else if (aft.graceP >= price) { V.inGrace = true; $('gapL').textContent = 'Отсрочка Bybit'; gapText = 'LTV ≥ 93 %'; gapTone = 'bad'; }
    else if (M !== null && aft.mcP >= price) { $('gapL').textContent = 'Маржин-колл'; gapText = 'LTV ≥ ' + f2(M) + T + '%'; gapTone = 'bad'; }
    else {
      gapText = pct(100*(1-thr/price));
      if (tone !== 'ok') { gapTone = wordTone = 'warn'; word = 'близко'; }
    }
    set('gap', gapText, gapTone);
    set('gapWord', word, wordTone);

    // Цены порогов
    const pText = v => v > 0 ? usd(v) : '—';
    set('nowLtv', pct(ltv0));
    set('nowMc', pText(now.mcP));
    set('nowLiq', pText(now.liqP));
    const basis = 'LTV ' + pct(ltv0);
    const currentRisk = !S.debt ? 'Долга нет' : now.liqP >= price ? 'Ликвидация'
      : now.graceP >= price ? 'Отсрочка Bybit' : now.mcP >= price ? 'Маржин-колл'
      : (M !== null ? 'До маржин-колла ' : 'До ликвидации ') + pct((1 - (now.mcP ?? now.liqP) / price) * 100);
    set('miniRisk', currentRisk + ' · ' + basis, now.liqP >= price || now.graceP >= price ? 'bad' : now.mcP >= price ? 'warn' : '');
    const wasOf = (a, n) => !on || a === n ? '' : n === '—' ? 'долга не было' : 'было ' + n;
    if (M === null) { set('mcP', '—'); set('mcSub', mcBad ? 'проверьте порог' : 'порог не задан', mcBad ? 'bad' : ''); set('mcWas', ''); }
    else {
      const hit = aft.mcP >= price;
      set('mcP', pText(aft.mcP));
      set('mcSub', !(aft.mcP > 0) ? 'долга нет' : hit ? 'порог достигнут' : 'LTV ' + f2(M) + T + '%', hit ? 'bad' : '');
      set('mcWas', wasOf(pText(aft.mcP), pText(now.mcP)));
    }
    {
      const hit = aft.liqP >= price;
      set('liqP', pText(aft.liqP));
      set('liqSub', !(aft.liqP > 0) ? 'долга нет' : hit ? 'порог достигнут' : 'LTV ' + f2(L) + T + '% · ' + rel(aft.liqP, price), hit ? 'bad' : '');
      set('graceP', pText(aft.graceP), aft.graceP >= price ? 'bad' : '');
      set('liqWas', wasOf(pText(aft.liqP), pText(now.liqP)));
    }

    // Обе точки безубытка выражены в цене одного BTC. Сравниваем разные цели.
    const beText = p => !(S.own > 0) ? '—' : p.be !== null ? usd(p.be) : p.recovered ? 'Достигнут' : 'Нет';
    const target = level => price >= level ? 'цель достигнута' : level / price < 1.0005 ? 'до цели < 0,1 %' : 'до цели ' + rel(level, price);
    set('be', beText(aft));
    set('beSub', !(S.own > 0) ? '' : aft.be !== null ? target(aft.be) : 'цель ' + btc(S.own));
    set('beWas', on && beText(aft) !== beText(now) ? (now.be !== null ? 'было ' + usd(now.be) : now.recovered ? 'цель достигнута' : 'раньше не было') : '');
    set('beUsd', pText(aft.beUsd));
    set('beUsdSub', !(S.own > 0) && S.entry > 0 ? 'нужны вложенные BTC' : aft.beUsd === null ? '' : target(aft.beUsd));
    set('beUsdWas', on && pText(aft.beUsd) !== pText(now.beUsd) ? 'было ' + pText(now.beUsd) : '');

    // Продажа по цене покупки взаимно погашает докупку и добавочный долг.
    const left = total - S.debt / price;
    const equity = total * price - S.debt;
    const delta = (id, diff, unit, threshold) => {
      if (Math.abs(diff) < threshold) { set(id, 'на уровне старта', ''); return; }
      set(id, (diff < 0 ? '−' : '+') + unit(Math.abs(diff)) + ' к старту', diff < 0 ? 'bad' : 'gain');
    };
    set('left', (left < 0 ? '−' : '') + btc(Math.abs(left)), left < 0 ? 'bad' : '');
    set('leftUsd', (equity < 0 ? '−' : '') + usd(Math.abs(equity)), equity < 0 ? 'bad' : '');
    if (left < 0) set('leftSub', 'не хватит на долг', 'bad');
    else if (S.own > 0) delta('leftSub', left - S.own, btc, 0.000000005);
    else set('leftSub', '', '');
    if (aft.beUsd !== null) delta('leftUsdSub', equity - S.own * S.entry, usd, 0.5);
    else set('leftUsdSub', '', '');

    // Лимиты не зависят от шага ползунка или уже выбранной суммы покупки.
    const { once, multi } = limits(S.btc + ret, S.debt);
    const first = once / price, max = multi / price;
    const over = buy > 0 && cost >= multi;
    const repeat = !over && cost > once + 1e-8;
    const showLimit = (prefix, amount) => {
      const coins = amount / price;
      const scale = coins < 0.01 ? 1e8 : 1e4;
      const capped = Math.floor(coins * scale) / scale;
      set(prefix + 'Btc', coins > 0 && !capped ? '< 0,00000001 BTC' : (prefix === 'multi' && capped ? '≈ ' : '') + btcX(capped));
      set(prefix + 'Usd', f2(Math.floor(amount * 100) / 100) + U + 'USDT');
    };
    showLimit('once', once); showLimit('multi', multi);
    set('capLim', over ? 'Докупка превышает предел повторных займов'
      : repeat ? 'Нужны повторные займы с пополнением залога'
      : !once ? 'Лимит ' + ex.name + ' исчерпан при LTV от ' + ex.init + T + '%'
      : '', over ? 'bad' : repeat ? 'warn' : '');
    $('oneTick').hidden = !(first > 0 && first < rMax);
    $('limTick').hidden = !(max > 0 && max < rMax);
    slider.style.setProperty('--one', pos(first / rMax));
    slider.style.setProperty('--l', max >= rMax ? '100%' : max <= 0 ? '0%' : pos(max / rMax));
    set('capFx', buy > 0 ? '+' + f0(cost) + U + 'USDT к долгу · залог ' + btc(coll2)
      : ret > 0 ? 'Залог станет ' + btc(coll2) : '');

    range.setAttribute('aria-valuetext', btcX(buy) + ', LTV ' + pct(ltvP));
    if (user) {
      say((!on ? 'Сейчас' : (buy > 0 ? 'Если докупить ' + btcX(buy) : '') + (buy > 0 && ret > 0 ? ' и ' : '') + (ret > 0 ? (buy > 0 ? 'вернуть в залог ' : 'Если вернуть в залог ') + btcX(free) : '')) + ': LTV ' + pct(ltvP) + ', ' + $('gapL').textContent.toLowerCase() + ' ' + gapText
        + ', ликвидация при ' + pText(aft.liqP) + ', безубыток в BTC ' + beText(aft)
        + ', в долларах ' + pText(aft.beUsd) + '. ' + $('capLim').textContent);
    }
    refreshNote();
  }

  moveForm(); showEx(); render();
  return {
    activate(main) {
      closeNote();
      $('missing').hidden=true;
      if(main){
        setup=!(S.btc>0 && S.debt!==null);
        moveForm();
      }
    },
    finish() { if (setup) start(); else if (dialog.open) dialog.close(); else $('entry').blur(); },
    clear,
    watch(onChange) {
      window.addEventListener('storage',e=>{
        if(e.key!==KEY)return;
        const filled=Object.keys(amounts).some(k=>S[k]!==null);
        if(!restore())return;
        const empty=filled&&Object.keys(amounts).every(k=>S[k]===null);
        for (const key of Object.keys(amounts)) show[key]();
        loadLevels();showEx();
        if(empty)clear(false);
        onChange(empty);
      });
    },
    source: () => ({ ex: S.ex, manual: S.src === 'manual' ? S.manual : null }),
    position: () => ({ ...S, free: S.free ?? 0 }),
    onQuote({ex, p, status, mode}, user = false) {
      if (ex !== S.ex) {
        S.ex = ex;
        loadLevels(); showEx();
      }
      price = Number.isFinite(p) && p > 0 ? p : null;
      live = status;
      S.src = mode;
      S.manual = mode === 'manual' ? price : null;
      if (user) save();
      render(user);
    },
    help() { openModal($('helpDialog')); }
  };
}

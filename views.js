export const markup=`
<svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <symbol id="i-next" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></symbol>
 <symbol id="i-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
 <symbol id="i-edit" viewBox="0 0 24 24"><path d="m14 5 5 5m-16 11 5.2-1.1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4.1 15.8Z"/></symbol>
 <symbol id="i-tune" viewBox="0 0 24 24"><path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></symbol>
 <symbol id="i-levels" viewBox="0 0 24 24"><path d="m3 7 4-4 4 4M7 3v17m6-3 4 4 4-4M17 21V4"/></symbol>
 <symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.6 9a2.5 2.5 0 0 1 4.9.4c0 2.2-2.5 2.1-2.5 4.1M12 17v.1"/></symbol>
 <symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
 <symbol id="i-plus" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></symbol>
 <symbol id="i-compare" viewBox="0 0 24 24"><path d="M3 8h17l-4-4M21 16H4l4 4"/></symbol>
 <symbol id="i-reset" viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></symbol>
 <symbol id="i-erase" viewBox="0 0 24 24"><path d="m3 13 9.5-9.5a2 2 0 0 1 2.8 0l5.2 5.2a2 2 0 0 1 0 2.8L11 21H8l-5-5a2.1 2.1 0 0 1 0-3Zm4-4 8 8m-4 4h10"/></symbol>
 <symbol id="i-safe" viewBox="0 0 24 24"><path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5Z"/><path d="m8 12 3 3 5-6"/></symbol>
 <symbol id="i-warn" viewBox="0 0 24 24"><path d="m10.5 4-8 14a1.8 1.8 0 0 0 1.6 2.5h15.8a1.8 1.8 0 0 0 1.6-2.5l-8-14a1.75 1.75 0 0 0-3 0ZM12 10v4m0 3v.1"/></symbol>
 <symbol id="i-check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></symbol>
</svg>
<header class="wrap top">
 <div class="brand"><span class="coin" aria-hidden="true">₿</span><h1>Заём под BTC</h1></div>
 <nav class="screens" aria-label="Разделы">
  <a id="navCalculator" href="./">Калькулятор</a>
  <a id="navScenarios" href="./scenarios/">Сценарии</a>
 </nav>
 <button class="link" id="help" aria-label="Как считать"><svg><use href="#i-help"/></svg><span>Как считать</span></button>
</header>
<main class="wrap">
 <section class="market panel" aria-label="Курс и биржа">
  <div class="quote">
   <div class="pair"><b>BTC / USDT</b><span id="feed" role="status">Загрузка</span></div>
   <button id="price" aria-label="Настроить цену BTC" aria-haspopup="dialog"><span id="amount">—</span><svg aria-hidden="true"><use href="#i-edit"/></svg></button>
  </div>
  <label class="picker exchange">
   <svg viewBox="0 0 24 24" class="diamond" aria-hidden="true"><path d="m12 1 7 7-2.6 2.6L12 6.2l-4.4 4.4L5 8Zm-8.5 8 3 3-3 3-3-3Zm17 0 3 3-3 3-3-3ZM12 9l3 3-3 3-3-3Zm0 14-7-7 2.6-2.6 4.4 4.4 4.4-4.4L19 16Z"/></svg>
   <i class="bars" aria-hidden="true"></i>
   <select id="exchange" aria-label="Биржа"><option value="binance">Binance</option><option value="bybit">Bybit</option></select>
   <svg aria-hidden="true"><use href="#i-down"/></svg>
  </label>
  <div id="feedError" class="notice warn" hidden></div>
 </section>
 <section id="calculatorPane" aria-label="Калькулятор займа" hidden>
<div class="layout">
 <aside class="position" aria-label="Данные займа">
  <button id="calc-openLoan" class="panel mobileLoan" aria-haspopup="dialog" aria-controls="calc-loanDialog">
   <span class="titleline"><b>Позиция</b><span class="action">Изменить <svg aria-hidden="true"><use href="#i-edit"/></svg></span></span>
   <span id="calc-posSum" class="sub"></span>
   <span id="calc-miniRisk" class="miniRisk"></span>
  </button>
  <div id="calc-dock">
   <div class="panel formbox" id="calc-loanForm">
    <div id="baseFields">
    <div class="flex formTitle">
     <h2>Общая позиция</h2>
     <button class="clearPosition" id="calc-clear" aria-label="Очистить общую позицию" aria-haspopup="dialog" hidden><svg aria-hidden="true"><use href="#i-erase"/></svg><span>Очистить</span></button>
    </div>
    <p class="hint setupOnly" id="baseHint"></p>
    <label class="field"><span>В залоге</span><span class="value"><input id="calc-btc" inputmode="decimal" autocomplete="off" enterkeyhint="next"><small>BTC</small></span></label>
    <div class="field">
     <span><button class="calcInfo" data-note="free" aria-expanded="false" aria-controls="calc-n-free" aria-label="Монеты вне залога"><span id="calc-label-free">На кошельке</span><svg aria-hidden="true"><use href="#i-help"/></svg></button></span>
     <label class="value" for="calc-free"><input id="calc-free" aria-labelledby="calc-label-free" inputmode="decimal" autocomplete="off" enterkeyhint="next"><small>BTC</small></label>
    </div>
    <p class="notice" id="calc-n-free" hidden></p>
    <label class="field"><span>Долг</span><span class="value"><input id="calc-debt" inputmode="decimal" autocomplete="off" enterkeyhint="next"><small>USDT</small></span></label>
    <div class="sectionLabel">Для расчёта безубытка</div>
    <div class="field">
     <span><button class="calcInfo" data-note="own" aria-expanded="false" aria-controls="calc-n-own" aria-label="Какие BTC считать своими"><span id="calc-label-own">Вложено своих</span><svg aria-hidden="true"><use href="#i-help"/></svg></button></span>
     <label class="value" for="calc-own"><input id="calc-own" aria-labelledby="calc-label-own" inputmode="decimal" autocomplete="off" enterkeyhint="next"><small>BTC</small></label>
    </div>
    <p class="notice" id="calc-n-own" hidden></p>
    <div class="field">
     <span><button class="calcInfo" data-note="entry" aria-expanded="false" aria-controls="calc-n-entry" aria-label="Как указать цену входа"><span id="calc-label-entry">Цена входа</span><svg aria-hidden="true"><use href="#i-help"/></svg></button></span>
     <label class="value" for="calc-entry"><input id="calc-entry" aria-labelledby="calc-label-entry" inputmode="decimal" autocomplete="off" enterkeyhint="done"><small>$</small></label>
    </div>
    <p class="notice" id="calc-n-entry" hidden></p>
    <p class="hint bad" id="calc-entryError" role="alert" hidden></p>
    </div>
    <details id="calc-exFold">
     <summary><svg aria-hidden="true"><use href="#i-tune"/></svg><span>Пороги Flex<small id="calc-exSum"></small></span><svg aria-hidden="true"><use href="#i-down"/></svg></summary>
     <label class="field" id="calc-weightRow" hidden><span>Учёт залога</span><span class="value"><input id="calc-weight" inputmode="decimal" autocomplete="off" enterkeyhint="next"><small>%</small></span></label>
     <label class="field"><span>Маржин-колл</span><span class="value"><input id="calc-mc" inputmode="decimal" autocomplete="off" enterkeyhint="next"><small>%</small></span></label>
     <label class="field"><span>Ликвидация</span><span class="value"><input id="calc-liq" inputmode="decimal" autocomplete="off" enterkeyhint="done"><small>%</small></span></label>
     <p class="hint bad" id="calc-mcErr" role="alert" hidden>Маржин-колл должен быть ниже ликвидации.</p>
     <p class="hint" id="calc-n-ex"></p>
     <p class="hint">Здесь показан риск по текущему долгу. Прогноз процентов и фиксированная ставка доступны в «Сценариях».</p>
     <button class="link" id="calc-lvReset" hidden><svg aria-hidden="true"><use href="#i-reset"/></svg>Вернуть условия биржи</button>
    </details>
    <div id="calc-loanNow">
     <div class="sectionLabel">Риск сейчас</div>
     <div class="detailLine"><span>Текущий LTV</span><b id="calc-nowLtv"></b></div>
     <div class="detailLine"><span>Маржин-колл</span><b id="calc-nowMc"></b></div>
     <div class="detailLine"><span>Ликвидация</span><b id="calc-nowLiq"></b></div>
    </div>
    <p class="notice warn" role="alert" id="calc-missing" hidden></p>
    <button class="primary start setupOnly" id="calc-start">Рассчитать<svg aria-hidden="true"><use href="#i-next"/></svg></button>
   </div>
  </div>
 </aside>
 <div class="workspace">
  <section class="result" id="calc-tile" aria-labelledby="calc-stateT">
   <div class="flex resultTop">
    <h2 id="calc-stateT" tabindex="-1">Сейчас</h2>
    <button id="calc-reset" hidden><svg aria-hidden="true"><use href="#i-reset"/></svg>Сбросить</button>
   </div>
   <p class="riskFoot" id="calc-planWarning" role="status" hidden></p>
   <div class="keyMetrics">
    <div>
     <button class="calcLabel" data-note="ltv" aria-expanded="false" aria-controls="calc-noteA"><span>LTV</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
     <strong id="calc-ltv">—</strong><span id="calc-ltvWas"></span>
    </div>
    <div>
     <button class="calcLabel" data-note="gap" aria-expanded="false" aria-controls="calc-noteA"><span id="calc-gapL">До маржин-колла</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
     <strong id="calc-gap">—</strong><span id="calc-gapWord"></span>
    </div>
   </div>
   <div id="calc-bar" class="calcBar" aria-hidden="true">
    <i id="calc-zone2"></i><i id="calc-zone"></i><i id="calc-fill"></i>
    <i id="calc-tick2"></i><i id="calc-tick"></i><i id="calc-ghost" hidden></i>
   </div>
   <p class="calcNote" id="calc-noteA" hidden></p>
   <div class="calcPair">
    <div>
     <button class="calcLabel" data-note="mc" aria-expanded="false" aria-controls="calc-noteB"><i class="mid"></i><span>Маржин-колл</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
     <b id="calc-mcP">—</b><small id="calc-mcSub"></small><small class="calcWas" id="calc-mcWas"></small>
    </div>
    <div>
     <button class="calcLabel" data-note="liq" aria-expanded="false" aria-controls="calc-noteB"><i class="low"></i><span>Ликвидация</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
     <b id="calc-liqP">—</b><small id="calc-liqSub"></small><small class="calcWas" id="calc-liqWas"></small>
    </div>
   </div>
   <div id="calc-graceRow" class="flex" hidden>
    <button class="calcLabel" data-note="grace" aria-expanded="false" aria-controls="calc-noteB"><span>Отсрочка до 24 ч · 93 %</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
    <b id="calc-graceP">—</b>
   </div>
   <p class="calcNote" id="calc-noteB" hidden></p>
   <div class="calcPair calcDivider">
    <div>
     <button class="calcLabel" data-note="be" aria-expanded="false" aria-controls="calc-noteBe"><span>Безубыток в BTC</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
     <b id="calc-be">—</b><small id="calc-beSub"></small>
     <button id="calc-setOwn" aria-controls="calc-own" hidden>Указать свои BTC</button>
     <small class="calcWas" id="calc-beWas"></small>
    </div>
    <div>
     <button class="calcLabel" data-note="beUsd" aria-expanded="false" aria-controls="calc-noteBe" aria-label="Безубыток в долларах"><span>Безубыток в $</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
     <b id="calc-beUsd">—</b><small id="calc-beUsdSub"></small>
     <button id="calc-setEntry" aria-controls="calc-entry" hidden>Указать цену входа</button>
     <small class="calcWas" id="calc-beUsdWas"></small>
    </div>
   </div>
   <p class="calcNote" id="calc-noteBe" hidden></p>
   <div class="calcDivider">
    <button class="calcLabel" data-note="left" aria-expanded="false" aria-controls="calc-noteLeft"><span>Если закрыть долг сейчас</span><svg aria-hidden="true"><use href="#i-help"/></svg></button>
    <div class="calcPair">
     <div><b id="calc-left">—</b><small id="calc-leftSub"></small></div>
     <div><b id="calc-leftUsd">—</b><small id="calc-leftUsdSub"></small></div>
    </div>
   </div>
   <p class="calcNote" id="calc-noteLeft" hidden></p>
  </section>
  <section class="panel explore" id="calc-what" aria-label="Докупка и залог">
   <details id="calc-plan">
    <summary><svg aria-hidden="true"><use href="#i-tune"/></svg><span>Докупка и залог<small id="calc-planSummary"></small></span><svg aria-hidden="true"><use href="#i-down"/></svg></summary>
    <div class="planFields">
   <div class="flex">
    <h2 id="calc-buyL"><button class="calcInfo" data-note="buy" aria-expanded="false" aria-controls="calc-noteC" aria-label="Как работает докупка на заём"><span id="calc-label-buy">Докупка</span><svg aria-hidden="true"><use href="#i-help"/></svg></button></h2>
    <label for="calc-buy" class="value"><input id="calc-buy" aria-labelledby="calc-label-buy" inputmode="decimal" autocomplete="off" enterkeyhint="done"><small>BTC</small></label>
   </div>
   <p class="notice" id="calc-noteC" hidden></p>
   <div id="calc-slider">
    <input id="calc-buyRange" type="range" min="0" max="1" step="0.01" value="0" aria-label="Докупить на заём, BTC" aria-describedby="calc-limits calc-capLim">
    <i id="calc-oneTick" hidden></i><i id="calc-limTick" hidden></i>
   </div>
   <div class="calcPair" id="calc-limits">
    <div><small>Разовый заём</small><b id="calc-onceBtc">—</b><small id="calc-onceUsd"></small></div>
    <div><small>Серия займов</small><b id="calc-multiBtc">—</b><small id="calc-multiUsd"></small></div>
   </div>
   <label class="flex" id="calc-backRow" hidden>
    <span id="calc-backLbl">Вернуть BTC в залог</span>
    <input id="calc-back" type="checkbox" role="switch">
   </label>
    </div>
   </details>
   <p class="hint" id="calc-capFx"></p><p class="hint" id="calc-capLim"></p>
  </section>
 </div>
</div>
<footer>Расчёт без комиссий и будущих процентов. <button data-guide>О расчёте и данных</button></footer>
<div id="calc-live" role="status" aria-atomic="true"></div>
<dialog closedby="any" id="calc-loanDialog" aria-label="Позиция и условия займа">
 <div class="modalHead"><h2>Параметры расчёта</h2><button class="icon" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>
 <div class="modalBody" id="calc-loanSlot"></div>
 <div class="modalFoot"><button class="primary" id="calc-loanDone">Готово</button></div>
</dialog>
<dialog closedby="any" id="calc-helpDialog" aria-label="Как работает калькулятор">
 <div class="modalHead"><h2>Как считать</h2><button class="icon" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>
 <div class="modalBody guide">
  <h3>Позиция</h3>
  <p>Введите BTC в залоге и на кошельке, долг с уже начисленными процентами и количество вложенных вами монет. Для тысяч используйте пробел. Точка и запятая отделяют дробную часть. Для расчёта в долларах укажите среднюю цену входа за 1 BTC.</p>
  <h3>Риск</h3>
  <p>LTV показывает, какую долю учтённой стоимости залога составляет долг. Жёлтая отметка на шкале означает маржин-колл, красная — ликвидацию. Кружок при докупке показывает прежний LTV. Нажмите на название показателя, чтобы прочесть пояснение.</p>
  <p>Нажмите на курс BTC, чтобы зафиксировать цену для расчёта. Спотовая котировка может отличаться от индексной цены биржи. Проверьте долю учёта и пороги в условиях своего займа.</p>
  <h3>Безубыток</h3>
  <p>Первый курс показывает, когда после погашения долга останется столько BTC, сколько вы вложили. Второй показывает, когда восстановится стоимость ваших вложений в долларах. Расчёт не включает будущие проценты и комиссии.</p>
  <h3>Докупка</h3>
  <p>Откройте «Докупка и залог». Сдвиньте ползунок или введите количество BTC. Весь новый заём идёт на покупку монет, которые сразу попадают в залог. Переключатель переносит в залог все BTC с кошелька. Сброс отменяет эти два действия. Для Binance Flex в расчёте действуют лимиты долга 6,5 млн USDT и залога 15 млн USD. При превышении лимита результат показывает только теоретический итог.</p>
  <h3>Данные и допущения</h3>
  <p>Суммы не отправляются на сервер. Расчёт предполагает 1 USDT ≈ 1 USD. Пороги и лимиты проверьте в своём займе.</p>
  <p>Позиция, биржа, курс и пороги Flex общие для обоих разделов. Изменения сохраняются в этом браузере. Пробная покупка и перевод с кошелька остаются в калькуляторе до перезагрузки. В «Сценариях» можно сравнить несколько вариантов с процентами и расходами.</p>
 </div>
</dialog>
 </section>
 <section id="scenarioPane" aria-label="Сценарии займа" hidden>
 <div class="layout">
  <aside class="position" id="position">
   <button id="openLoan" class="panel mobileLoan" aria-haspopup="dialog">
    <span class="titleline"><b>Позиция</b><span class="action">Изменить <svg><use href="#i-edit"/></svg></span></span>
    <span id="loanSummary" class="sub">Получаем цену…</span>
    <span id="miniRisk" class="miniRisk"></span>
   </button>
   <div id="dock">
    <div class="panel formbox" id="loanForm">
     <details id="testPrices">
      <summary><svg aria-hidden="true"><use href="#i-levels"/></svg><span>Цель и цены<small id="checkLevels"></small></span><svg aria-hidden="true"><use href="#i-down"/></svg></summary>
      <div id="goalField"></div>
      <p class="hint" id="goalHint"></p>
      <button class="link" id="useOwn" hidden>Приравнять к вложениям</button>
      <div id="testFields"></div>
     </details>
     <button id="startTerms" class="setupOnly" aria-haspopup="dialog"><svg aria-hidden="true"><use href="#i-tune"/></svg><span>Условия займа<small id="startRate"></small></span><svg aria-hidden="true"><use href="#i-next"/></svg></button>
     <div id="inputError" class="notice warn" role="alert" hidden></div>
     <div id="loanNow"></div>
     <button class="primary start setupOnly" id="start">Рассчитать сценарии<svg aria-hidden="true"><use href="#i-next"/></svg></button>
    </div>
   </div>
  </aside>
  <div class="workspace">
   <div class="panel blank" id="blank">
    <h2 id="blankTitle">Получаем курс BTC</h2><p class="sub" id="blankCopy">Можно указать цену вручную.</p>
    <button id="resolve" class="primary">Указать цену</button>
   </div>
   <div id="results" hidden>
    <section class="result" id="result" aria-labelledby="selected">
     <div class="flex resultTop">
      <div><small id="counter"></small><h2 id="selected"></h2></div>
      <div class="arrows">
       <button class="icon prev" aria-label="Предыдущий сценарий" id="prev"><svg><use href="#i-next"/></svg></button>
       <button class="icon" aria-label="Следующий сценарий" id="next"><svg><use href="#i-next"/></svg></button>
      </div>
     </div>
     <div class="flex horizon">
      <button id="editTerms" aria-haspopup="dialog" aria-controls="termsDialog"><svg aria-hidden="true"><use href="#i-tune"/></svg><span id="rateSummary"></span></button>
      <label class="picker periodPick"><select id="period" aria-label="Период прогноза"></select><svg><use href="#i-down"/></svg></label>
     </div>
     <div id="metrics"></div>
     <div class="resultButtons">
      <button id="compare" aria-haspopup="dialog"><svg><use href="#i-compare"/></svg>Сравнить</button>
      <button id="toSteps"><span id="stepsText">Шаги</span><svg><use href="#i-next"/></svg></button>
     </div>
    </section>
    <div class="panel explore" id="explore">
     <div class="tabs" role="tablist" aria-label="Варианты расчёта">
      <button id="tab-list" role="tab" aria-controls="list" aria-selected="true">Сценарии</button>
      <button id="tab-steps" role="tab" aria-controls="steps" aria-selected="false" tabindex="-1">Шаги</button>
      <button id="tab-pledge" role="tab" aria-controls="pledge" aria-selected="false" tabindex="-1">Залог</button>
     </div>
     <section role="tabpanel" aria-labelledby="tab-list" id="list">
      <div class="listTop"><span>Сценарий<br>Докупка и шаги</span><span>Цена возврата<br><span id="riskAt"></span></span></div>
      <div id="choices"></div>
      <button type="button" class="link whole" id="create"><svg><use href="#i-plus"/></svg><span>Свой сценарий<small>Покупки и планка маржин-колла</small></span></button>
     </section>
     <section role="tabpanel" aria-labelledby="tab-steps" id="steps" hidden>
      <div class="sectionHead"><h3 id="stepName"></h3><button class="link" id="editSteps"><svg><use href="#i-edit"/></svg>Изменить</button></div>
      <p id="stepNote" class="sub"></p>
      <div id="stepsInfo"></div>
     </section>
     <section role="tabpanel" aria-labelledby="tab-pledge" id="pledge" hidden>
      <h3>Сколько перевести в залог</h3><p class="sub" id="pledgeNote"></p>
      <div class="flex rangeLabel"><output id="quantity" for="slider"></output><span class="sub" id="free"></span></div>
      <input id="slider" type="range" min="0" max="100" step="1" value="50" aria-label="Доля кошелька в залог">
      <div id="ticks"></div>
      <div id="limits"></div>
      <details><summary>Все варианты залога<svg><use href="#i-down"/></svg></summary><div id="amounts"></div></details>
     </section>
    </div>
   </div>
  </div>
 </div>
 <footer>Позиция и пороги Flex сохранятся. Остальные настройки сценариев сбросятся при обновлении. <button data-guide>О расчёте и данных</button></footer>
 </section>
</main>
<dialog closedby="any" id="clearDialog" aria-labelledby="clearHeading" aria-describedby="clearCopy">
 <div class="modalHead"><h2 id="clearHeading">Очистить общую позицию?</h2><button class="icon" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>
 <div class="modalBody"><p class="sub" id="clearCopy"></p></div>
 <div class="modalFoot"><button class="outline" data-close autofocus>Отмена</button><button class="primary" id="clearConfirm">Очистить</button></div>
</dialog>
<dialog closedby="any" id="loanDialog" aria-label="Позиция и цель">
 <div class="modalHead"><h2>Позиция и цель</h2><button class="icon" data-close aria-label="Закрыть"><svg><use href="#i-close"/></svg></button></div>
 <div class="modalBody" id="loanSlot"></div>
 <div class="modalFoot"><button class="primary" id="loanDone">Готово</button></div>
</dialog>
<dialog closedby="any" id="termsDialog" aria-labelledby="termsHeading">
 <div class="modalHead"><h2 id="termsHeading">Условия займа</h2><button class="icon" data-close aria-label="Закрыть"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>
 <div class="modalBody">
  <label class="picker productPicker"><select id="loanType" aria-label="Тип займа"><option value="flex">Flex · бессрочный</option><option value="fixed">Фиксированная ставка</option></select><svg aria-hidden="true"><use href="#i-down"/></svg></label>
  <p class="hint" id="typeHint"></p>
  <div id="rateFields"></div>
  <label class="field" id="termField" hidden><span>Срок займа</span><span class="picker"><select id="fixedTerm"></select><svg aria-hidden="true"><use href="#i-down"/></svg></span></label>
  <div id="estimate" hidden></div>
  <div id="riskFields"></div>
  <details id="settings">
   <summary><span id="termsTitle">Пороги</span><svg aria-hidden="true"><use href="#i-down"/></svg></summary>
   <div id="thresholdFields"></div>
   <p class="hint" id="termsHint"></p>
   <button class="link" id="defaults"><svg aria-hidden="true"><use href="#i-reset"/></svg>Вернуть пороги биржи</button>
  </details>
 </div>
 <div class="modalFoot"><p class="notice warn" role="alert" id="termsError" hidden></p><button class="primary" id="termsDone">Готово</button></div>
</dialog>
<dialog closedby="any" id="quoteDialog" aria-label="Выбор цены">
 <div class="modalHead"><h2>Цена BTC</h2><button class="icon" data-close aria-label="Закрыть"><svg><use href="#i-close"/></svg></button></div>
 <div class="modalBody">
  <p class="sub" id="quoteHint"></p>
  <p class="hint" id="quoteTime">Котировка получена в <time id="stamp"></time> по местному времени</p>
  <form id="quoteForm" novalidate><label class="vertical">Курс для расчёта, $<input id="manual" autocomplete="off" inputmode="decimal" enterkeyhint="done"></label>
  <p class="bad" role="alert" id="manualError"></p></form>
 </div>
 <div class="modalFoot"><button class="outline" id="goLive">Живой курс</button><button class="primary" id="applyPrice" form="quoteForm" type="submit">Зафиксировать</button></div>
</dialog>
<dialog closedby="any" id="compareDialog" aria-label="Сравнение двух сценариев">
 <div class="modalHead"><h2>Сравнить сценарии</h2><button class="icon" data-close aria-label="Закрыть"><svg><use href="#i-close"/></svg></button></div>
 <div class="modalBody">
  <div class="dual compareSelect">
   <label>Сценарий А<span class="pickBox"><span id="nameA" aria-hidden="true"></span><svg aria-hidden="true"><use href="#i-down"/></svg><select id="pickA"></select></span></label>
   <label>Сценарий Б<span class="pickBox"><span id="nameB" aria-hidden="true"></span><svg aria-hidden="true"><use href="#i-down"/></svg><select id="pickB"></select></span></label>
  </div>
  <div id="comparison"></div>
 </div>
</dialog>
<dialog closedby="any" id="editDialog" aria-label="Редактор шагов">
 <div class="modalHead"><h2>Свой сценарий</h2><button class="icon" data-close aria-label="Закрыть"><svg><use href="#i-close"/></svg></button></div>
 <div class="modalBody">
  <p class="sub">Укажите перевод с кошелька и покупку на заём. Для каждого шага выберите максимально допустимую цену маржин-колла.</p>
  <p class="hint" id="initialLimit"></p>
  <div id="draft"></div><button id="add" class="link whole"><svg><use href="#i-plus"/></svg>Добавить шаг</button>
  <p class="bad" id="draftError" role="alert"></p>
 </div>
 <div class="modalFoot"><button class="outline" data-close>Отмена</button><button class="primary" id="save">Рассчитать</button></div>
</dialog>
<dialog closedby="any" id="helpDialog" aria-label="Как считаются сценарии">
 <div class="modalHead"><h2>Как считать</h2><button class="icon" data-close aria-label="Закрыть"><svg><use href="#i-close"/></svg></button></div>
 <div class="modalBody guide">
  <h3>Позиция и цель</h3>
  <p>Укажите залог, BTC вне залога и долг с уже начисленными процентами. Цель — сколько монет вы хотите оставить после погашения. Переводы с кошелька не увеличивают общее число BTC.</p>
  <h3>Цены</h3>
  <p>Источник — спот BTC/USDT выбранной биржи. Курс обновляется каждые 5 секунд. Нажмите на цену, чтобы зафиксировать её или вернуться к котировкам. Смена биржи включает живой курс и меняет условия займа. Индексную цену и условия проверьте на бирже.</p>
  <p>Нажмите на подчёркнутую сумму в карточке сценария, чтобы изменить цену выхода, цель в BTC или цену падения. Введённые суммы не отправляются на сервер.</p>
  <p>Позиция, биржа, курс и пороги Flex общие для обоих разделов. Для тысяч используйте пробел, для дробной части — точку или запятую. Изменения сохраняются в этом браузере. В «Цель и цены» можно задать другую цель возврата. Она не меняет вложенные BTC. После обновления страницы цель снова равна вложенным BTC. Пробные шаги и настройки сценариев, кроме порогов Flex, сбрасываются.</p>
  <p>Цена выхода нужна для расчёта остатка монет. Цена падения проверяет риск. Начальные уровни для проверки заданы на 30 % ниже и 50 % выше исходной цены. Их можно изменить. Запас в 5 % означает, что маржин-колл должен быть на 5 % ниже цены падения.</p>
  <h3>Сценарии</h3>
  <p>Выберите вариант или листайте стрелками. Белая черта на шкале отмечает цену падения, кружок — курс последнего шага или исходный курс. В разделе «Позиция» показан риск сейчас.</p>
  <p>Во вкладке «Шаги» можно изменить покупки. Все приобретённые монеты добавляются в залог. Вкладка «Залог» отдельно проверяет перевод монет из исходного кошелька с покупкой по исходному курсу.</p>
  <h3>Планка маржин-колла</h3>
  <p>Откройте «Свой сценарий» или выберите «Шаги» и «Изменить». Планка — верхняя граница цены маржин-колла, которую вы задаёте для проверки. Исходная планка учитывает цену падения и запас ниже неё. На любом шаге можно указать другую цену или процент снижения от курса шага. При запасе 20 % планка равна 80 % курса. Дополнительный запас к ней не применяется.</p>
  <p>Перенос планки сам по себе не меняет долг, залог и безубыток. Если нужен дополнительный залог, укажите перевод с кошелька. Сумма «Ещё» рассчитана после всех введённых операций до этого шага. Не складывайте её с нехваткой на предыдущих шагах. Переводы не увеличивают число ваших BTC.</p>
  <p>На каждом шаге отдельно проверяется возврат к цене падения. Даже при соблюдении новой планки такой откат может привести к ликвидации. Карточка результата показывает последний шаг. В готовых вариантах с запасом 15 % и 20 % на росте рассчитывается предельная докупка. При редактировании цены и объёмы фиксируются. У вариантов с отскоком сохранится проверка падения перед шагом. Снимите отметку, если хотите смоделировать прямой переход к цене шага.</p>
  <h3>Возврат и долг</h3>
  <p>Остаток в BTC равен всем монетам за вычетом долга, делённого на цену выхода после расходов. Цена возврата равна долгу, делённому на разницу между общим числом монет и целью с поправкой на расходы при продаже. При положительном долге и количестве BTC не больше цели такой цены нет.</p>
  <p>Для покупки q BTC по цене P нужно q × P / (1 − f) USDT, где f — доля расходов на сделку. По умолчанию расходы нулевые. 1 USDT ≈ 1 USD.</p>
  <h3>Flex · бессрочный заём</h3>
  <p>Ставка плавающая. Binance добавляет проценты к долгу каждую минуту, Bybit — каждый час. Здесь 9 % годовых — редактируемое допущение для прогноза. Актуальную ставку смотрите на бирже.</p>
  <p>В режиме «Сейчас» будущие проценты равны нулю. Выберите период в карточке сценария или задайте число дней в условиях займа. Перед первым действием по текущему курсу проверяется долг на сегодня. Для следующих шагов и прогноза модель применяет среднюю годовую ставку ко всему долгу, включая докупки, с начала периода. Если вы докупаете позже, проценты по ним могут быть меньше.</p>
  <h3>Фиксированная ставка</h3>
  <p>Укажите долг к погашению. Проценты по нему уже удержаны при выдаче. Для каждой докупки модель делит нужную сумму на (1 − годовая ставка в долях × дни / 365). Разница удерживается сразу. При досрочном возврате удержание сохраняется.</p>
  <p>Предполагается одинаковый срок для всех новых займов, погашение вовремя и доступность заявок. Смешанные ставки, продление и штрафы не учитываются. Для оценки риска все суммы и BTC складываются. Если на бирже займы изолированы, проверьте каждый залог отдельно.</p>
  <h3>Риск и ограничения</h3>
  <p>LTV — отношение долга к учитываемой стоимости залога. Курс срабатывания порога равен долгу, делённому на количество BTC в залоге, долю учёта и порог. При маржин-колле биржа может потребовать пополнить залог или вернуть часть долга. При ликвидации результат продажи заранее неизвестен.</p>
  <p>Для Binance Flex в модели лимит займа 6,5 млн USDT и залога 15 млн USD. Для фиксированного займа Binance приняты минимум заявки 50 000 и лимит 150 млн USDT. Доля учёта BTC задаётся вручную. При залоге свыше 750 млн USD проверьте ступенчатые коэффициенты.</p>
  <p>Для Bybit учтена доля стоимости BTC, индивидуальные лимиты не моделируются. Укажите весь залог и все долги по криптозаймам с обеспечением только в BTC. При стандартных порогах Bybit с 93 % LTV возможна отсрочка до 24 часов, с 95 % — немедленная ликвидация.</p>
  <p>Повторные займы предполагают, что каждая покупка попадает в залог до следующего займа и курс не меняется. Лимиты биржи, задержки внесения средств, изменения ставок и курс исполнения могут повлиять на результат.</p>
  <p><a href="https://www.binance.com/en/support/faq/detail/1c9dddb774054983992b8977ae36577a" target="_blank" rel="noreferrer">Binance Flex</a> · <a href="https://www.binance.com/en/support/faq/detail/ef79793754c74ea3976169b2be426424" target="_blank" rel="noreferrer">Binance Fixed</a> · <a href="https://www.bybit.com/en/help-center/article/Introduction-to-Crypto-Loans" target="_blank" rel="noreferrer">Условия Bybit</a></p>
 </div>
</dialog>
`;

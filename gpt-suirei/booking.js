(() => {
  const rooms = [
    { id: 'keiryu', ja: '渓流の間', en: 'Keiryu', area: 78, rate: 68000 },
    { id: 'mori', ja: '森の間', en: 'Mori', area: 62, rate: 52000 },
    { id: 'tsuki', ja: '月の間', en: 'Tsuki', area: 96, rate: 86000 },
  ];

  // Dates are integer days in Japan, independent of the guest's time zone and DST.
  const DAY = 86400000;
  const todayInJapan = () => Math.floor((Date.now() + 9 * 3600000) / DAY);
  const date = (day) => new Date(day * DAY);
  function monthStart(day, shift = 0) {
    const d = date(day);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + shift, 1) / DAY;
  }
  function shiftMonth(day, delta) {
    const month = monthStart(day, delta);
    return Math.min(month + date(day).getUTCDate() - 1, monthStart(month, 1) - 1);
  }

  const panel = document.createElement('dialog');
  panel.id = 'stay-planner';
  panel.setAttribute('aria-labelledby', 'stay-title');
  panel.setAttribute('aria-describedby', 'stay-demo');
  const get = (selector) => panel.querySelector(selector);
  const icons = {
    close: 'M4 4L20 20M4 20L20 4',
    arrow: 'M2 12H22M15 5L22 12L15 19',
    back: 'M22 12H2M9 5L2 12L9 19',
    prev: 'M15 5L8 12L15 19',
    next: 'M9 5L16 12L9 19',
    down: 'M5 9L12 16L19 9',
    plus: 'M3 12H21M12 3V21',
    minus: 'M3 12H21',
    check: 'M3 12L9 18L21 5',
  };
  const icon = (name) =>
    `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.3" fill="none"><path d="${icons[name]}"/></svg>`;
  const iconButton = (action, label) =>
    `<button data-do="${action}" class="sp-icon" aria-label="${label}">${icon(action)}</button>`;

  let lang,
    today,
    arrival,
    departure,
    adults = 2,
    filter,
    selected,
    month,
    pickingEnd,
    step;
  const t = (ja, en) => (lang === 'en' ? en : ja);
  const fmtDate = (day, options) =>
    date(day).toLocaleDateString(t('ja-JP', 'en-GB'), { ...options, timeZone: 'UTC' });
  const fullDate = (day) => fmtDate(day, { dateStyle: 'full' });
  const shortDate = (day) =>
    t(
      date(day).toISOString().slice(0, 10).replaceAll('-', '.'),
      fmtDate(day, { year: 'numeric', month: 'short', day: 'numeric' })
    );
  const yen = (value) => '¥' + value.toLocaleString('en-US');
  const total = (room) => yen(room.rate * adults * (departure - arrival));
  const nights = () => {
    const n = departure - arrival;
    return t(`${n}泊`, `${n} night${n === 1 ? '' : 's'}`);
  };
  const guests = () => t(`大人${adults}名`, `${adults} adult${adults === 1 ? '' : 's'}`);
  const details = () => [nights(), guests(), t('1室', '1 room')].join(t('　·　', ' · '));
  const roomLabel = (room) => t(room.ja, room.en);
  const meal = () => t('夕食・朝食付き', 'Dinner and breakfast');
  const bath = () => t('露天風呂付き', 'Private open-air bath');
  const demo = () =>
    t('デモサイトのため、実際のご予約はできません。', 'This is a demo. No reservation will be made.');
  const checkin = () => t('チェックイン', 'Check-in');
  const checkout = () => t('チェックアウト', 'Check-out');
  const roomPhoto = (room) => `<img src="assets/${room.id}.webp" alt="">`;
  const primary = (action, text, symbol) =>
    `<button class="sp-primary" data-do="${action}">${text}${icon(symbol)}</button>`;

  function searchForm() {
    const weekdays = t(
      ['日', '月', '火', '水', '木', '金', '土'],
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    );
    return `<div class="sp-dates">
      <button data-do="arrival"><span>${checkin()}</span><strong></strong></button>
      <div class="sp-duration"><span></span>${icon('arrow')}</div>
      <button data-do="departure"><span>${checkout()}</span><strong></strong></button>
    </div>
    <div class="sp-calendar">
      <div class="sp-month">
        ${iconButton('prev', t('前の月', 'Previous month'))}
        <h3 id="stay-month" aria-live="polite"></h3>
        ${iconButton('next', t('次の月', 'Next month'))}
      </div>
      <table role="grid" aria-labelledby="stay-month" aria-multiselectable="true">
        <thead><tr>${weekdays.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <div class="sp-options">
      <div>
        <label for="stay-room">${t('客室タイプ', 'Room type')}</label>
        <div class="sp-select">
          <select id="stay-room">
            <option value="">${t('すべての客室', 'All rooms')}</option>
            ${rooms.map((r) => `<option value="${r.id}" ${r.id === filter ? 'selected' : ''}>${roomLabel(r)}</option>`).join('')}
          </select>
          ${icon('down')}
        </div>
      </div>
      <div>
        <span>${t('ご宿泊人数（1室）', 'Guests (1 room)')}</span>
        <div class="sp-guests">
          ${iconButton('minus', t('大人を減らす', 'Remove one adult'))}
          <output aria-live="polite"></output>
          ${iconButton('plus', t('大人を増やす', 'Add one adult'))}
        </div>
      </div>
    </div>`;
  }

  function updateGuests() {
    get('.sp-guests output').textContent = guests();
    get('[data-do="minus"]').disabled = adults === 1;
    get('[data-do="plus"]').disabled = adults === 2;
  }

  function calendar(focusDay) {
    const active = pickingEnd ? departure || arrival + 1 : arrival;
    const nextMonth = monthStart(month, 1);
    const firstAllowed = pickingEnd ? arrival + 1 : today;
    const tabStop = Math.max(firstAllowed, month, active >= nextMonth ? month : active);
    const dayIndex = date(month).getUTCDay();
    let html = '';
    const cells = Math.ceil((nextMonth - month + dayIndex) / 7) * 7;
    for (let i = 0; i < cells; i++) {
      const d = month + i - dayIndex;
      if (i % 7 === 0) html += '<tr>';
      if (d < month || d >= nextMonth) {
        html += '<td></td>';
      } else {
        const end = d === departure;
        const start = d === arrival;
        const inRange = d > arrival && d < departure;
        const label = (start ? checkin() + ' ' : end ? checkout() + ' ' : '') + fullDate(d);
        html += `<td aria-selected="${inRange || start || end}" class="${start ? 'sp-start' : end ? 'sp-end' : inRange ? 'sp-in' : ''}">
          <button aria-label="${label}" data-day="${d}" tabindex="${(focusDay ?? tabStop) === d ? 0 : -1}"
            ${d === today ? 'aria-current="date"' : ''} ${d < firstAllowed ? 'disabled' : ''}>${date(d).getUTCDate()}</button></td>`;
      }
      if (i % 7 === 6) html += '</tr>';
    }
    get('tbody').innerHTML = html;
    get('tbody').classList.toggle('sp-range', !!departure);
    get('#stay-month').textContent = fmtDate(month, { month: 'long', year: 'numeric' });
    get('[data-do="prev"]').disabled = month <= monthStart(firstAllowed);
    for (const [key, day, pressed] of [
      ['arrival', arrival, !pickingEnd],
      ['departure', departure, pickingEnd],
    ]) {
      const button = get(`[data-do="${key}"]`);
      button.setAttribute('aria-pressed', String(pressed));
      button.querySelector('strong').textContent = day ? shortDate(day) : t('日付を選択', 'Select a date');
    }
    get('.sp-duration span').textContent = departure ? nights() : '';
    get('[data-do="search"]').disabled = !departure;
    if (focusDay != null) get(`[data-day="${focusDay}"]`)?.focus({ preventScroll: true });
  }

  function chooseDate(day) {
    if (pickingEnd) {
      departure = day;
      pickingEnd = false;
      get('[role="status"]').textContent = checkout() + ' ' + fullDate(day) + ' ' + nights();
      calendar(day);
    } else {
      arrival = day;
      departure = null;
      pickingEnd = true;
      month = monthStart(day + 1);
      get('[role="status"]').textContent =
        checkin() +
        ' ' +
        fullDate(day) +
        ' ' +
        t('チェックアウト日をお選びください。', 'Select a check-out date.');
      calendar(day + 1);
    }
  }

  panel.addEventListener('keydown', (event) => {
    if (!event.target.matches('[data-day]')) return;
    const d = +event.target.dataset.day;
    const weekday = date(d).getUTCDay();
    const days = {
      ArrowLeft: d - 1,
      ArrowRight: d + 1,
      ArrowUp: d - 7,
      ArrowDown: d + 7,
      PageDown: shiftMonth(d, 1),
      PageUp: shiftMonth(d, -1),
      Home: d - weekday,
      End: d + 6 - weekday,
    };
    if (!Object.hasOwn(days, event.key)) return;
    event.preventDefault();
    const next = Math.max(pickingEnd ? arrival + 1 : today, days[event.key]);
    month = monthStart(next);
    calendar(next);
    get('[data-day]:focus')?.scrollIntoView({ block: 'nearest' });
  });

  function results() {
    const matches = rooms.filter((room) => !filter || room.id === filter);
    return `<div class="sp-summary">
        <strong>${shortDate(arrival)} ${icon('arrow')} ${shortDate(departure)}</strong>
        <span>${details()}</span>
      </div>
      <p class="sp-note">${t('全室露天風呂付き　｜　総額（夕朝食・税込）', 'Each room has a private open-air bath. Totals include dinner, breakfast and tax.')}</p>
      <div class="sp-choices">
        ${matches
          .map(
            (room) => `<button data-room="${room.id}">
          ${roomPhoto(room)}
          <span><strong>${roomLabel(room)}</strong><small>${room.area} m²</small><b>${total(room)}</b></span>
          ${icon('arrow')}
        </button>`
          )
          .join('')}
      </div>
      ${filter ? `<button class="sp-all" data-do="all">${t('すべての客室を表示', 'Show all rooms')}</button>` : ''}`;
  }

  function planRows() {
    return [
      [checkin(), shortDate(arrival)],
      [checkout(), shortDate(departure)],
      [t('ご宿泊', 'Stay'), details()],
      [t('お食事', 'Meals'), meal()],
    ];
  }
  const priceLabel = () => t('合計（税込）', 'Total incl. tax');
  const breakdown = () => `${yen(selected.rate)} × ${guests()} × ${nights()}`;

  function review() {
    return `<article class="sp-review">
      ${roomPhoto(selected)}
      <div class="sp-name"><h3>${roomLabel(selected)}</h3><span>${selected.area} m²　·　${bath()}</span></div>
      <dl>${planRows()
        .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
        .join('')}</dl>
      <div class="sp-total"><span>${priceLabel()}</span><strong>${total(selected)}</strong></div>
      <p class="sp-note">${breakdown()}</p>
    </article>`;
  }

  function show(next) {
    step = next;
    const title = [
      t('ご宿泊予約', 'Plan your stay'),
      t('客室を選ぶ', 'Choose a room'),
      t('ご宿泊プラン', 'Your stay plan'),
    ][step];
    const back = step === 1 ? t('条件を変更', 'Edit search') : t('客室を選び直す', 'Change room');
    const action =
      step === 0
        ? primary('search', t('空室を検索', 'Check availability'), 'arrow')
        : step === 2
          ? primary('finish', t('閉じる', 'Close'), 'check')
          : '';
    panel.innerHTML = `<div class="sp-head">
        ${step === 0 ? '<span class="sp-wordmark">SUIREI</span>' : `<button class="sp-back" data-do="back">${icon('back')}${back}</button>`}
        ${iconButton('close', t('閉じる', 'Close'))}
        <h2 id="stay-title" tabindex="-1" autofocus>${title}</h2>
      </div>
      <div class="sp-body">${[searchForm, results, review][step]()}</div>
      <div class="sp-foot">${action}<p id="stay-demo">${demo()}</p></div>
      <span role="status"></span>`;
    if (step === 0) {
      pickingEnd = false;
      month = monthStart(arrival);
      calendar();
      updateGuests();
    }
    if (panel.open) get('#stay-title').focus({ preventScroll: true });
  }

  function dismiss() {
    if (panel.classList.contains('sp-leaving')) return;
    panel.classList.add('sp-leaving');
    const finish = () => {
      panel.close();
      panel.classList.remove('sp-leaving');
    };
    const animation = panel.getAnimations().find((a) => a.animationName === 'sp-exit');
    if (animation) animation.finished.then(finish, finish);
    else finish();
  }

  panel.addEventListener('cancel', (event) => {
    event.preventDefault();
    dismiss();
  });
  panel.addEventListener('change', (event) => {
    if (event.target.id === 'stay-room') filter = event.target.value;
  });
  let onBackdrop = false;
  panel.addEventListener('pointerdown', (event) => {
    onBackdrop = event.target === panel && event.clientX < panel.getBoundingClientRect().left;
  });
  panel.addEventListener('click', (event) => {
    if (event.target === panel && onBackdrop) return dismiss();
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { do: action, day, room } = button.dataset;
    if (day) return chooseDate(Number(day));
    if (room) {
      selected = rooms.find((r) => r.id === room);
      return show(2);
    }
    switch (action) {
      case 'close':
        dismiss();
        break;
      case 'back':
        show(step - 1);
        break;
      case 'arrival':
      case 'departure':
        pickingEnd = action === 'departure';
        month = monthStart(pickingEnd ? departure || arrival + 1 : arrival);
        calendar();
        break;
      case 'prev':
      case 'next':
        month = monthStart(month, action === 'next' ? 1 : -1);
        calendar();
        break;
      case 'plus':
      case 'minus':
        adults = action === 'plus' ? 2 : 1;
        updateGuests();
        get(adults === 2 ? '[data-do="minus"]' : '[data-do="plus"]').focus();
        break;
      case 'all':
        filter = '';
        show(1);
        break;
      case 'search':
        show(1);
        break;
      case 'finish':
        dismiss();
        break;
    }
  });

  window.openBooking = (language = 'ja', roomId) => {
    if (panel.open) return;
    lang = language === 'en' ? 'en' : 'ja';
    panel.lang = lang;
    today = todayInJapan();
    if (!(arrival >= today)) arrival = today + 1;
    if (!(departure > arrival)) departure = arrival + 1;
    filter = rooms.some((r) => r.id === roomId) ? roomId : '';
    if (!panel.isConnected) document.body.append(panel);
    show(0);
    panel.showModal();
  };
})();

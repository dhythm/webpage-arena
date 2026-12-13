(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const cycle = (n, total) => (n + total) % total;
  const number = (n) => String(n + 1).padStart(2, '0');
  const menu = $('#menu');
  const header = $('#header');
  const gallery = $('#gallery');
  const details = $('#details');
  const lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lang = 'ja';
  const t = (ja, en) => (lang === 'ja' ? ja : en);

  // Reuse the header elements in the menu and footer so the two languages agree.
  for (const part of ['footer', '#menu']) {
    $(part + ' .brand').innerHTML = $('#header .brand').innerHTML;
    $(part + ' nav').innerHTML = $('.navigation').innerHTML;
  }
  $('footer .reserve').innerHTML = $('#header .reserve').innerHTML;
  $('.menu-foot').append($('.language').cloneNode(true), $('.reserve').cloneNode(true));
  $('.menu-toggle').onclick = () => menu.showModal();
  all('#menu nav a').forEach((a) => (a.onclick = () => menu.close()));
  all('.dismiss').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
  all('[data-book]').forEach(
    (b) =>
      (b.onclick = () => {
        if (menu.open) menu.close();
        window.openBooking(lang, b.dataset.book);
      })
  );

  const scenes = [
    {
      ja: ['静けさに、', '心ほどける。', '翠嶺を知る'],
      en: ['In the hush', 'of the valley.', 'Discover Suirei'],
      href: '#about',
    },
    {
      ja: ['川の音で、', '目を覚ます。', '客室をみる'],
      en: ['A room', 'by the river.', 'Explore the rooms'],
      href: '#rooms',
    },
    {
      ja: ['湯に浮かぶ、', '朝の山並み。', '温泉をみる'],
      en: ['A bath', 'in the clouds.', 'Explore the baths'],
      href: '#onsen',
    },
  ];
  let scene = 0;
  function showScene(next, animate = false) {
    scene = cycle(next, scenes.length);
    const data = scenes[scene];
    all('.scene').forEach((image, i) => image.classList.toggle('active', i === scene));
    const [one, two, cta] = data[lang];
    $('h1 span').textContent = one;
    $('h1 span + span').textContent = two;
    $('.explore').href = data.href;
    $('.explore span').textContent = cta;
    $('.counter span').textContent = number(scene);
    $('.counter i').style.setProperty('--index', scene);
    $('.hero').dataset.scene = scene;
    if (!animate || lowMotion.matches) return;
    all('h1 span, .explore').forEach((el, i) => {
      el.getAnimations().forEach((anim) => anim.cancel());
      el.animate(
        [
          { opacity: 0, translate: '0 14px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 740, delay: 90 * i, easing: 'cubic-bezier(.2,.7,.24,1)', fill: 'backwards' }
      );
    });
  }

  function setCarousel(selector, advance, swipeRegion) {
    $(selector + ' .prev').onclick = () => advance(-1);
    $(selector + ' .next').onclick = () => advance(1);
    $(selector).addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        advance(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    let start;
    const surface = $(swipeRegion);
    surface.addEventListener(
      'touchstart',
      (e) => {
        start = e.touches.length === 1 && !e.target.closest('button, a') ? e.touches[0] : null;
      },
      { passive: true }
    );
    surface.addEventListener(
      'touchend',
      (e) => {
        if (!start || e.touches.length) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) advance(dx > 0 ? -1 : 1);
        start = null;
      },
      { passive: true }
    );
  }
  setCarousel('.hero', (delta) => showScene(scene + delta, true), '.hero');

  const sound = $('.sound');
  const audio = $('audio');
  // Keep the pause control within reach when the player scrolls out of view.
  const mute = document.createElement('button');
  mute.className = 'mute';
  mute.setAttribute('aria-label', '環境音を止める');
  mute.dataset.label = 'Stop ambient sound';
  mute.append($('.wave').cloneNode(true));
  mute.hidden = true;
  header.after(mute);
  let fade;
  let soundOn = false;
  function playSound(on) {
    cancelAnimationFrame(fade);
    soundOn = on;
    sound.setAttribute('aria-pressed', String(on));
    mute.hidden = !on;
    $('.sound b').textContent = on ? 'On' : 'Off';
    if (on && audio.paused) {
      audio.volume = 0;
      audio.play().catch(() => {
        if (soundOn) playSound(false);
      });
    }
    const from = audio.volume;
    const target = on ? 0.44 : 0;
    const start = performance.now();
    const blend = (time) => {
      const progress = Math.min(1, Math.max(0, time - start) / (on ? 1250 : 460));
      audio.volume = from + (target - from) * progress;
      if (progress < 1) fade = requestAnimationFrame(blend);
      else if (!on) audio.pause();
    };
    fade = requestAnimationFrame(blend);
  }
  sound.onclick = () => playSound(!soundOn);
  mute.onclick = () => playSound(false);
  window.addEventListener('pagehide', () => {
    if (soundOn) {
      playSound(false);
      audio.pause();
    }
  });

  const rooms = [
    {
      id: 'keiryu',
      area: 78,
      ja: '窓のすぐ下を流れる清流。低い椅子に腰を下ろすと、対岸の青もみじが手に届きそうなほど近くに。',
      en: 'Settle into a low chair by the window. Across the stream, the maple leaves are almost close enough to touch.',
    },
    {
      id: 'mori',
      area: 62,
      ja: '苔の庭に続く、静かな一室。障子を開ければ、杉木立を抜けた柔らかな光が畳の上に落ちます。',
      en: 'Slide the screens aside to reveal a quiet moss garden. The morning light filters through the cedars and falls across the tatami.',
    },
    {
      id: 'tsuki',
      area: 96,
      ja: '二方の窓を開け放ち、山々を一望する最上階の特別室。日が暮れたら、広いテラスで月の出を待ちます。',
      en: 'Our top-floor suite opens onto the mountains on two sides. At dusk, step onto the terrace to watch the moon rise.',
    },
  ];
  const tabs = all('.tabs button');
  let roomIndex = 0;
  function selectRoom(next) {
    roomIndex = cycle(next, rooms.length);
    const room = rooms[roomIndex];
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === roomIndex ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === roomIndex));
    });
    all('.room-photo img').forEach((img, i) => img.classList.toggle('current', i === roomIndex));
    $('.room-photo').dataset.photos = roomIndex + 2;
    $('#room-info').setAttribute('aria-labelledby', tabs[roomIndex].id);
    $('#room-info .prose').textContent = room[lang];
    $('.room-spec').textContent =
      room.area + t('㎡　／　1〜2名　／　露天風呂付き', ' m²   /   1–2 guests   /   Private open-air bath');
    $('#room-info button').dataset.book = room.id;
  }
  tabs.forEach((tab, i) => (tab.onclick = () => selectRoom(i)));
  $('.tabs').addEventListener('keydown', (e) => {
    const positions = { ArrowLeft: roomIndex - 1, ArrowRight: roomIndex + 1, Home: 0, End: rooms.length - 1 };
    if (!(e.key in positions)) return;
    e.preventDefault();
    selectRoom(positions[e.key]);
    tabs[roomIndex].focus();
  });

  // The gallery and room selector share the same photograph order.
  const photos = [
    ['suirei', '夕暮れの翠嶺', 'Suirei at dusk'],
    ['arrival', '中庭を望む渡り廊下', 'The garden walkway'],
    ['keiryu', '渓流の間', 'Keiryu'],
    ['mori', '森の間', 'Mori'],
    ['tsuki', '月の間', 'Tsuki'],
    ['bath', '朝霧の露天風呂', 'A morning bath in the mist'],
    ['kaiseki', '飛騨牛の炭火焼き', 'Charcoal-grilled Hida beef'],
  ];
  let photo = 0;
  function viewPhoto(index) {
    photo = cycle(index, photos.length);
    const [file, ja, en] = photos[photo];
    const img = $('.stage img');
    img.src = 'assets/' + file + '.webp';
    img.alt = t(ja, en);
    $('.gallery-controls p').textContent = img.alt;
    $('.gallery-controls small').textContent = number(photo) + '  /  ' + number(photos.length - 1);
    if (!lowMotion.matches) img.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 460 });
  }
  all('[data-photos]').forEach(
    (button) =>
      (button.onclick = () => {
        viewPhoto(Number(button.dataset.photos));
        gallery.showModal();
      })
  );
  setCarousel('#gallery', (delta) => viewPhoto(photo + delta), '.stage');
  $('.stage').onclick = (e) => {
    if (e.target === $('.stage')) gallery.close();
  };

  const guides = {
    bath: {
      title: ['温泉のご案内', 'Bathing guide'],
      chapter: 'Hot Springs',
      rows: [
        ['泉質', '単純温泉', 'Spring type', 'Simple thermal spring'],
        ['露天風呂', '朝 5:30 – 10:00　夕 15:00 – 23:00', 'Open-air bath', '5:30–10 am and 3–11 pm'],
        ['内湯', '朝 5:30 – 10:00　夕 15:00 – 24:00', 'Indoor bath', '5:30–10 am and 3 pm–midnight'],
        ['客室露天風呂', 'ご滞在中いつでも', 'Private bath', 'Any time during your stay'],
      ],
      note: [
        '温泉はご宿泊の方専用です。大浴場にはタオルと湯上がりのお飲み物をご用意しています。',
        'Baths are reserved for overnight guests. Towels and refreshments are provided at the main bath.',
      ],
    },
    dining: {
      title: ['山里の会席', 'Mountain kaiseki'],
      chapter: 'Sample Menu',
      rows: [
        ['先付', 'こごみと独活の胡麻和え', 'First bite', 'Fiddleheads and udo in sesame dressing'],
        ['御椀', '若竹椀　木の芽', 'Soup', 'Bamboo shoot and wakame with sansho leaf'],
        ['造里', '飛騨サーモン　山葵', 'Sashimi', 'Hida salmon and wasabi'],
        ['焼物', '岩魚の塩焼き　蕗味噌', 'Grill', 'Salt-grilled char with butterbur miso'],
        ['強肴', '飛騨牛の炭火焼き　山の野菜', 'Main', 'Charcoal-grilled Hida beef and vegetables'],
        ['食事', '山菜の土鍋ご飯　赤出汁', 'Rice', 'Clay-pot mountain rice and red miso soup'],
        ['甘味', '飛騨牛乳の葛寄せ　黒蜜', 'Sweet', 'Chilled Hida milk pudding and cane syrup'],
      ],
      note: [
        '春の夕食の一例です。季節や仕入れによりお献立は変わります。夕食、朝食ともに個室のお食事処でお楽しみください。',
        'A sample spring dinner. The menu changes with the seasons and daily produce. Both breakfast and dinner are served in private dining rooms.',
      ],
    },
  };
  all('[data-details]').forEach(
    (button) =>
      (button.onclick = () => {
        const info = guides[button.dataset.details];
        $('#details .chapter').textContent = info.chapter;
        $('#detail-title').textContent = t(...info.title);
        $('#details dl').innerHTML = info.rows
          .map(([ja, j, en, e]) => '<div><dt>' + t(ja, en) + '</dt><dd>' + t(j, e) + '</dd></div>')
          .join('');
        $('#details .prose').textContent = t(...info.note);
        details.showModal();
        details.scrollTop = 0;
      })
  );
  details.onclick = (e) => {
    const box = details.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      details.close();
  };

  const translations = all('[data-en]').map((el) => [el, el.innerHTML]);
  const attributes = all('[data-alt], [data-label]').map((el) => {
    const attr = el.dataset.alt ? 'alt' : 'aria-label';
    return [el, attr, el.getAttribute(attr), el.dataset.alt || el.dataset.label];
  });
  function language(next) {
    lang = next;
    document.documentElement.lang = lang;
    document.title = t('翠嶺 SUIREI ｜ 奥飛騨温泉郷', 'Suirei — A ryokan in Okuhida, Japan');
    translations.forEach(([el, text]) => (el.innerHTML = t(text, el.dataset.en)));
    attributes.forEach(([el, attr, ja, en]) => el.setAttribute(attr, t(ja, en)));
    all('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    selectRoom(roomIndex);
    showScene(scene);
  }
  all('[data-lang]').forEach((b) => (b.onclick = () => language(b.dataset.lang)));
  selectRoom(0);
  showScene(0);

  let heroHeight = $('.hero').offsetHeight;
  const updateHeader = () => {
    header.classList.toggle('solid', scrollY > 100);
    header.classList.toggle('past-player', scrollY > heroHeight - 120);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener(
    'resize',
    () => {
      heroHeight = $('.hero').offsetHeight;
      updateHeader();
    },
    { passive: true }
  );
  if ('IntersectionObserver' in window && !lowMotion.matches) {
    const reveal = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('entered');
            reveal.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px 45px' }
    );
    all('[data-reveal]').forEach((el) => reveal.observe(el));
  }
})();

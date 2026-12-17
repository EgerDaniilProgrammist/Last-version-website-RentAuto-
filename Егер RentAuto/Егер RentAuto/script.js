
const $ = s => document.querySelector(s);
const scrollToEl = s => $(s).scrollIntoView({ behavior: 'smooth' });

const modal = document.createElement('dialog');
modal.className = 'modal';
document.body.append(modal);

function openModal(title, text, fields = [], action = 'OK', onSubmit) {
  modal.innerHTML = '<form><button type="button" class="modal_close">✕</button><h3></h3><p></p></form>';
  const form = modal.firstChild;
  form.querySelector('h3').textContent = title;
  form.querySelector('p').textContent = text;
  fields.forEach(([type, hint]) => {
    const input = document.createElement('input');
    Object.assign(input, { type, placeholder: hint, required: true });
    form.append(input);
  });
  const ok = document.createElement('button');
  ok.className = 'modal_ok';
  ok.textContent = action;
  form.append(ok);
  form.querySelector('.modal_close').onclick = () => modal.close();
  form.onsubmit = e => {
    e.preventDefault();
    modal.close();
    if (onSubmit) onSubmit();
  };
  modal.showModal();
}

const done = text => () => openModal('Готово', text);

const [pickup, ret] = document.querySelectorAll('.booking input[type="date"]');
pickup.min = ret.min = new Date().toLocaleDateString('sv-SE');
pickup.onchange = () => (ret.min = pickup.value);

$('.booking_button').onclick = () => {
  const place = $('.booking input[type="text"]').value.trim();
  if (!place || !pickup.value || !ret.value)
    return openModal('Заполните поиск', 'Укажите место и обе даты.');
  if (ret.value < pickup.value)
    return openModal('Проверьте даты', 'Возврат не может быть раньше получения.');
  openModal('Ваш поиск', `${place}: ${pickup.value} — ${ret.value}`, [],
    'Показать машины', () => scrollToEl('.cars'));
};

const sections = {
  'Home': '.header', 'Rental deals': '.cars', 'How it work': '.steps',
  'Why choose us': '.why', 'Download': '.download', 'Car': '.cars',
  'Packages': '.cars', 'Priceline': '.cars'
};
const sites = {
  Facebook: 'https://www.facebook.com', Instagram: 'https://www.instagram.com',
  YouTube: 'https://www.youtube.com'
};

document.addEventListener('click', e => {
  const el = e.target.closest('a, .phone_round');
  if (!el) return;
  const href = el.getAttribute('href') || '';
  if (/^(tel|mailto):/.test(href)) return;
  e.preventDefault();

  const name = el.textContent.trim();
  const label = el.getAttribute('aria-label');

  if (el.matches('.header__logo, .footer_logo')) scrollToEl('.header');
  else if (name === 'Sign in')
    openModal('Вход', 'Демо: данные никуда не отправляются.',
      [['email', 'Email'], ['password', 'Пароль']], 'Войти', done('Вы вошли (демо).'));
  else if (name === 'Sign up')
    openModal('Регистрация', 'Демо: данные никуда не отправляются.',
      [['text', 'Имя'], ['email', 'Email'], ['password', 'Пароль']], 'Создать', done('Аккаунт создан (демо).'));
  else if (el.matches('.cars_button')) {
    const car = el.closest('.cars_item').querySelector('.cars_name').textContent;
    openModal(`Аренда ${car}`, 'Оставьте контакты.',
      [['text', 'Имя'], ['tel', 'Телефон']], 'Забронировать', done(`Заявка на ${car} принята (демо).`));
  }
  else if (el.matches('.cars_more'))
    openModal('Все автомобили', 'Пока в каталоге только эти 4 машины.');
  else if (/Google Play/.test(name)) window.open('https://play.google.com', '_blank');
  else if (/App Store/.test(name)) window.open('https://www.apple.com/app-store/', '_blank');
  else if (sites[label]) window.open(sites[label], '_blank');
  else if (label === 'Back') scrollToEl('.cars');
  else if (label === 'Favorite') el.classList.toggle('is-favorite');
  else if (sections[name]) scrollToEl(sections[name]);
  else openModal(name, 'Этот раздел пока в разработке.');
});

(function () {
    const viewport = document.querySelector('.reviews_viewport');
    const track = document.querySelector('.reviews_track');
    if (!viewport || !track) return;

    const originals = Array.from(track.children);
    for (let i = 0; i < 3; i++) {
        originals.forEach((card) => {
            const clone = card.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            track.appendChild(clone);
        });
    }

    let step = 0, setWidth = 0, base = 0;
    let current = 0, target = 0;
    let idleTimer = null;
    let dragging = false, startX = 0, startTarget = 0;

    function measure() {
        const cards = track.children;
        step = cards[1].offsetLeft - cards[0].offsetLeft;
        setWidth = step * originals.length;
        base = viewport.clientWidth / 2 - cards[0].offsetWidth / 2 - setWidth;
    }

    function snap() {
        target = Math.round(target / step) * step;
    }

    function wrap() {
        while (current >= setWidth) { current -= setWidth; target -= setWidth; startTarget -= setWidth; }
        while (current < 0)         { current += setWidth; target += setWidth; startTarget += setWidth; }
    }

    function render() {
        current += (target - current) * 0.14;
        wrap();
        track.style.transform = 'translate3d(' + (base - current) + 'px,0,0)';
        requestAnimationFrame(render);
    }

    viewport.addEventListener('wheel', function (e) {
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        target += delta;
        clearTimeout(idleTimer);
        idleTimer = setTimeout(snap, 140);
    }, { passive: false });

    viewport.addEventListener('pointerdown', function (e) {
        dragging = true;
        startX = e.clientX;
        startTarget = target;
        viewport.classList.add('is-dragging');
        viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        target = startTarget - (e.clientX - startX);
    });
    function endDrag() {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove('is-dragging');
        snap();
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    viewport.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { target += step; e.preventDefault(); }
        if (e.key === 'ArrowLeft')  { target -= step; e.preventDefault(); }
    });

    window.addEventListener('resize', function () { measure(); snap(); });
    window.addEventListener('load', measure);
    measure();
    render();
})();
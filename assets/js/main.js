(function () {
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (n, d = 0) => n.toLocaleString('en-MY', { minimumFractionDigits: d, maximumFractionDigits: d });

  const nav = $('nav');
  const scrolledClasses = ['bg-white/85', 'backdrop-blur-md', 'border-forest/10', 'shadow-sm'];
  const onScroll = () => {
    const scrolled = window.scrollY > 8 || !$('mobile-nav').classList.contains('hidden');
    scrolledClasses.forEach((c) => nav.classList.toggle(c, scrolled));
    nav.classList.toggle('border-transparent', !scrolled);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const menuBtn = $('menu-btn');
  const mobileNav = $('mobile-nav');
  const setMenu = (open) => {
    mobileNav.classList.toggle('hidden', !open);
    menuBtn.setAttribute('aria-expanded', String(open));
    onScroll();
  };
  menuBtn.addEventListener('click', () => setMenu(mobileNav.classList.contains('hidden')));
  mobileNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  onScroll();

  const countUp = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    if (reduceMotion) { el.textContent = fmt(target, decimals); return; }
    const start = performance.now();
    const duration = 1200;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)), decimals);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 80 + 'ms';
      revealObserver.observe(el);
    });

    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countUp(entry.target);
        countObserver.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach((el) => countObserver.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  const plans = [
    { max: 375, name: 'Essential', fee: 699, label: 'RM699/month' },
    { max: 750, name: 'Professional', fee: 999, label: 'RM999/month' },
    { max: Infinity, name: 'Enterprise', fee: 2499, label: 'from RM2,499/month' },
  ];
  const calc = () => {
    const tonnes = +$('c-tonnes').value;
    const loss = +$('c-loss').value;
    const reduction = +$('c-red').value;
    const price = +$('c-price').value;
    const savedKgPerMonth = tonnes * 1000 * (loss / 100) * (reduction / 100);
    const monthly = savedKgPerMonth * price;
    const plan = plans.find((p) => tonnes < p.max);
    $('v-tonnes').textContent = fmt(tonnes) + ' tonnes';
    $('v-loss').textContent = fmt(loss, loss % 1 ? 1 : 0) + '%';
    $('v-red').textContent = reduction + '%';
    $('v-price').textContent = 'RM' + fmt(price, 2) + ' / kg';
    $('o-month').textContent = 'RM' + fmt(Math.round(monthly));
    $('o-year').textContent = 'RM' + fmt(Math.round(monthly * 12));
    $('o-tonnes').textContent = fmt((savedKgPerMonth * 12) / 1000, 1).replace(/\.0$/, '') + ' tonnes';
    $('o-plan').textContent = plan.name + ' · ' + plan.label;
    $('o-roi').textContent = fmt(monthly / plan.fee, 1) + '×';
  };
  if ($('c-tonnes')) {
    ['c-tonnes', 'c-loss', 'c-red', 'c-price'].forEach((id) => $(id).addEventListener('input', calc));
    calc();
  }

  const pilotForm = $('pilot-form');
  if (pilotForm) {
    const toast = $('toast');
    let toastTimer;
    pilotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = new FormData(e.target).get('name').trim().split(' ')[0];
      toast.textContent = 'Thanks, ' + name + '. This is a prototype, so nothing was sent.';
      toast.classList.remove('opacity-0', 'translate-y-4');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.add('opacity-0', 'translate-y-4'), 4000);
      e.target.reset();
    });
  }
})();

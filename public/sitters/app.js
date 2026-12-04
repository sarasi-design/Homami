/* =========================================================================
   MEDIA — the only place to change section visuals.
   For each slot and each pet:
     img    still image (also the poster while a video loads)        required
     stack  image used under 1024px, if it needs a different crop     optional
     video  looping .mp4 (muted, no sound needed)                     optional
     replayEvery  seconds to rest on the last frame between plays,    optional
                  or [min, max] for a different random rest each time
     transparent  the video has a see-through background (.webm); browsers that
                  can't show that (Safari, iPhone and iPad) keep the still image   optional
     videoMinWidth  only play the video from this screen width up     optional
     alt    description (leave '' for decorative images)
   A cat entry can be left out: that slot keeps the dog version.
   Steps 01-04 aren't slots: each is a scene of separate layers (phone, toy, bed, card...) written in index.html.
   Cat mode switches on by itself as soon as at least one cat entry exists.
   ========================================================================= */
const MEDIA = {
  hero: {
    // the park photo: inside the lawn island from 1024px up (wide), in the wave-edged card below that
    dog: { img: 'assets/hero-photo-1420.webp', wide: 'assets/hero-island.webp', alt: '' }
  },
  founding: {
    dog: { img: 'assets/s-founding.webp', alt: 'A smiling corgi wearing a sparkly pink collar.' }
  },
  'hero-dog': {
    // the corgi in front of the hero photo: pants, tilts its head and comes back to the same pose (5 s)
    // plays once, then rests on the still pose for 10-20 s (a different pause each time) before playing again
    dog: { img: 'assets/hero-corgi.webp', video: 'assets/hero-corgi.webm', transparent: true, replayEvery: [10, 20], alt: '' }
  },
  'stage-dog': {
    dog: { img: 'assets/corgi-portrait.webp', alt: '' }
  }
};

{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const motionOK = () => !motionQuery.matches && !saveData;
  // see-through .webm video plays in Chrome, Edge and Firefox. Safari and every iPhone/iPad browser (all WebKit)
  // would show it on a black box, so there the slot keeps its still image.
  const ua = navigator.userAgent;
  const webkitOnly = /AppleWebKit/.test(ua) && (!/Chrome|Chromium|Edg|OPR/.test(ua) || /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
  const transparentVideoOK = !webkitOnly && !!document.createElement('video').canPlayType('video/webm; codecs="vp9"');

  // ---------- toast ----------
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  };
  $$('[data-toast]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); toast(el.dataset.toast); }));

  // ---------- storage (may be unavailable) ----------
  const tryGet = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const trySet = (s, k, v) => { try { s.setItem(k, v); } catch (e) {} };
  const local = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const session = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();

  // ---------- media slots: image, or video over its poster ----------
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h3v12H4zM9 2h3v12H9z" fill="currentColor"/></svg>';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => {
      const v = en.target;
      v._visible = en.isIntersecting;
      // while a video is resting between plays (see replayEvery) it stays on its last frame
      if (en.isIntersecting && !v.dataset.userPaused && !v.dataset.resting && motionOK()) v.play().catch(() => {});
      else v.pause();
    });
  }, { threshold: 0.15 }) : null;

  const setVideo = (slot, src, replayEvery) => {
    let v = $('video', slot), btn = $('.vid-toggle', slot) || (slot.closest('[aria-hidden="true"]') && $('.hero > .vid-toggle'));
    if (!src || !motionOK()) {
      if (v) { io && io.unobserve(v); v.remove(); }
      if (btn) btn.remove();
      slot.classList.remove('playing');
      return;
    }
    if (v && v.getAttribute('src') === src) return;
    if (!v) {
      v = document.createElement('video');
      v.muted = true; v.loop = !replayEvery; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.addEventListener('playing', () => slot.classList.add('playing'));
      if (replayEvery) {
        // play once, rest on the last frame, then play again after `replayEvery` seconds (or a random time in [min, max])
        v.addEventListener('ended', () => {
          v.dataset.resting = '1';
          clearTimeout(v._rest);
          v._rest = setTimeout(() => {
            delete v.dataset.resting;
            v.currentTime = 0;
            if (v._visible && !v.dataset.userPaused && motionOK()) v.play().catch(() => {});
          }, (Array.isArray(replayEvery) ? replayEvery[0] + Math.random() * (replayEvery[1] - replayEvery[0]) : replayEvery) * 1000);
        });
      }
      v.addEventListener('error', () => { slot.classList.remove('playing'); v.remove(); btn && btn.remove(); });
      slot.appendChild(v);
      btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'vid-toggle'; btn.setAttribute('aria-label', 'Pause animation'); btn.innerHTML = PAUSE;
      btn.addEventListener('click', () => {
        if (v.dataset.userPaused) {
          delete v.dataset.userPaused;
          if (!v.dataset.resting) v.play().catch(() => {});
          btn.innerHTML = PAUSE; btn.setAttribute('aria-label', 'Pause animation');
        } else { v.dataset.userPaused = '1'; v.pause(); btn.innerHTML = PLAY; btn.setAttribute('aria-label', 'Play animation'); }
      });
      // the hero scene is aria-hidden, so its button lives on the hero itself
      (slot.closest('[aria-hidden="true"]') ? slot.closest('.hero') || slot : slot).appendChild(btn);
      io && io.observe(v);
    }
    const img = $('img', slot);
    if (img && img.naturalWidth) v.style.setProperty('--ar', img.naturalWidth + ' / ' + img.naturalHeight);
    else if (img) img.addEventListener('load', () => v.style.setProperty('--ar', img.naturalWidth + ' / ' + img.naturalHeight), { once: true });
    v.poster = img ? (img.currentSrc || img.src) : '';
    v.src = src;
  };

  const renderSlot = (slot, pet) => {
    const entry = MEDIA[slot.dataset.media];
    if (!entry) return;
    const m = entry[pet] || entry.dog;
    const img = slot.tagName === 'IMG' ? slot : $('img', slot);
    const source = slot.tagName === 'IMG' ? null : $('source', slot);
    if (img && img.getAttribute('src') !== m.img) img.src = m.img;
    if (img) img.alt = m.alt || '';
    if (source) source.srcset = m.wide || m.stack || m.img;
    const wideEnough = !m.videoMinWidth || window.matchMedia(`(min-width:${m.videoMinWidth}px)`).matches;
    const canShow = !m.transparent || transparentVideoOK;
    if (slot.tagName !== 'IMG') setVideo(slot, wideEnough && canShow ? m.video : null, m.replayEvery);
  };

  const catReady = Object.values(MEDIA).some(e => e.cat);
  const applyPet = (pet) => {
    if (pet === 'cat' && !catReady) pet = 'dog';
    document.documentElement.dataset.pet = pet;
    $$('[data-media]').forEach(s => renderSlot(s, pet));
    $$('.mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === pet)));
  };
  applyPet(document.documentElement.dataset.pet || 'dog');

  $$('.mode button').forEach(b => b.addEventListener('click', () => {
    const pet = b.dataset.mode;
    if (pet === 'cat' && !catReady) {
      b.setAttribute('aria-pressed', 'true');
      $$('.mode button').forEach(x => { if (x !== b) x.setAttribute('aria-pressed', 'false'); });
      toast('Cat mode is coming soon. Dogs for now!');
      setTimeout(() => applyPet('dog'), 1400);
      return;
    }
    trySet(local, 'hm-pet', pet);
    applyPet(pet);
  }));
  $$('.lang button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.lang === 'es') toast('Español is coming soon.');
  }));

  // ---------- dog bands that slide with the scroll ----------
  const bands = $$('.band');
  let ticking = false;
  const updateBands = () => {
    ticking = false;
    const vh = window.innerHeight;
    const small = window.innerWidth < 700;
    bands.forEach(el => {
      if (!motionOK()) { el.style.backgroundPositionX = '0px'; return; }
      const r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const cs = getComputedStyle(el);
      const tw = parseFloat(cs.getPropertyValue('--tw')) || 1104;
      const bh = parseFloat(cs.getPropertyValue('--bh')) || el.clientHeight;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const tile = el.clientHeight * (tw / bh);
      const square = tile / 6;                       // one square of the pattern
      const travel = square * (small ? 0.5 : 1);     // subtle: about one square in total
      const dir = Number(el.dataset.dir) || 1;
      el.style.backgroundPositionX = ((p - 0.5) * travel * dir).toFixed(1) + 'px';
    });
  };
  if (bands.length) {
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(updateBands); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateBands();
  }
  const onMotionChange = () => { updateBands(); applyPet(document.documentElement.dataset.pet || 'dog'); };
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
  const wideQuery = window.matchMedia('(min-width:1024px)');
  if (wideQuery.addEventListener) wideQuery.addEventListener('change', () => applyPet(document.documentElement.dataset.pet || 'dog'));

  // ---------- steps 01 and 04: play a short entrance once, when the picture is well into view ----------
  // 01: the price cards pop in one after another. 04: the dog bed slides in, the card drops onto it, the friends' faces bubble up.
  // The CSS only hides things once .will-play is on, so without JavaScript (or with reduced motion) everything just shows.
  const playOnce = (box, bottomMargin) => {
    if (!box || !motionOK() || !('IntersectionObserver' in window)) return;
    box.classList.add('will-play');
    new IntersectionObserver(([en], obs) => {
      if (en.isIntersecting) { box.classList.add('in'); obs.disconnect(); }
    }, { threshold: 0.3, rootMargin: `0px 0px -${bottomMargin}% 0px` }).observe(box);   // well into view, not just peeking in
  };
  playOnce($('.pop') && $('.pop').parentElement, 35);   // 01 already peeks in under the hero at load: wait until it's well up
  playOnce($('.friends'), 15);

  // ---------- toys in the steps: the rope ball (02) and the rubber chicken (03) ----------
  const ball = $('.toy-ball');
  const chicken = $('.toy-chicken');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  // 02: the ball drops in from above and lands behind the phone. It follows the scroll, so it climbs back up if you
  // scroll up. It falls like a real ball: slow at first, then faster until it lands.
  const updateBall = () => {
    if (!ball) return;
    if (!motionOK()) { ball.style.removeProperty('--fall'); ball.style.removeProperty('--spin'); return; }
    const r = ball.parentElement.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -50 || r.top > vh + 50) return;
    const p = clamp((vh - r.top) / (vh * 0.65), 0, 1);   // 0: box just entering, 1: box well in view (landed)
    const left = 1 - p * p;
    const drop = parseFloat(getComputedStyle(ball).getPropertyValue('--drop')) || 150;   // % of the ball's height
    ball.style.setProperty('--fall', (-drop * left).toFixed(1) + '%');
    ball.style.setProperty('--spin', (-110 * left).toFixed(1) + 'deg');
  };
  // 03: the chicken leans with the scroll speed (left when scrolling down, a little right when scrolling up), then
  // springs back upright with a small rubbery wobble when the scroll stops.
  let tilt = 0, tiltVel = 0, speed = 0, lastT = 0, chickenRunning = false, chickenVisible = false;
  let lastScrollY = window.scrollY, lastScrollT = 0;
  const trackSpeed = () => {                               // scroll speed in px per second, from the scroll events
    const now = performance.now(), y = window.scrollY;
    if (lastScrollT && now - lastScrollT < 200) speed = speed * 0.5 + ((y - lastScrollY) / Math.max(8, now - lastScrollT)) * 1000 * 0.5;
    lastScrollY = y; lastScrollT = now;
  };
  const stepChicken = (t) => {
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    speed *= Math.pow(0.001, dt);                          // fades out within a few frames once the scroll stops
    const target = clamp(-speed * 0.006, -12, 6);          // degrees; negative leans left
    tiltVel += (140 * (target - tilt) - 5 * tiltVel) * dt;  // spring towards the target, lightly damped: it wobbles
    tilt += tiltVel * dt;
    if (Math.abs(tilt) < 0.05 && Math.abs(tiltVel) < 0.05 && Math.abs(speed) < 5) {
      tilt = tiltVel = speed = 0; chickenRunning = false; lastT = 0;
      chicken.style.removeProperty('--tilt');
      return;
    }
    chicken.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
    requestAnimationFrame(stepChicken);
  };
  const wakeChicken = () => {
    if (!chicken || !chickenVisible || !motionOK()) return;
    trackSpeed();
    if (chickenRunning) return;
    chickenRunning = true; lastT = 0;
    requestAnimationFrame(stepChicken);
  };
  if (chicken && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { chickenVisible = en.isIntersecting; }).observe(chicken.parentElement);
  }
  if (ball || chicken) {
    let toyTicking = false;
    window.addEventListener('scroll', () => {
      wakeChicken();
      if (!toyTicking) { toyTicking = true; requestAnimationFrame(() => { toyTicking = false; updateBall(); }); }
    }, { passive: true });
    window.addEventListener('resize', updateBall);
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', updateBall);
    updateBall();
  }

  // ---------- sign-up form ----------
  const form = $('#signup');
  if (form) {
    const provinces = ['A Coruña','Álava','Albacete','Alicante','Almería','Asturias','Ávila','Badajoz','Baleares','Barcelona','Bizkaia','Burgos','Cáceres','Cádiz','Cantabria','Castellón','Ceuta','Ciudad Real','Córdoba','Cuenca','Gipuzkoa','Girona','Granada','Guadalajara','Huelva','Huesca','Jaén','La Rioja','Las Palmas','León','Lleida','Lugo','Madrid','Málaga','Melilla','Murcia','Navarra','Ourense','Palencia','Pontevedra','Salamanca','Santa Cruz de Tenerife','Segovia','Sevilla','Soria','Tarragona','Teruel','Toledo','Valencia','Valladolid','Zamora','Zaragoza'];
    const sel = $('#province');
    provinces.sort((a, b) => a.localeCompare(b, 'es')).forEach(p => {
      const o = document.createElement('option'); o.value = p; o.textContent = p; sel.appendChild(o);
    });

    const TAKEN_EMAIL = 'sara@example.com';           // demo: shows the "already registered" state
    const FULL_PROVINCE = 'Barcelona';                 // demo: shows "founding spots taken"

    const rules = {
      first: v => v.trim() ? '' : 'Add your first name.',
      last: v => v.trim() ? '' : 'Add your last name.',
      email: v => {
        if (!v.trim()) return 'Add your email address.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'Enter a valid email address.';
        if (v.trim().toLowerCase() === TAKEN_EMAIL) return 'taken';
        return '';
      },
      province: v => v ? '' : 'Choose your province.',
      password: v => v.length >= 8 ? '' : 'Use at least 8 characters.'
    };
    const touched = new Set();
    const inputOf = name => form.querySelector(`[data-f="${name}"] input, [data-f="${name}"] select`);

    const show = (name) => {
      const field = form.querySelector(`[data-f="${name}"]`);
      const input = inputOf(name);
      const msg = rules[name](input.value);
      const err = field.querySelector('.err');
      const hint = field.querySelector('.hint');
      field.classList.toggle('bad', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      const ids = [hint && !msg ? hint.id : null, msg ? err.id : null].filter(Boolean);
      if (ids.length) input.setAttribute('aria-describedby', ids.join(' ')); else input.removeAttribute('aria-describedby');
      if (msg === 'taken') {
        err.textContent = 'You already have an account with this email. ';
        const a = document.createElement('a'); a.href = '#join'; a.textContent = 'Sign in';
        a.addEventListener('click', e => { e.preventDefault(); toast('Sign in is part of the app, not this prototype.'); });
        err.appendChild(a);
      } else if (msg) err.textContent = msg;
      return !msg;
    };

    Object.keys(rules).forEach(name => {
      const input = inputOf(name);
      input.addEventListener('blur', () => { if (input.value) touched.add(name); if (touched.has(name)) show(name); });
      input.addEventListener('input', () => { if (touched.has(name)) show(name); });
      input.addEventListener('change', () => { touched.add(name); show(name); });
    });

    const eye = $('.eye', form), pw = $('#password');
    eye.addEventListener('click', () => {
      const on = pw.type === 'password';
      pw.type = on ? 'text' : 'password';
      eye.setAttribute('aria-pressed', String(on));
      eye.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
      // closed eye while the password is hidden, open eye while it shows
      eye.querySelector('img').src = on ? 'assets/icon-eye-open.svg' : 'assets/icon-eye-closed.png';
    });

    const terms = $('#terms'), termsRow = $('#terms-row');
    const showTerms = () => {
      const bad = !terms.checked;
      termsRow.classList.toggle('bad', bad);
      terms.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) terms.setAttribute('aria-describedby', 'terms-err'); else terms.removeAttribute('aria-describedby');
      return !bad;
    };
    terms.addEventListener('change', () => { if (termsRow.classList.contains('bad')) showTerms(); });

    form.addEventListener('submit', e => {
      e.preventDefault();
      let firstBad = null;
      Object.keys(rules).forEach(name => {
        touched.add(name);
        if (!show(name) && !firstBad) firstBad = inputOf(name);
      });
      if (!showTerms() && !firstBad) firstBad = terms;
      if (firstBad) { firstBad.focus(); return; }
      trySet(session, 'hm-email', $('#email').value.trim());
      trySet(session, 'hm-province', sel.value);
      trySet(session, 'hm-full', sel.value === FULL_PROVINCE ? '1' : '0');
      window.location.href = 'confirm.html';
    });
  }

  // ---------- confirmation page ----------
  const done = $('#done');
  if (done) {
    const province = tryGet(session, 'hm-province') || 'Málaga';
    const email = tryGet(session, 'hm-email');
    const full = tryGet(session, 'hm-full') === '1';
    if (email) $('#sent').textContent = 'We sent a link to ' + email + '.';
    if (full) {
      $('#badge').remove();
      $('#intro').textContent = `The 50 founding spots in ${province} are already taken, but your account is ready. Bring your clients and let their recommendations bring you new ones.`;
    } else {
      $('#badge').textContent = 'Founding sitter · ' + province;
    }
  }

  // ---------- sign-up panel ----------
  const panel = $('#join-panel');
  const strip = $('.strip');
  const syncStripHeight = () => { if (strip) document.documentElement.style.setProperty('--strip-h', strip.offsetHeight + 'px'); };
  let heroCtaGone = false, formInView = false;
  const updateStrip = () => {
    if (!strip) return;
    const show = heroCtaGone && !formInView && !(panel && panel.open);
    strip.classList.toggle('show', show);
    strip.inert = !show;
  };
  if (panel) {
    const card = $('#signup'), home = $('#join'), panelStage = $('.stage', panel);
    const openPanel = () => {
      if (panel.open) return;
      panel.classList.remove('closing');
      panelStage.appendChild(card);          // one form: it moves into the panel and back
      panel.showModal();
      panel.scrollTop = 0;
      updateStrip();
    };
    const closePanel = () => {
      if (!panel.open || panel.classList.contains('closing')) return;
      const done = () => { panel.classList.remove('closing'); panel.close(); };
      if (!motionOK()) return done();
      panel.classList.add('closing');
      panel.addEventListener('animationend', done, { once: true });
      setTimeout(() => { if (panel.open && panel.classList.contains('closing')) done(); }, 500);
    };
    panel.addEventListener('close', () => { home.appendChild(card); updateStrip(); });
    panel.addEventListener('cancel', e => { e.preventDefault(); closePanel(); });   // Esc
    $('.panel-close', panel).addEventListener('click', closePanel);
    // every "Become a founding sitter" link opens the panel instead of jumping down the page
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href="#join"]');
      if (!a || a.dataset.toast || panel.contains(a)) return;
      e.preventDefault();
      openPanel();
    });
    if (location.hash === '#join') { history.replaceState(null, '', location.pathname + location.search); openPanel(); }
  }
  // the bottom bar slides up once the hero button has scrolled out of view
  const heroCta = $('.hero .cta-row .btn');
  if (strip && heroCta && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      heroCtaGone = !en.isIntersecting && en.boundingClientRect.top < 0;
      updateStrip();
    }).observe(heroCta);
    // ...and slides away again once the form at the bottom of the page comes into view
    const formSection = $('#join');
    if (formSection) new IntersectionObserver(([en]) => { formInView = en.isIntersecting; updateStrip(); }).observe(formSection);
    syncStripHeight();
    window.addEventListener('resize', syncStripHeight);
  }
}

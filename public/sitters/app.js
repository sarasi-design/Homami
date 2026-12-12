/* =========================================================================
   MEDIA — the only place to change section visuals.
   For each slot and each pet:
     img    still image (also the poster while a video loads)        required
     stack  image used under 1024px, if it needs a different crop     optional
     video  looping .mp4 (muted, no sound needed)                     optional
     replayEvery  seconds to rest on the last frame between plays,    optional
                  or [min, max] for a different random rest each time
     once   play one time and stay on the last frame (plays again when it comes back into view)   optional
     transparent  the video has a see-through background (.webm); browsers that
                  can't show that (Safari, iPhone and iPad) keep the still image   optional
     videoMinWidth  only play the video from this screen width up     optional
     alt    description (leave '' for decorative images)
     srcset sizes for the still, if it has more than one (optional)
   A cat entry can be left out: that slot keeps the dog version.
   Cat videos: make them with the same framing as the cat still (the video is laid exactly over the still),
   then add `video` (and `transparent` / `replayEvery` / `once`) to the cat entry. Nothing else to change.
   Steps 01-04 aren't slots: each is a scene of separate layers (phone, toy, bed, card...) written in index.html;
   the cat layers there are marked .cat-only, the dog ones .dog-only.
   The switch in the top bar is a plain light / dark theme switch (sun / moon). The dark theme is where the cats live:
   an easter egg, never named on the page (Sara, Dec 9). In code it's still "dog" = light and "cat" = dark
   (colours in styles.css, under :root[data-pet=cat]).
   ========================================================================= */
const MEDIA = {
  hero: {
    // the park photo: inside the lawn island from 1024px up (wide), in the wave-edged card below that
    dog: { img: 'assets/hero-photo-1420.webp', srcset: 'assets/hero-photo-1420.webp 1420w, assets/hero-photo-2840.webp 2840w', wide: 'assets/hero-island.webp', alt: '' },
    // a dark aquarium at night (Figma 13870:7430). Phones/tablets: as it shows on the 1728 page (0-1728 x 0-922).
    // Desktop: the same picture in the dog's island (3088 x 910), placed as in Figma, the room carried on to the island's ends.
    cat: { img: 'assets/cat/hero-aquarium-1200.webp', srcset: 'assets/cat/hero-aquarium-1200.webp 1200w, assets/cat/hero-aquarium.webp 1728w', wide: 'assets/cat/hero-island.webp', alt: '' }
  },
  'hero-dog': {
    // the corgi in front of the hero photo: pants, tilts its head and comes back to the same pose (5 s)
    // plays once, then rests on the still pose for 10-20 s (a different pause each time) before playing again
    dog: { img: 'assets/hero-corgi.webp', video: 'assets/hero-corgi.webm', transparent: true, replayEvery: [10, 20], alt: '' },
    // the Bengal seen from behind, watching the fish (Figma 13870:7432). Its bottom is hidden by the dark floor.
    cat: { img: 'assets/cat/hero-cat.webp', alt: '' }
  },
  founding: {
    // the corgi with the diamond collar: lifts its chin proudly, the diamond sparkles, pants, back to the same pose (6 s)
    // the video is the top of the frame only (the section cuts the dog at the chest): 360 x 480 of the 640 x 640 original, drawn 2x
    dog: { img: 'assets/founding-corgi.webp', video: 'assets/founding-corgi.webm', transparent: true, replayEvery: [10, 20], alt: 'A smiling corgi wearing a sparkly pink collar.' },
    // Cat-Media 05 (13890:7147): only the part above the section's bottom edge
    cat: { img: 'assets/cat/founding-cat.webp', alt: 'A Bengal cat with a sage-green bow, yawning wide.' }
  },
  'join-dog': {
    // the corgi by the sign-up form (short smooth coat, like the other corgis): wags its long tail and sits down (6 s), then stays sitting.
    // Plays again when the form comes back into view. A plain mp4 on pure white (the section is white), so it plays
    // everywhere, iPhone included, with its soft shadow.
    dog: { img: 'assets/join-corgi.webp', video: 'assets/join-corgi.mp4', once: true, alt: '' },
    // not in the Figma cat page yet: a Bengal grooming its paw (from Sara's cat pictures), on the dark section
    cat: { img: 'assets/cat/join-cat.webp', alt: '' }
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
  // (Edge plays them too: the "ears cut off" seen there on Dec 9 was the light/dark switch bug fixed on Dec 10, not Edge)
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

  const setVideo = (slot, src, replayEvery, once) => {
    let v = $('video', slot), btn = $('.vid-toggle', slot) || (slot.closest('[aria-hidden="true"]') && $('.hero > .vid-toggle'));
    if (!src || !motionOK()) {
      // stop it for good: a video taken out of the page can still play (its rest timer, or a late "playing" event),
      // and that would hide the still of the version now showing (Sara, Dec 9: the cat in the hero vanished)
      if (v) { io && io.unobserve(v); clearTimeout(v._rest); v._gone = true; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
      if (btn) btn.remove();
      slot.classList.remove('playing');
      return;
    }
    if (v && v.getAttribute('src') === src) return;
    if (!v) {
      v = document.createElement('video');
      v.muted = true; v.loop = !replayEvery && !once; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.addEventListener('playing', () => { if (!v._gone && v.isConnected) slot.classList.add('playing'); });
      // played once and done: the pause button has nothing left to pause
      if (once) { v.addEventListener('ended', () => { if (btn) btn.hidden = true; }); v.addEventListener('play', () => { if (btn) btn.hidden = false; }); }
      if (replayEvery) {
        // play once, rest on the last frame, then play again after `replayEvery` seconds (or a random time in [min, max])
        v.addEventListener('ended', () => {
          v.dataset.resting = '1';
          clearTimeout(v._rest);
          v._rest = setTimeout(() => {
            delete v.dataset.resting;
            v.currentTime = 0;
            if (!v._gone && v._visible && !v.dataset.userPaused && motionOK()) v.play().catch(() => {});
          }, (Array.isArray(replayEvery) ? replayEvery[0] + Math.random() * (replayEvery[1] - replayEvery[0]) : replayEvery) * 1000);
        });
      }
      v.addEventListener('error', () => { slot.classList.remove('playing'); v.remove(); btn && btn.remove(); });
      // the video's own shape is the truth (see the note further down)
      v.addEventListener('loadedmetadata', () => { if (v.videoWidth) v.style.setProperty('--ar', v.videoWidth + ' / ' + v.videoHeight); });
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
    // Until the video knows its size, it takes the still's shape. Careful after a switch between light and dark: the
    // still's src has just changed and, until the new picture has loaded, the browser still reports the old one's size
    // and address. Using those gave the dog video the square cat picture's shape (ears cut off at the top) and the cat
    // as its poster (Sara, Dec 10). So: only a fully loaded still counts, and the poster is the new src.
    const img = $('img', slot);
    const fromImg = () => { if (img.naturalWidth) v.style.setProperty('--ar', img.naturalWidth + ' / ' + img.naturalHeight); };
    if (img && img.complete && img.naturalWidth) fromImg();
    else if (img) { v.style.removeProperty('--ar'); img.addEventListener('load', fromImg, { once: true }); }
    v.poster = img ? img.src : '';
    v.src = src;
  };

  // Light theme, desktop: now and then two or three small birds fly over the trees, seen from above with their shadow
  // on the canopy below (Sara, Dec 12). They cross the strip above the corgi, from the top edge towards the right, in
  // bursts of wing beats and glides. Drawn in the page (no video): BIRDS.every = seconds between flocks (random in
  // between), BIRDS.size = wingspan in screen pixels at 1440px. Not on phones/tablets, not in the dark theme, not with
  // reduced motion; stopped off screen, in a background tab and with the hero's pause button (with the corgi).
  const BIRDS = { every: [6, 12], size: 36 };
  const BIRD_SVG = '<svg viewBox="-30 -30 60 60" aria-hidden="true">'
    + '<g class="w u"><path d="M2 -2C-2 -10-8 -20-12 -27C-6 -24 2 -16 7 -6Z"/></g>'
    + '<g class="w d"><path d="M2 2C-2 10-8 20-12 27C-6 24 2 16 7 6Z"/></g>'
    + '<path d="M-14 0L-20 -4L-19 0L-20 4Z"/><ellipse cx="0" cy="0" rx="10" ry="3.6"/><circle cx="10" cy="0" r="2.8"/></svg>';
  const birds = { on: false, timer: 0, anims: [] };
  function setBirds() {
    const layer = $('.hero-birds');
    if (!layer) return;
    const want = window.matchMedia('(min-width:1024px)').matches && motionOK() && document.documentElement.dataset.pet !== 'cat';
    birds.want = want;
    if (!want) { clearTimeout(birds.timer); birds.timer = 0; birds.anims.forEach(a => a.cancel()); birds.anims = []; layer.textContent = ''; return; }
    // the hero's pause button: the corgi's (set up by setVideo), or our own if the corgi has no video (Safari)
    let btn = $('.hero > .vid-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'vid-toggle'; btn.setAttribute('aria-label', 'Pause animation'); btn.innerHTML = PAUSE;
      btn.addEventListener('click', () => {
        const paused = btn.getAttribute('aria-label') === 'Play animation';
        btn.innerHTML = paused ? PAUSE : PLAY; btn.setAttribute('aria-label', paused ? 'Pause animation' : 'Play animation');
      });
      $('.hero').appendChild(btn);
    }
    const sync = () => {
      birds.on = btn.getAttribute('aria-label') !== 'Play animation';
      layer.classList.toggle('paused', !birds.on);
      birds.anims.forEach(a => birds.on ? a.play() : a.pause());
    };
    if (!btn._birds) { btn._birds = true; btn.addEventListener('click', sync); }   // runs after the button's own handler
    sync();
    if (!birds.timer) schedule(2 + Math.random() * 3);
    function schedule(sec) { birds.timer = setTimeout(flock, sec * 1000); }
    function flock() {
      birds.timer = 0;
      if (!birds.want) return;
      const r = layer.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.top < innerHeight && !document.hidden;
      if (birds.on && onScreen) launch(layer, r);
      schedule(BIRDS.every[0] + Math.random() * (BIRDS.every[1] - BIRDS.every[0]));
    }
  }
  function launch(layer, r) {
    // layer = the whole island scene (3088 x 910 Figma units); u = screen px per unit
    const u = r.width / 3088;
    const n = Math.random() < 0.25 ? 1 : Math.random() < 0.7 ? 2 : 3;
    // a path: in through the top edge above the trees, out through the right, staying above the corgi's head
    const x0 = 1350 + Math.random() * 600, y1 = 60 + Math.random() * 120;
    const start = [x0, -40], mid = [x0 + 420 + Math.random() * 200, y1], end = [3150, y1 + 40 + Math.random() * 90];
    const dur = 4200 + Math.random() * 1800;
    const w = BIRDS.size * (r.width / (1420 * 3088 / 1728));   // keeps the size relative to the island
    for (let i = 0; i < n; i++) {
      const b = document.createElement('div');
      b.className = 'bird';
      b.innerHTML = '<div class="shadow">' + BIRD_SVG + '</div><div class="body">' + BIRD_SVG + '</div>';
      b.style.width = b.style.height = (w * (0.85 + Math.random() * 0.3)) + 'px';
      // each bird flaps on its own rhythm
      b.style.setProperty('--flap', (0.9 + Math.random() * 0.7) + 's');
      b.style.setProperty('--flap-delay', (-Math.random()) + 's');
      layer.appendChild(b);
      const off = [(i === 0 ? 0 : (i % 2 ? -1 : 1) * (28 + Math.random() * 26)), i * (30 + Math.random() * 25)];   // loose formation
      const pt = ([x, y], k) => `translate(${(x + off[0] * k) * u - w / 2}px, ${(y - off[1] * k) * u - w / 2}px)`;
      const ang = (a, c) => Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI;
      const a1 = ang(start, mid), a2 = ang(mid, end);
      const anim = b.animate([
        { transform: pt(start, 1) + ` rotate(${a1}deg)` },
        { transform: pt(mid, 1) + ` rotate(${(a1 + a2) / 2}deg)`, offset: 0.45 },
        { transform: pt(end, 1) + ` rotate(${a2}deg)` }
      ], { duration: dur * (0.96 + Math.random() * 0.08), delay: i * (120 + Math.random() * 260), easing: 'linear', fill: 'both' });
      birds.anims.push(anim);
      if (!birds.on) anim.pause();
      anim.onfinish = () => { b.remove(); birds.anims = birds.anims.filter(x => x !== anim); };
    }
  }

  const renderSlot = (slot, pet) => {
    const entry = MEDIA[slot.dataset.media];
    if (!entry) return;
    const m = entry[pet] || entry.dog;
    const img = slot.tagName === 'IMG' ? slot : $('img', slot);
    const source = slot.tagName === 'IMG' ? null : $('source', slot);
    if (img && img.getAttribute('srcset') !== (m.srcset || null)) { if (m.srcset) img.srcset = m.srcset; else img.removeAttribute('srcset'); }
    if (img && img.getAttribute('src') !== m.img) img.src = m.img;
    if (img) img.alt = m.alt || '';
    if (source) source.srcset = m.wide || m.stack || m.img;
    const wideEnough = !m.videoMinWidth || window.matchMedia(`(min-width:${m.videoMinWidth}px)`).matches;
    const canShow = !m.transparent || transparentVideoOK;
    if (slot.tagName !== 'IMG') setVideo(slot, wideEnough && canShow ? m.video : null, m.replayEvery, m.once);
  };

  // Light theme = dogs, dark theme = cats (the easter egg). pet.js has already picked one before the page painted (last choice, or the
  // system's dark mode on a first visit). A choice made here wins and is remembered.
  const themeMeta = $('#theme-color');
  const applyPet = (pet) => {
    if (pet !== 'cat') pet = 'dog';
    document.documentElement.dataset.pet = pet;
    $$('[data-media]').forEach(s => renderSlot(s, pet));
    setBirds();
    $$('.mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === pet)));
    // pictures that show a dog toy in one version and a cat toy in the other describe the right one
    $$('[data-alt-cat]').forEach(el => {
      if (el.dataset.altDog === undefined) el.dataset.altDog = el.alt;
      el.alt = pet === 'cat' ? el.dataset.altCat : el.dataset.altDog;
    });
    if (themeMeta) themeMeta.content = pet === 'cat' ? '#161715' : '#22450f';
    if (typeof updateToys === 'function') updateToys();
  };
  const currentPet = () => document.documentElement.dataset.pet || 'dog';
  applyPet(currentPet());

  $$('.mode button').forEach(b => b.addEventListener('click', () => {
    trySet(local, 'hm-pet', b.dataset.mode);
    applyPet(b.dataset.mode);
  }));
  // no choice made yet: follow the system if it switches between light and dark
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const followSystem = () => { if (!tryGet(local, 'hm-pet')) applyPet(darkQuery.matches ? 'cat' : 'dog'); };
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', followSystem);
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
  const onMotionChange = () => { updateBands(); applyPet(currentPet()); };
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
  const wideQuery = window.matchMedia('(min-width:1024px)');
  if (wideQuery.addEventListener) wideQuery.addEventListener('change', () => applyPet(currentPet()));

  // ---------- steps 01, 03 and 04: a short entrance when the picture is well into view, played backwards on the way up ----------
  // 01: the price cards pop in one after another. 03: the chicken leans right and back. 04: the dog bed slides in, the card
  // drops onto it, the friends' faces bubble up. Like the rope ball in 02, scrolling back up undoes it (.out), so it plays
  // again next time. Scrolling on down past it leaves it as it is.
  // The CSS only hides things once .will-play is on, so without JavaScript (or with reduced motion) everything just shows.
  const swap = (box, from, to) => { box.classList.remove(from); void box.offsetWidth; box.classList.add(to); };   // the reflow restarts the CSS animations
  // watch = the element whose arrival starts it (the box itself unless given), threshold = how much of it must show
  const playOnView = (box, bottomMargin, watch, threshold) => {
    if (!box || !motionOK() || !('IntersectionObserver' in window)) return;
    box.classList.add('will-play');
    new IntersectionObserver(([en]) => {
      const played = box.classList.contains('in');
      if (en.isIntersecting && !played) swap(box, 'out', 'in');
      // back below the line = the visitor scrolled up (leaving through the top means they scrolled on down: keep it)
      else if (!en.isIntersecting && played && en.boundingClientRect.bottom > en.rootBounds.bottom) swap(box, 'in', 'out');
    }, { threshold: threshold || 0.3, rootMargin: `0px 0px -${bottomMargin}% 0px` }).observe(watch || box);   // well into view, not just peeking in
  };
  // 01: the price cards pop in as soon as the phone shows on screen, even just its top under the hero, so big screens
  // don't open on an empty phone (Sara, Dec 9)
  const s1Box = $('.pop') && $('.pop').parentElement;
  playOnView(s1Box, 0, s1Box && $('img:not(.pop)', s1Box), 0.01);
  playOnView($('.friends'), 15);

  // ---------- toys in the steps: the rope ball (02) and the rubber chicken (03); cat: the feather wand (02) and the wind-up mouse (03) ----------
  const ball = $('.toy-ball');
  const wand = $('.toy-wand');
  const chicken = $('.toy-chicken');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  // 02: the ball drops in from above and lands behind the phone. It follows the scroll, so it climbs back up if you
  // scroll up. It falls like a real ball: slow at first, then faster until it lands.
  const updateBall = () => {
    if (!ball || !ball.offsetParent) return;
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
  // cat 02: the feather wand is lowered from above on its string, following the scroll (no spin: it hangs), and
  // swings a little as it comes down
  const updateWand = () => {
    if (!wand || !wand.offsetParent) return;
    if (!motionOK()) { wand.style.removeProperty('--fall'); wand.style.removeProperty('--swing'); return; }
    const r = wand.parentElement.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -50 || r.top > vh + 50) return;
    const p = clamp((vh - r.top) / (vh * 0.7), 0, 1);
    const left = 1 - (1 - (1 - p) * (1 - p));   // eases out: slows down as it reaches the paw
    wand.style.setProperty('--fall', (-38 * left).toFixed(2) + '%');
    wand.style.setProperty('--swing', (6 * Math.sin(p * Math.PI * 1.5) * left).toFixed(2) + 'deg');
  };
  var updateToys = () => { updateBall(); updateWand(); };
  // 03: the chicken leans once to the right and comes back upright, when the picture comes into view (CSS does the move)
  playOnView(chicken && chicken.parentElement, 25);
  // cat 02: once the wand is down, the paw double-taps the feathers (CSS does the move)
  playOnView(wand && wand.parentElement, 40);
  // cat 03: the wind-up mouse comes out from behind the phone and runs to the right, in the same box as the chicken (CSS does the move)
  if (ball || wand) {
    let toyTicking = false;
    window.addEventListener('scroll', () => {
      if (!toyTicking) { toyTicking = true; requestAnimationFrame(() => { toyTicking = false; updateToys(); }); }
    }, { passive: true });
    window.addEventListener('resize', updateToys);
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', updateToys);
    updateToys();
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
        const a = document.createElement('a'); a.href = '/?login'; a.textContent = 'Sign in';   // the app's log-in screen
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
    const card = $('#signup'), home = $('#join .join-in'), panelStage = $('.join-in', panel);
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

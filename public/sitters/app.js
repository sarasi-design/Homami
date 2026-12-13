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
    // Its ears twitch and flatten like a cat about to pounce, then it's back to the still pose (5 s, made from Sara's video on
    // magenta: keyed out, placed on the still, only the head moves). Plays once, rests 8-16 s, plays again, like the corgi.
    cat: { img: 'assets/cat/hero-cat.webp', video: 'assets/cat/hero-cat.webm', transparent: true, replayEvery: [8, 16], alt: '' }
  },
  founding: {
    // the corgi with the diamond collar: lifts its chin proudly, the diamond sparkles, pants, back to the same pose (6 s)
    // the video is the top of the frame only (the section cuts the dog at the chest): 360 x 480 of the 640 x 640 original, drawn 2x
    dog: { img: 'assets/founding-corgi.webp', video: 'assets/founding-corgi.webm', transparent: true, replayEvery: [10, 20], alt: 'A smiling corgi wearing a sparkly pink collar.' },
    // Cat-Media 05 (13890:7147): only the part above the section's bottom edge
    // Sara's video on magenta (Dec 13): the cat sits with its mouth closed, yawns wide, licks its nose and settles back. The
    // picture is the video's first frame, so the start can't be seen; the end fades into it. Plays every 8-16 s, not Safari.
    cat: { img: 'assets/cat/founding-cat.webp', video: 'assets/cat/founding-cat.webm', transparent: true, replayEvery: [8, 16], alt: 'A sleepy Bengal cat with a sage-green bow, about to yawn.' }
  },
  'join-dog': {
    // the corgi by the sign-up form (short smooth coat, like the other corgis): wags its long tail and sits down (6 s), then stays sitting.
    // Plays again when the form comes back into view. A plain mp4 on pure white (the section is white), so it plays
    // everywhere, iPhone included, with its soft shadow.
    dog: { img: 'assets/join-corgi.webp', video: 'assets/join-corgi.mp4', once: true, alt: '' },
    // not in the Figma cat page yet: a Bengal grooming its paw (from Sara's cat pictures), on the dark section
    // Sara's video on magenta (Dec 13): the cat sits, lifts a paw and licks it (always forwards: backwards licks look odd),
    // then morphs back to the moment the paw first reached its mouth and plays the lift backwards, so the paw goes down
    // and it sits again (4 s). Its tail is held as in the first frame (the generator moved it and drew a see-through
    // second one). A soft floor reflection is drawn under it, in the picture and in every frame, since a shadow wouldn't
    // show on the dark page. Plays every 8-16 s; Safari keeps the picture.
    cat: { img: 'assets/cat/join-cat.webp', video: 'assets/cat/join-cat.webm', transparent: true, replayEvery: [8, 16], alt: '' }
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

  // Desktop only: a quiet loop laid over part of the island photo, under the shades and the pet.
  //  - light theme: the trees on the right move in the wind (Sara, Dec 12). A 5.7 s loop (played 1.5x faster than generated)
  //    made from Sara's Wan video: its moving stretch played forward then backwards, so the end meets the start (island px 1450-3040).
  //  - dark theme: the aquarium (Sara, Dec 12): neon tetras, bubbles and water light on the wall. A 4 s loop: forwards and
  //    backwards would send the fish swimming tail first, so the last second fades into the first instead (island px 817-2334).
  // Both steadied, colour-matched and placed on the island picture, with soft left and right edges. Not on phones/tablets
  // (another crop of the photo there), not with reduced motion. The hero's pause button stops them together with the pet.
  const HERO_LOOPS = [
    { sel: '.hero-trees', pet: 'dog', src: 'assets/hero-trees.mp4' },
    { sel: '.hero-aquarium', pet: 'cat', src: 'assets/cat/hero-aquarium.mp4' },
  ];
  function setHeroLoops() {
    const pet = document.documentElement.dataset.pet === 'cat' ? 'cat' : 'dog';
    const wide = window.matchMedia('(min-width:1024px)').matches && motionOK();
    let any = false;
    HERO_LOOPS.forEach(({ sel, pet: forPet, src }) => {
      const box = $(sel);
      if (!box) return;
      let v = $('video', box);
      if (!(wide && pet === forPet)) {
        if (v) { io && io.unobserve(v); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
        box.classList.remove('playing');
        return;
      }
      any = true;
      if (!v) {
        v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
        v.addEventListener('playing', () => { if (v.isConnected) box.classList.add('playing'); });
        v.src = src;
        box.appendChild(v);
        io && io.observe(v);
      }
    });
    if (!any) return;
    // the hero's pause button: the pet's (set up by setVideo), or our own if the pet has no video (Safari)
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
    if (!btn._loops) {
      btn._loops = true;
      // runs after the button's own handler: follow what it now says
      btn.addEventListener('click', () => {
        const stop = btn.getAttribute('aria-label') === 'Play animation';
        HERO_LOOPS.forEach(({ sel }) => {
          const lv = $(sel + ' video');
          if (!lv) return;
          if (stop) { lv.dataset.userPaused = '1'; lv.pause(); }
          else { delete lv.dataset.userPaused; lv.play().catch(() => {}); }
        });
      });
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
    setHeroLoops();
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
    // when it lands it bounces a little, like a soft rope ball: one low bounce, then two smaller ones (CSS ball-bounce)
    if (p >= 1 && !ball._landed) {
      ball._landed = true;
      ball.classList.remove('bounce'); void ball.offsetWidth; ball.classList.add('bounce');
    } else if (p < 0.9) { ball._landed = false; ball.classList.remove('bounce'); }
  };
  // cat 02: the feather toy is lowered from above on its string, following the scroll (like the rope ball). When it
  // arrives it swings and settles (see the pendulum below).
  const updateWand = () => {
    if (!wand || !wand.offsetParent) return;
    if (!motionOK()) { wand.style.removeProperty('--fall'); return; }
    const r = wand.parentElement.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -50 || r.top > vh + 50) return;
    const p = clamp((vh - r.top) / (vh * 0.7), 0, 1);
    const left = 1 - (1 - (1 - p) * (1 - p));   // eases out: slows down as it arrives
    wand.style.setProperty('--fall', (-38 * left).toFixed(2) + '%');
    if (p >= 0.98 && !sw.down) { sw.down = true; sw.v += 11; sw.pv -= 30; wakeWand(); }   // it stops: a swing, the feathers flip
    else if (p < 0.9) sw.down = false;
  };
  // The pendulum (Sara, Dec 12: "a more realistic movement"). The string swings around its top: a damped pendulum with a
  // 2.4 s swing, pulled gently by a faint draught. The feathers hang from the cap: a shorter, softer pendulum that is
  // thrown the other way whenever the string speeds up or slows down, so they trail behind it. Runs only while the
  // picture is on screen, and not at all with reduced motion.
  const tuft = wand && $('.tuft', wand);
  const sw = { th: 0, v: 0, ps: 0, pv: 0, last: 0, raf: 0, on: false, down: false, y: window.scrollY };
  const K = 6.85, C = 0.42, K2 = 49, C2 = 3.5;
  const stepWand = (now) => {
    sw.raf = 0;
    if (!sw.on || !motionOK() || !wand.offsetParent) { sw.last = 0; return; }
    const dt = sw.last ? Math.min(0.05, (now - sw.last) / 1000) : 0; sw.last = now;
    const t = now / 1000;
    const air = 0.7 * Math.sin(t * 0.83) + 0.35 * Math.sin(t * 2.1 + 1.3);   // degrees
    const acc = -K * (sw.th - air) - C * sw.v;
    sw.v += acc * dt; sw.th += sw.v * dt;
    const pacc = -K2 * sw.ps - C2 * sw.pv - 2.4 * acc;
    sw.pv += pacc * dt; sw.ps += sw.pv * dt;
    wand.style.setProperty('--swing', sw.th.toFixed(2) + 'deg');
    tuft.style.setProperty('--lag', sw.ps.toFixed(2) + 'deg');
    sw.raf = requestAnimationFrame(stepWand);
  };
  const wakeWand = () => { if (wand && !sw.raf && sw.on) sw.raf = requestAnimationFrame(stepWand); };
  if (wand && tuft && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => { sw.on = es[0].isIntersecting; wakeWand(); }).observe(wand.parentElement);
    // scrolling nudges it a little, the faster the bigger (never more than a few degrees)
    window.addEventListener('scroll', () => {
      const dy = window.scrollY - sw.y; sw.y = window.scrollY;
      if (sw.on && motionOK() && Math.abs(sw.th) < 5) { sw.v += clamp(dy * 0.012, -1.2, 1.2); sw.pv -= clamp(dy * 0.04, -4, 4); wakeWand(); }
    }, { passive: true });
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', () => {
      if (!motionOK()) { wand.style.removeProperty('--swing'); tuft.style.removeProperty('--lag'); } else wakeWand();
    });
  }
  var updateToys = () => { updateBall(); updateWand(); };
  // 03: the chicken leans once to the right and comes back upright, when the picture comes into view (CSS does the move)
  playOnView(chicken && chicken.parentElement, 25);
  // cat 03: the wind-up mouse comes out from behind the phone and runs to the right, in the same box as the chicken (CSS does the move).
  // Once it has stopped, every 5-10 s while it's on screen, what's left in its spring makes it jiggle and scoot forward a
  // touch, its key giving a last turn (.twitch). .done takes the run off first, so taking .twitch away doesn't start it again.
  const mouse = $('.toy-mouse');
  if (mouse && motionOK() && 'IntersectionObserver' in window) {
    const mbox = mouse.parentElement;
    let mVisible = false, mTimer = 0;
    mouse.addEventListener('animationend', (e) => {
      if (e.animationName === 'mouse-run' && mbox.classList.contains('in')) mouse.classList.add('done');
      if (e.animationName === 'mouse-nudge') mouse.classList.remove('twitch');
    });
    new MutationObserver(() => { if (!mbox.classList.contains('in')) mouse.classList.remove('done', 'twitch'); })
      .observe(mbox, { attributes: true, attributeFilter: ['class'] });
    const plan = () => {
      clearTimeout(mTimer);
      mTimer = setTimeout(() => {
        if (mVisible && mouse.offsetParent && mouse.classList.contains('done') && motionOK() && !document.hidden) mouse.classList.add('twitch');
        plan();
      }, 5000 + Math.random() * 5000);
    };
    new IntersectionObserver(([en]) => { mVisible = en.isIntersecting; if (mVisible) plan(); else clearTimeout(mTimer); }).observe(mbox);
  }
  if (ball || wand) {
    let toyTicking = false;
    window.addEventListener('scroll', () => {
      if (!toyTicking) { toyTicking = true; requestAnimationFrame(() => { toyTicking = false; updateToys(); }); }
    }, { passive: true });
    window.addEventListener('resize', updateToys);
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', updateToys);
    updateToys();
  }

  // light theme, desktop: now and then (every 12-24 s, the first after 4 s) a small flock of birds flies across the top of
  // the hero, their shadows on the grass (Sara, Dec 13). A see-through video, so not in Safari; not with
  // reduced motion; it waits while the hero is off screen, the tab is hidden or the hero's pause button is on.
  const birdBox = $('.hero-bird');
  if (birdBox && transparentVideoOK && 'IntersectionObserver' in window) {
    let bv = null, bVisible = false, bTimer = 0;
    const birdOK = () => {
      const btn = $('.hero > .vid-toggle');
      const paused = btn && btn.getAttribute('aria-label') === 'Play animation';
      return document.documentElement.dataset.pet !== 'cat' && motionOK() && !!birdBox.offsetParent && !document.hidden && !paused;
    };
    const fly = (ms) => {
      clearTimeout(bTimer);
      bTimer = setTimeout(() => {
        if (!bVisible) return;
        if (!birdOK()) return fly(5000);
        if (!bv) {
          bv = document.createElement('video');
          bv.muted = true; bv.playsInline = true; bv.preload = 'auto';
          bv.setAttribute('muted', ''); bv.setAttribute('playsinline', ''); bv.setAttribute('aria-hidden', 'true');
          bv.src = 'assets/hero-bird.webm';
          bv.addEventListener('playing', () => bv.classList.add('on'));
          bv.addEventListener('ended', () => { bv.classList.remove('on'); fly(12000 + Math.random() * 12000); });
          birdBox.appendChild(bv);
        }
        bv.currentTime = 0;
        bv.play().catch(() => fly(12000));
      }, ms);
    };
    new IntersectionObserver(([en]) => {
      bVisible = en.isIntersecting;
      if (bVisible) fly(4000); else { clearTimeout(bTimer); if (bv) { bv.pause(); bv.classList.remove('on'); } }
    }).observe($('.hero'));
  }

  // cat 04: the cat in the cave looks left, then right, and back at you (5 s). It plays a couple of seconds after
  // the cave has slid in, then rests 6-12 s (a different pause each time) and plays again, while it's on screen. The
  // video starts and ends on the still, so showing it only while it plays can't be seen.
  const cave = $('.cave');
  if (cave && motionOK() && 'IntersectionObserver' in window) {
    const cbox = cave.parentElement;
    let cv = null, cVisible = false, cTimer = 0;
    const plan = (ms) => {
      clearTimeout(cTimer);
      cTimer = setTimeout(() => {
        if (!cVisible || !cbox.classList.contains('in') || !cave.offsetParent || !motionOK() || document.hidden) return plan(3000);
        if (!cv) {
          cv = document.createElement('video');
          cv.muted = true; cv.playsInline = true; cv.preload = 'auto';
          cv.setAttribute('muted', ''); cv.setAttribute('playsinline', ''); cv.setAttribute('aria-hidden', 'true');
          cv.src = 'assets/cat/s04-cave.mp4';
          cv.addEventListener('playing', () => cv.classList.add('on'));
          cv.addEventListener('ended', () => { cv.classList.remove('on'); plan(6000 + Math.random() * 6000); });
          cave.appendChild(cv);
        }
        cv.currentTime = 0;
        cv.play().catch(() => plan(6000));
      }, ms);
    };
    new IntersectionObserver(([en]) => {
      cVisible = en.isIntersecting;
      if (cVisible) plan(2600);
      else { clearTimeout(cTimer); if (cv) { cv.pause(); cv.classList.remove('on'); } }
    }).observe(cbox);
    // scrolling back up slides the cave away: stop the cat with it
    let wasIn = cbox.classList.contains('in');
    new MutationObserver(() => {
      const isIn = cbox.classList.contains('in');
      if (isIn === wasIn) return;
      wasIn = isIn;
      if (!isIn) { clearTimeout(cTimer); if (cv) { cv.pause(); cv.classList.remove('on'); } }
      else if (cVisible) plan(2600);
    })
      .observe(cbox, { attributes: true, attributeFilter: ['class'] });
  }

  // ---------- links to the app ----------
  // On homami.app the app lives at app.homami.app (the main domain opens the landings); elsewhere (vercel.app, previews,
  // this computer) it's on the same site, so the links stay as they are.
  if (/(^|\.)homami\.app$/.test(location.hostname) && location.hostname !== 'app.homami.app') {
    $$('a[href^="/?"], a[href="/"]').forEach(a => { a.href = 'https://app.homami.app' + a.getAttribute('href'); });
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

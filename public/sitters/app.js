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
    const stop = () => {
      // stop it for good: a video taken out of the page can still play (its rest timer, or a late "playing" event),
      // and that would hide the still of the version now showing (Sara, Dec 9: the cat in the hero vanished)
      if (v) { io && io.unobserve(v); clearTimeout(v._rest); v._gone = true; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
      if (btn) btn.remove();
      slot.classList.remove('playing');
      v = null; btn = null;
    };
    if (!src || !motionOK()) { stop(); return; }
    if (v && v.getAttribute('src') === src) return;
    // a different video (a switch between light and dark): start again with a new one. Swapping the src of the old one
    // never loaded the new video (it waits to be told to play, and nothing told it) and kept the old pet's play rules
    // and "playing" state, so the pet showed as a small still frame and never moved again (Sara, Dec 13).
    if (v) stop();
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
  //  - light theme: the woodland garden (Sara, Dec 13): a breeze in the hedge, the light twinkling through the trees. Sara's fal.ai
  //    video (16 fps, rebuilt to a smooth 24), widened to the photo with her picture's edges, played forwards then backwards:
  //    a 16 s loop (island px 440-2420; the rest of the island is her picture extended to the right).
  //  - dark theme: the aquarium (Sara, Dec 12): neon tetras, bubbles and water light on the wall. A 4 s loop: forwards and
  //    backwards would send the fish swimming tail first, so the last second fades into the first instead (island px 817-2334).
  // Both steadied, colour-matched and placed on the island picture, with soft left and right edges. Not on phones/tablets
  // (another crop of the photo there), not with reduced motion. The hero's pause button stops them together with the pet.
  const HERO_LOOPS = [
    { sel: '.hero-hedge', pet: 'dog', src: 'assets/hero-hedge.mp4' },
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
        // only once the page itself has loaded: the photo is already there, so the loop can wait its turn
        if (document.readyState === 'complete') v.src = src;
        else window.addEventListener('load', () => { if (v.isConnected) v.src = src; }, { once: true });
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

    // The account is created in Homami's Supabase (address + publishable key from config.js, written at build time).
    // Script 22 gives out the founding places: at most 50 per province, in sign-up order.
    const cfg = window.HOMAMI || {};
    const takenEmails = new Set();                     // emails Supabase told us already have an account
    const call = async (path, body) => {
      const r = await fetch(cfg.supabaseUrl + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey, Authorization: 'Bearer ' + cfg.supabaseKey },
        body: JSON.stringify(body)
      });
      let data = null;
      try { data = await r.json(); } catch { /* no body */ }
      return { ok: r.ok, status: r.status, data };
    };
    // where the email's confirmation link leads: the app, which logs them in
    const appUrl = /(^|\.)homami\.app$/.test(location.hostname) ? 'https://app.homami.app/' : location.origin + '/';

    const rules = {
      first: v => v.trim() ? '' : 'Add your first name.',
      last: v => v.trim() ? '' : 'Add your last name.',
      email: v => {
        if (!v.trim()) return 'Add your email address.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'Enter a valid email address.';
        if (takenEmails.has(v.trim().toLowerCase())) return 'taken';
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

    const submitBtn = $('button[type="submit"]', form), formErr = $('#form-err');
    const problem = (msg) => { formErr.textContent = msg; formErr.hidden = !msg; if (msg) formErr.focus(); };
    let busy = false;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy) return;
      problem('');
      let firstBad = null;
      Object.keys(rules).forEach(name => {
        touched.add(name);
        if (!show(name) && !firstBad) firstBad = inputOf(name);
      });
      if (!showTerms() && !firstBad) firstBad = terms;
      if (firstBad) { firstBad.focus(); return; }
      if (!cfg.supabaseUrl || !cfg.supabaseKey) { problem('Sign-up isn’t open yet. Please try again in a little while.'); return; }

      busy = true; submitBtn.disabled = true; submitBtn.textContent = 'Creating your account…';
      const email = $('#email').value.trim(), province = sel.value;
      const signUp = (founding) => call('/auth/v1/signup?redirect_to=' + encodeURIComponent(appUrl), {
        email, password: pw.value,
        data: {
          first_name: $('#first').value.trim(), last_name: $('#last').value.trim(), province,
          sitter: true, founding, source: 'landing',
          cat: document.documentElement.dataset.pet === 'cat'    // the welcome email comes in the same look
        }
      });
      try {
        // 1. is there still a founding place in this province? (only yes or no: no counter, Sara Dec 1)
        const free = await call('/rest/v1/rpc/founding_place_free', { p_province: province });
        if (!free.ok) {
          // the database script for founding sitters (22) hasn't been run yet
          problem(free.status === 404 ? 'Sign-up isn’t open yet. Please try again in a little while.' : 'Something went wrong. Please try again.');
          return;
        }
        let founding = free.data === true;
        // 2. create the account. If the last place went in the meantime, the database says no: sign up without it.
        let res = await signUp(founding);
        if (!res.ok && founding && res.status >= 500) { founding = false; res = await signUp(false); }
        const code = res.data && (res.data.error_code || res.data.code);
        const already = (res.ok && res.data && Array.isArray(res.data.identities) && res.data.identities.length === 0) || code === 'user_already_exists' || code === 'email_exists';
        if (already) {
          takenEmails.add(email.toLowerCase());
          show('email'); inputOf('email').focus();
          return;
        }
        if (!res.ok) {
          if (code === 'weak_password') { problem('Choose a stronger password: at least 8 characters, not easy to guess.'); pw.focus(); }
          else if (code === 'email_address_invalid' || code === 'validation_failed') { problem('Check your email address.'); inputOf('email').focus(); }
          else if (res.status === 429) problem('Too many tries for now. Please wait a minute and try again.');
          else problem('Something went wrong. Please try again.');
          return;
        }
        trySet(session, 'hm-email', email);
        trySet(session, 'hm-province', province);
        trySet(session, 'hm-full', founding ? '0' : '1');
        window.location.href = 'confirm.html';
      } catch {
        problem('We couldn’t reach Homami. Check your connection and try again.');
      } finally {
        busy = false; submitBtn.disabled = false; submitBtn.textContent = 'Create account';
      }
    });
  }

  // ---------- confirmation page ----------
  const done = $('#done');
  if (done) {
    const province = tryGet(session, 'hm-province') || 'Málaga';
    const email = tryGet(session, 'hm-email');
    const full = tryGet(session, 'hm-full') === '1';
    if (email) $('#sent').textContent = 'We sent a link to ' + email + '.';
    // send the confirmation email again
    const cfg = window.HOMAMI || {};
    const again = $('#resend');
    if (again) again.addEventListener('click', async () => {
      if (!email || !cfg.supabaseUrl) return toast('Check your inbox and your spam folder.');
      again.disabled = true;
      try {
        const appUrl = /(^|\.)homami\.app$/.test(location.hostname) ? 'https://app.homami.app/' : location.origin + '/';
        const r = await fetch(cfg.supabaseUrl + '/auth/v1/resend?redirect_to=' + encodeURIComponent(appUrl), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey, Authorization: 'Bearer ' + cfg.supabaseKey },
          body: JSON.stringify({ type: 'signup', email })
        });
        toast(r.ok ? 'Email sent again.' : r.status === 429 ? 'Wait a minute before sending it again.' : 'Something went wrong. Please try again.');
      } catch { toast('We couldn’t reach Homami. Check your connection.'); }
      setTimeout(() => { again.disabled = false; }, 5000);
    });
    if (full) {
      $('#badge').remove();
      $('#intro').textContent = `The 50 founding spots in ${province} are already taken, but your account is ready. Bring your clients and let their recommendations bring you new ones.`;
    } else {
      $('#badge').textContent = 'Founding sitter · ' + province;
    }
  }

  // ---------- Terms of Service and Privacy Policy (windows over the page) ----------
  $$('[data-legal]').forEach(link => link.addEventListener('click', e => {
    const box = document.getElementById(link.dataset.legal);
    if (!box || typeof box.showModal !== 'function') return;   // very old browsers: the link just jumps to the text
    e.preventDefault();
    box.showModal();
    const text = $('.legal-in', box); text.scrollTop = 0;
  }));
  $$('.legal').forEach(box => {
    $('.legal-close', box).addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box) box.close(); });   // a click on the dimmed page around it
  });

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

// "Back to top": the chevron nudges up twice when the footer comes into view (Sara, Dec 28). Not for people who turned motion off.
(() => {
  const link = document.querySelector('.to-top');
  if (!link || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    link.classList.add('nudge');
    io.disconnect();
  }, { threshold: 1 });
  io.observe(link);
})();

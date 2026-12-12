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

  // Light theme, desktop: the trees on the right of the island sway in the wind (Sara, Dec 12). No video: the island
  // photo itself is gently bent where the trees are (assets/hero-wind-mask.webp, white = trees), by gusts that always
  // travel from left to right, plus a light flutter of the leaves. Everything repeats every 12 s, so it loops
  // perfectly. Drawn with WebGL on a canvas laid exactly over the photo (island px 1450-3600): where the mask is black
  // it's the photo unchanged, so there's no edge to see. Not on phones/tablets, not in the dark theme, not with reduced
  // motion, paused off screen and with the hero's pause button (together with the corgi).
  // Strength: WIND.lean = how far the canopies lean in a gust, WIND.flutter = leaf shimmer (both in screen pixels).
  const WIND = { lean: 4, flutter: 0.9, period: 12, region: [1450, 3600], island: 'assets/hero-island.webp', mask: 'assets/hero-wind-mask.webp' };
  const wind = { on: false };
  function setWind() {
    const cv = $('.hero-wind');
    if (!cv) return;
    const want = window.matchMedia('(min-width:1024px)').matches && motionOK() && document.documentElement.dataset.pet !== 'cat';
    wind.want = want;
    if (!want) { wind.on = false; cv.classList.remove('playing'); return; }
    if (!wind.gl) {
      const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true });
      if (!gl) return;
      wind.gl = gl;
      const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
      const fs = `precision mediump float;varying vec2 uv;uniform sampler2D img,mask;uniform float t,lean,flutter;uniform vec2 px;
        const float TAU=6.2831853;
        void main(){
          float m=texture2D(mask,uv).r;
          float ph=TAU*t;
          // gusts: two waves travelling left to right, only ever pushing to the right
          float g1=.5+.5*sin(ph*2.-uv.x*3.2+uv.y*.8);
          float g2=.5+.5*sin(ph*3.-uv.x*5.1-uv.y*1.3+1.7);
          float gust=pow(g1,2.2)*.75+pow(g2,3.)*.35;
          // leaf flutter: small, quick, in both directions
          float f1=sin(ph*11.+uv.x*61.+uv.y*47.)*sin(ph*7.-uv.y*53.+uv.x*19.);
          float f2=sin(ph*13.-uv.x*43.+uv.y*71.)*sin(ph*9.+uv.x*29.);
          vec2 d=m*vec2(lean*gust+flutter*f1, flutter*.6*f2+lean*.18*gust);
          vec4 c=texture2D(img,uv-d*px);
          c.rgb*=1.+m*gust*.035;   // a touch lighter as leaves turn in the gust
          gl_FragColor=c;}`;
      const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { wind.gl = null; return; }
      gl.useProgram(pr);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      wind.u = { t: gl.getUniformLocation(pr, 't'), lean: gl.getUniformLocation(pr, 'lean'), flutter: gl.getUniformLocation(pr, 'flutter'), px: gl.getUniformLocation(pr, 'px') };
      gl.uniform1i(gl.getUniformLocation(pr, 'img'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'mask'), 1);
      const tex = (unit, source) => {
        const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      };
      const load = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
      // the photo's tree part, resized by the browser to the canvas size (sharp, no shimmer), and the mask
      wind.ready = Promise.all([load(WIND.island), load(WIND.mask)]).then(([isl, mk]) => {
        const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.max(2, Math.round(r.width * dpr)); cv.height = Math.max(2, Math.round(r.height * dpr));
        const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
        const sx = WIND.region[0] / 3600 * isl.naturalWidth, sw = (WIND.region[1] - WIND.region[0]) / 3600 * isl.naturalWidth;
        off.getContext('2d').drawImage(isl, sx, 0, sw, isl.naturalHeight, 0, 0, off.width, off.height);
        tex(0, off); tex(1, mk);
        gl.viewport(0, 0, cv.width, cv.height);
        wind.dpr = dpr; wind.cssW = r.width; wind.cssH = r.height;
      }).catch(() => { wind.gl = null; });
      const io2 = 'IntersectionObserver' in window ? new IntersectionObserver(([en]) => { wind.visible = en.isIntersecting; tick(); }) : null;
      io2 && io2.observe(cv);
      wind.visible = true;
      const t0 = performance.now();
      let last = 0;
      function frame(now) {
        wind.raf = 0;
        if (!wind.on || !wind.visible || !wind.want) return;
        if (now - last > 30) {   // ~30 frames a second is plenty for wind
          last = now;
          const t = ((now - t0) / 1000 % WIND.period) / WIND.period;
          const gl2 = wind.gl;
          gl2.uniform1f(wind.u.t, t); gl2.uniform1f(wind.u.lean, WIND.lean); gl2.uniform1f(wind.u.flutter, WIND.flutter);
          gl2.uniform2f(wind.u.px, 1 / wind.cssW, 1 / wind.cssH);
          gl2.drawArrays(gl2.TRIANGLE_STRIP, 0, 4);
          cv.classList.add('playing');
        }
        wind.raf = requestAnimationFrame(frame);
      }
      function tick() { if (!wind.raf && wind.on && wind.visible && wind.want && wind.gl) wind.raf = requestAnimationFrame(frame); }
      wind.tick = tick;
    }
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
    if (!btn._wind) {
      btn._wind = true;
      // runs after the button's own handler: follow what it now says
      btn.addEventListener('click', () => { wind.on = btn.getAttribute('aria-label') !== 'Play animation'; wind.tick && wind.tick(); });
    }
    wind.on = btn.getAttribute('aria-label') !== 'Play animation';
    wind.ready && wind.ready.then(() => wind.tick && wind.tick());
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
    setWind();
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

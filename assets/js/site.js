/* Star Truck Space — SPRINT: header, parallax, scroll effects, preview, fuel switch */
(function(){
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var noHover = window.matchMedia('(hover: none), (pointer: coarse)');
  var header = document.querySelector('.site-header');
  var cover = document.querySelector('.cover');
  var frame = cover && cover.querySelector('.cover__frame');
  var engineCard = document.querySelector('.engine__card');

  /* ---- 1. Header: dark text over light sections ---- */
  function updateHeader(){
    if(!header) return;
    var limit = cover ? cover.offsetHeight - header.offsetHeight : 0;
    header.classList.toggle('is-light', window.scrollY > limit - 1);
  }

  /* ---- 2. Scroll: cover narrows into a card, engine card widens ---- */
  var ticking = false;
  function onScroll(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      updateHeader();
      if(reduce.matches) return;
      var vh = window.innerHeight;
      if(frame){
        var p = Math.min(1, Math.max(0, window.scrollY / (cover.offsetHeight * 0.9)));
        cover.style.setProperty('--shrink', p.toFixed(3));
      }
      if(engineCard){
        var r = engineCard.getBoundingClientRect();
        var g = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
        engineCard.style.setProperty('--inset', (1 - g).toFixed(3));
        engineCard.style.setProperty('--grow', g.toFixed(3));
      }
    });
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---- 3. Cursor parallax on the image layer only ---- */
  document.querySelectorAll('[data-parallax]').forEach(function(box){
    var layer = box.querySelector('.cover__media');
    if(!layer) return;
    var MAX_X = 22, MAX_Y = 14, EASE = 0.08;
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
    function still(){ return reduce.matches || noHover.matches; }
    function step(){
      cx += (tx - cx) * EASE; cy += (ty - cy) * EASE;
      if(Math.abs(tx - cx) < 0.05 && Math.abs(ty - cy) < 0.05){ cx = tx; cy = ty; }
      layer.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
      raf = (cx !== tx || cy !== ty) ? requestAnimationFrame(step) : 0;   /* loop stops once settled */
    }
    function kick(){ if(!raf) raf = requestAnimationFrame(step); }
    /* listen on document: a cursor over the header is still inside the cover */
    document.addEventListener('pointermove', function(e){
      if(still() || e.pointerType === 'touch') return;
      var r = box.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if(inside){
        var nx = (e.clientX - r.left) / r.width * 2 - 1;
        var ny = (e.clientY - r.top) / r.height * 2 - 1;
        tx = -Math.max(-1, Math.min(1, nx)) * MAX_X;
        ty = -Math.max(-1, Math.min(1, ny)) * MAX_Y;
      } else { tx = 0; ty = 0; }                       /* cursor left the cover: ease back to origin */
      kick();
    }, {passive:true});
    document.documentElement.addEventListener('pointerleave', function(){ tx = 0; ty = 0; kick(); });
    window.addEventListener('blur', function(){ tx = 0; ty = 0; kick(); });
    function reset(){ if(still()){ tx = ty = cx = cy = 0; layer.style.transform = 'translate3d(0,0,0)'; } }
    if(reduce.addEventListener){ reduce.addEventListener('change', reset); noHover.addEventListener('change', reset); }
  });

  /* ---- 4. Reveal on scroll ---- */
  var revealables = document.querySelectorAll('.reveal, .rows .row');
  if('IntersectionObserver' in window && !reduce.matches){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -12% 0px'});
    revealables.forEach(function(el){ io.observe(el); });
  } else {
    revealables.forEach(function(el){ el.classList.add('in'); });
  }

  /* ---- 5. Cover preview following the cursor over list rows ---- */
  var preview = document.querySelector('.preview');
  var rows = document.querySelectorAll('.rows .row a[data-i]');
  if(preview && rows.length){
    var imgs = preview.querySelectorAll('img');
    var px = 0, py = 0, qx = 0, qy = 0, praf = 0, shown = false;
    function pstep(){
      qx += (px - qx) * 0.16; qy += (py - qy) * 0.16;
      preview.style.transform = 'translate3d(' + (qx + 40) + 'px,' + (qy - 95) + 'px,0) scale(' + (shown ? 1 : .85) + ')';
      praf = (Math.abs(px - qx) > 0.3 || Math.abs(py - qy) > 0.3) ? requestAnimationFrame(pstep) : 0;
    }
    rows.forEach(function(a){
      a.addEventListener('pointerenter', function(e){
        if(reduce.matches || noHover.matches || e.pointerType === 'touch') return;
        var i = +a.getAttribute('data-i');
        imgs.forEach(function(im, k){ im.classList.toggle('on', k === i); });
        if(!shown){ qx = px = e.clientX; qy = py = e.clientY; }
        shown = true; preview.classList.add('on');
        if(!praf) praf = requestAnimationFrame(pstep);
      });
      a.addEventListener('pointermove', function(e){ px = e.clientX; py = e.clientY; if(!praf) praf = requestAnimationFrame(pstep); });
    });
    function hidePreview(){
      if(!shown) return;
      shown = false; preview.classList.remove('on'); if(!praf) praf = requestAnimationFrame(pstep);
    }
    /* the page has several lists: each one must hide the preview */
    document.querySelectorAll('.rows').forEach(function(list){ list.addEventListener('pointerleave', hidePreview); });
    /* scrolling moves the list away from a still cursor */
    window.addEventListener('scroll', function(){
      if(!shown) return;
      var el = document.elementFromPoint(px, py);
      if(!el || !el.closest('.rows')) hidePreview();
    }, {passive:true});
    window.addEventListener('blur', hidePreview);
  }

  /* ---- 6. D–T / D–D switch ---- */
  var sw = document.querySelector('[data-switch]');
  if(sw){
    var buttons = sw.querySelectorAll('button');
    var panels = document.querySelectorAll('[data-mode]');
    buttons.forEach(function(b){
      b.addEventListener('click', function(){
        var m = b.getAttribute('data-set');
        buttons.forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        panels.forEach(function(p){ p.hidden = p.getAttribute('data-mode') !== m; });
      });
    });
  }


  /* ---- 7. Engine video: plays once when the card is on screen ---- */
  var vcard = document.querySelector('[data-video-card]');
  if(vcard){
    var vid = vcard.querySelector('video'), replay = vcard.querySelector('.replay');
    var conn = navigator.connection || {};
    var saveData = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || '');
    if(vid && !reduce.matches && !saveData && 'IntersectionObserver' in window){
      var loaded = false, played = false;
      function load(){
        if(loaded) return; loaded = true;
        vid.querySelectorAll('source[data-src]').forEach(function(s){ s.src = s.getAttribute('data-src'); });
        vid.preload = 'auto'; vid.load();
      }
      function play(){
        var p = vid.play();
        if(p && p.catch) p.catch(function(){ /* autoplay blocked: keep the still image */ });
      }
      vid.addEventListener('playing', function(){ vcard.classList.add('is-video'); replay.hidden = true; });
      vid.addEventListener('ended', function(){ replay.hidden = false; });   /* stays on the last frame */
      replay.addEventListener('click', function(){ vid.currentTime = 0; play(); });
      var vo = new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if(en.isIntersecting && en.intersectionRatio >= 0.2) load();
          if(en.isIntersecting && en.intersectionRatio >= 0.6 && !played){ played = true; play(); }
        });
      }, {threshold:[0, 0.2, 0.6]});
      vo.observe(vcard);
    }
  }
})();

/* Star Truck Space — network background (03.12.2026): drifting nodes and triangles joined by thin blue lines.
   Fixed canvas behind the page; shows through plain sections only. Pauses when the tab is hidden; static frame for reduced motion. */
(function(){
  'use strict';
  var cv = document.createElement('canvas');
  if(!cv.getContext) return;
  cv.className = 'net-bg'; cv.setAttribute('aria-hidden','true');
  document.body.insertBefore(cv, document.body.firstChild);
  var cx = cv.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, P = [], raf = 0, last = 0, mx = -1e4, my = -1e4;
  function rnd(a, b){ return a + Math.random()*(b - a); }
  function init(){
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W*dpr; cv.height = H*dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(150, Math.round(W*H/(W < 700 ? 22000 : 16000)));
    P = [];
    for(var i = 0; i < n; i++) P.push({x:rnd(0,W), y:rnd(0,H), vx:rnd(-.12,.12), vy:rnd(-.12,.12), tri:Math.random() < .18, r:rnd(.8,1.8), a:rnd(0,6.28)});
  }
  function glow(x, y, r, a){
    var g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(74,123,255,' + a + ')'); g.addColorStop(1, 'rgba(74,123,255,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  }
  function draw(dt){
    cx.clearRect(0, 0, W, H);
    glow(W*.08, H*.05, Math.max(W, H)*.7, .16);
    glow(W*.95, H*1.05, Math.max(W, H)*.5, .08);
    var i, j, p, q, d, D = 140;
    for(i = 0; i < P.length; i++){
      p = P[i];
      var dx = mx - p.x, dy = my - p.y; d = Math.sqrt(dx*dx + dy*dy);
      if(d < 180 && d > 1){ p.vx += dx/d*.004; p.vy += dy/d*.004; }
      p.vx *= .995; p.vy *= .995;
      if(Math.abs(p.vx) + Math.abs(p.vy) < .06){ p.vx += rnd(-.02,.02); p.vy += rnd(-.02,.02); }
      p.x += p.vx*dt; p.y += p.vy*dt; p.a += .004*dt;
      if(p.x < -20) p.x = W + 20; if(p.x > W + 20) p.x = -20;
      if(p.y < -20) p.y = H + 20; if(p.y > H + 20) p.y = -20;
    }
    cx.lineWidth = 1;
    for(i = 0; i < P.length; i++) for(j = i + 1; j < P.length; j++){
      p = P[i]; q = P[j]; dx = p.x - q.x; dy = p.y - q.y;
      if(Math.abs(dx) > D || Math.abs(dy) > D) continue;
      d = Math.sqrt(dx*dx + dy*dy);
      if(d < D){ cx.strokeStyle = 'rgba(110,150,255,' + ((1 - d/D)*.28).toFixed(3) + ')'; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); }
    }
    for(i = 0; i < P.length; i++){
      p = P[i];
      if(p.tri){
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = 'rgba(143,176,255,.75)';
        cx.beginPath(); cx.moveTo(0, -4); cx.lineTo(3.5, 3); cx.lineTo(-3.5, 3); cx.closePath(); cx.fill(); cx.restore();
      } else {
        cx.fillStyle = 'rgba(170,195,255,.8)'; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.28); cx.fill();
      }
    }
  }
  function loop(now){ var dt = Math.min(3, (now - last)/16.7); last = now; draw(dt); raf = requestAnimationFrame(loop); }
  function start(){
    cancelAnimationFrame(raf);
    if(reduce){ draw(1); return; }
    if(document.hidden) return;
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  window.addEventListener('pointermove', function(e){ mx = e.clientX; my = e.clientY; }, {passive:true});
  document.addEventListener('pointerleave', function(){ mx = my = -1e4; });
  var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(function(){ init(); start(); }, 150); });
  document.addEventListener('visibilitychange', start);
  init(); start();
})();

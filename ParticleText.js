(function (global) {
  'use strict';

  function parseColorToRgb(colorStr) {
    const temp = document.createElement('span');
    temp.style.color = colorStr;
    temp.style.display = 'none';
    document.body.appendChild(temp);
    const computed = getComputedStyle(temp).color;
    document.body.removeChild(temp);
    const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!match) return [0, 0, 0];
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }

  function lerpColor(rgbA, rgbB, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const r = Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * clamped);
    const g = Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * clamped);
    const b = Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * clamped);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function resolveFontMetrics(container, fontSize, fontWeight, fontFamily) {
    const probe = document.createElement('span');
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    probe.style.fontSize = typeof fontSize === 'number' ? `${fontSize}px` : fontSize;
    probe.style.fontWeight = String(fontWeight);
    probe.style.fontFamily = fontFamily;
    probe.textContent = 'Mg';
    container.appendChild(probe);
    const cs = getComputedStyle(probe);
    const resolved = {
      fontSizePx: parseFloat(cs.fontSize) || 64,
      fontWeight: cs.fontWeight || String(fontWeight),
      fontFamily: cs.fontFamily || 'sans-serif',
      color: cs.color || '#111111'
    };
    container.removeChild(probe);
    return resolved;
  }

  function initParticleText(container, userOptions) {
    if (!container) return null;

    const opts = Object.assign(
      {
        text: 'PDF RAG',
        particleSize: 2.2,
        density: 4,
        color: 'currentColor',
        highlightColor: '#ff5a36',
        highlightMode: 'motion',
        shape: 'circle',
        intro: 'gather',
        scatter: 190,
        gatherDuration: 1600,
        stagger: 420,
        clickBurst: true,
        burstStrength: 1,
        pointerRepel: 42,
        repelRadius: 120,
        idleDrift: 0.8,
        trigger: 'mount',
        fontSize: 'clamp(3.5rem, 13vw, 9rem)',
        fontWeight: 800,
        fontFamily: 'inherit',
        glow: true
      },
      userOptions || {}
    );

    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container.style.overflow = 'hidden';

    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];
    let baseRgb = [0, 0, 0];
    let highlightRgb = parseColorToRgb(opts.highlightColor);
    let animId = null;
    let startTime = performance.now();
    let pointer = { x: -9999, y: -9999, active: false };
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function buildParticles() {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const metrics = resolveFontMetrics(
        container,
        opts.fontSize,
        opts.fontWeight,
        opts.fontFamily
      );

      const resolvedColor =
        opts.color === 'currentColor' ? getComputedStyle(container).color : opts.color;
      baseRgb = parseColorToRgb(resolvedColor);
      highlightRgb = parseColorToRgb(opts.highlightColor);

      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      const octx = offscreen.getContext('2d');

      octx.clearRect(0, 0, width, height);
      octx.fillStyle = '#000';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      let fontSizePx = metrics.fontSizePx;
      octx.font = `${metrics.fontWeight} ${fontSizePx}px ${metrics.fontFamily}`;
      const textWidth = octx.measureText(opts.text).width;
      const maxWidth = width * 0.92;
      if (textWidth > maxWidth && textWidth > 0) {
        fontSizePx = Math.floor(fontSizePx * (maxWidth / textWidth));
        octx.font = `${metrics.fontWeight} ${fontSizePx}px ${metrics.fontFamily}`;
      }

      octx.fillText(opts.text, width / 2, height / 2);

      const imageData = octx.getImageData(0, 0, width, height).data;
      const step = Math.max(1, Math.round(opts.density));
      const nextParticles = [];

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const alpha = imageData[(y * width + x) * 4 + 3];
          if (alpha > 128) {
            const angle = Math.random() * Math.PI * 2;
            const dist = (0.3 + Math.random() * 0.7) * opts.scatter;
            const sx =
              opts.intro === 'gather' && !prefersReducedMotion
                ? x + Math.cos(angle) * dist
                : x;
            const sy =
              opts.intro === 'gather' && !prefersReducedMotion
                ? y + Math.sin(angle) * dist
                : y;
            const normX = width > 0 ? x / width : 0.5;
            const delay =
              opts.intro === 'gather' && !prefersReducedMotion
                ? normX * opts.stagger * 0.65 + Math.random() * opts.stagger * 0.35
                : 0;

            nextParticles.push({
              tx: x,
              ty: y,
              sx: sx,
              sy: sy,
              x: sx,
              y: sy,
              vx: 0,
              vy: 0,
              delay: delay,
              phase: Math.random() * Math.PI * 2,
              driftSpeed: 0.6 + Math.random() * 0.8
            });
          }
        }
      }

      particles = nextParticles;
      startTime = performance.now();
    }

    function triggerBurst(cx, cy) {
      if (!opts.clickBurst || prefersReducedMotion) return;
      const radius = Math.max(opts.repelRadius * 1.8, 180);
      const strength = 14 * opts.burstStrength;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const falloff = dist < radius ? 1 - dist / radius : 0.15;
        const impulse = strength * falloff * (0.6 + Math.random() * 0.8);
        p.vx += (dx / dist) * impulse + (Math.random() - 0.5) * 2;
        p.vy += (dy / dist) * impulse + (Math.random() - 0.5) * 2;
      }
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    }

    function onClick(e) {
      const rect = canvas.getBoundingClientRect();
      triggerBurst(e.clientX - rect.left, e.clientY - rect.top);
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onClick);

    function render(now) {
      ctx.clearRect(0, 0, width, height);
      const elapsed = now - startTime;
      const radius = opts.particleSize * 0.55;
      const repelRadiusSq = opts.repelRadius * opts.repelRadius;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let homeX = p.tx;
        let homeY = p.ty;

        if (!prefersReducedMotion && opts.idleDrift > 0) {
          const t = now * 0.0015 * p.driftSpeed + p.phase;
          homeX += Math.cos(t) * opts.idleDrift;
          homeY += Math.sin(t * 0.9) * opts.idleDrift;
        }

        if (opts.intro === 'gather' && !prefersReducedMotion && elapsed < p.delay + opts.gatherDuration) {
          const localElapsed = Math.max(0, elapsed - p.delay);
          const progress = Math.min(1, localElapsed / Math.max(1, opts.gatherDuration));
          const eased = easeOutCubic(progress);
          const gatherX = p.sx + (homeX - p.sx) * eased;
          const gatherY = p.sy + (homeY - p.sy) * eased;
          p.x += (gatherX - p.x) * 0.35 + p.vx;
          p.y += (gatherY - p.y) * 0.35 + p.vy;
        } else {
          const springX = (homeX - p.x) * 0.12;
          const springY = (homeY - p.y) * 0.12;
          p.vx += springX;
          p.vy += springY;

          if (pointer.active && opts.pointerRepel > 0) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < repelRadiusSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const force = ((1 - dist / opts.repelRadius) * opts.pointerRepel) / 14;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }

        let highlightFactor = 0;
        if (opts.highlightMode === 'motion') {
          const disp = Math.hypot(p.x - p.tx, p.y - p.ty);
          const speed = Math.hypot(p.vx, p.vy);
          highlightFactor = Math.min(1, (disp / 28 + speed / 6) * 0.85);
        }

        const fill =
          highlightFactor > 0.02
            ? lerpColor(baseRgb, highlightRgb, highlightFactor)
            : `rgb(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]})`;

        ctx.fillStyle = fill;
        if (opts.glow) {
          ctx.shadowColor = highlightFactor > 0.15 ? opts.highlightColor : fill;
          ctx.shadowBlur = highlightFactor > 0.15 ? 8 : 3;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.beginPath();
        if (opts.shape === 'square') {
          const size = radius * 2;
          ctx.rect(p.x - radius, p.y - radius, size, size);
        } else {
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      animId = requestAnimationFrame(render);
    }

    buildParticles();
    if (opts.trigger === 'mount') {
      animId = requestAnimationFrame(render);
    }

    let resizeTimer = null;
    function handleResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildParticles, 120);
    }

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', handleResize);
    }

    return {
      destroy: function () {
        if (animId) cancelAnimationFrame(animId);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('click', onClick);
        if (resizeObserver) resizeObserver.disconnect();
        else window.removeEventListener('resize', handleResize);
      }
    };
  }

  global.initParticleText = initParticleText;
})(window);

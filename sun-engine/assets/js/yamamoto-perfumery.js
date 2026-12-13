(() => {
  const menu = document.querySelector('.ys-mobile-menu');
  const desktop = document.querySelector('.ys-desktop-navigation');
  const dialog = document.querySelector('.ys-lightbox');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preview = new URLSearchParams(location.search).has('fvvh') || new URLSearchParams(location.search).has('live');

  desktop?.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const item = event.target.closest('.ys-nav-item');
    if (!item?.querySelector('.ys-megapanel')) return;
    item.dataset.ysDismissed = '';
    item.firstElementChild.focus();
    event.stopPropagation();
  });

  desktop?.querySelectorAll('.ys-nav-item').forEach((item) => {
    const restore = () => {
      if (!item.matches(':focus-within, :hover')) delete item.dataset.ysDismissed;
    };
    item.addEventListener('pointerleave', restore);
    item.addEventListener('focusout', () => requestAnimationFrame(restore));
  });

  menu?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.firstElementChild.focus();
    }
  });
  menu?.querySelectorAll('a').forEach((anchor) => anchor.addEventListener('click', () => { menu.open = false; }));

  document.querySelectorAll('.ys-siblings').forEach((tabs) => {
    const active = tabs.querySelector('[aria-current="page"]');
    if (!active) return;
    const showCurrent = () => {
      if (tabs.scrollWidth <= tabs.clientWidth) return;
      const outer = tabs.getBoundingClientRect();
      const current = active.getBoundingClientRect();
      if (current.left < outer.left || current.right > outer.right) {
        tabs.scrollLeft += current.left - outer.left - (outer.width - current.width) / 2;
      }
    };
    showCurrent();
    document.fonts?.ready.then(showCurrent);
  });

  if (dialog?.showModal) {
    let opener;
    document.querySelectorAll('[data-ys-lightbox]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const image = dialog.querySelector('img');
        image.src = anchor.href;
        image.alt = anchor.dataset.alt ?? '';
        opener = anchor;
        dialog.showModal();
      });
    });
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
  }

  document.querySelectorAll('[data-ys-gallery]').forEach((gallery) => {
    const main = gallery.querySelector('[data-ys-gallery-main]');
    const slides = [...main.querySelectorAll('[data-ys-gallery-slide]')];
    const thumbs = [...gallery.querySelectorAll('[data-ys-gallery-select]')];
    const controls = main.querySelector('.ys-gallery-controls');
    const count = controls.querySelector('[data-ys-gallery-count]');
    const format = (number) => String(number).padStart(2, '0');
    let current = 0;
    let fade;
    let gesture;

    function select(index) {
      const next = (index + slides.length) % slides.length;
      if (next === current) return;
      const previous = slides[current];
      const incoming = slides[next];
      fade?.cancel();
      const motion = !preview && !reduced.matches && typeof incoming.animate === 'function';
      slides.forEach((slide) => {
        slide.hidden = slide !== incoming && (!motion || slide !== previous);
        slide.toggleAttribute('inert', slide !== incoming);
        if (slide === incoming) slide.removeAttribute('aria-hidden');
        else slide.setAttribute('aria-hidden', 'true');
        delete slide.dataset.front;
      });
      incoming.dataset.front = '';
      current = next;
      thumbs.forEach((thumb, i) => {
        if (i === next) thumb.setAttribute('aria-current', 'true');
        else thumb.removeAttribute('aria-current');
      });
      count.textContent = `${format(next + 1)} / ${format(slides.length)}`;
      if (!motion) return;
      fade = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)',
      });
      fade.addEventListener('finish', () => {
        if (slides[current] !== previous) previous.hidden = true;
      }, { once: true });
    }

    controls.hidden = false;
    controls.querySelectorAll('[data-ys-gallery-move]').forEach((button) => {
      button.addEventListener('click', () => select(current + Number(button.dataset.ysGalleryMove)));
    });
    thumbs.forEach((thumb, index) => {
      thumb.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(index);
      });
    });
    main.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('button')) return;
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    main.addEventListener('pointerup', (event) => {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      gesture = null;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5) select(current + (dx < 0 ? 1 : -1));
    });
    main.addEventListener('pointercancel', () => { gesture = null; });
    reduced.addEventListener('change', (event) => {
      if (!event.matches || !fade) return;
      fade.cancel();
      slides.forEach((slide, index) => { slide.hidden = index !== current; });
    });
  });

  document.querySelectorAll('.ys-news-controls').forEach((controls) => {
    const buttons = [...controls.querySelectorAll('button')];
    const list = controls.nextElementSibling;
    const rows = [...list.querySelectorAll('li')];
    if (!rows.length) return;
    controls.hidden = false;
    const panel = document.createElement('div');
    panel.id = list.id;
    list.removeAttribute('id');
    panel.setAttribute('role', 'tabpanel');
    list.replaceWith(panel);
    panel.append(list);
    buttons.forEach((button, index) => {
      button.hidden = index !== 0 && !rows.some((row) => row.dataset.category === button.textContent.trim());
      button.addEventListener('click', () => {
        buttons.forEach((current) => {
          current.setAttribute('aria-selected', String(current === button));
          current.tabIndex = current === button ? 0 : -1;
        });
        panel.setAttribute('aria-labelledby', button.id);
        let visible = 0;
        rows.forEach((row) => {
          const matches = index === 0 || row.dataset.category === button.textContent.trim();
          row.hidden = !matches || (document.body.classList.contains('ys-top') && visible >= 3);
          if (matches) visible += 1;
        });
      });
    });
    controls.addEventListener('keydown', (event) => {
      const active = buttons.filter((button) => !button.hidden);
      const current = active.indexOf(event.target);
      if (current < 0) return;
      let next;
      if (event.key === 'ArrowRight') next = (current + 1) % active.length;
      if (event.key === 'ArrowLeft') next = (current - 1 + active.length) % active.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = active.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      active[next].focus();
      active[next].click();
    });
    buttons[0].click();
  });

  const steps = [...document.querySelectorAll('.ys-contact-steps li')];
  const formHost = document.querySelector('.ys-form');
  const contact = document.querySelector('.ys-contact-grid');
  if (steps.length && formHost && contact && 'MutationObserver' in window) {
    const errorSummary = contact.querySelector('.ys-error-summary');
    const success = contact.querySelector('.ys-contact-success');
    const consent = formHost.querySelector('.contact-checkbox-group label:has(input[name="consent"])');
    const policyHref = formHost.dataset.ysPrivacyHref;
    if (consent && policyHref) {
      const text = [...consent.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.includes('個人情報保護方針'));
      if (text) {
        const [before, after] = text.textContent.split('個人情報保護方針');
        const policy = document.createElement('a');
        policy.href = policyHref;
        policy.textContent = '個人情報保護方針';
        text.replaceWith(before, policy, after);
      }
    }

    let step = 0;
    let submitted = false;
    formHost.addEventListener('submit', () => { submitted = true; }, true);
    function syncContactSteps() {
      const previous = step;
      step = formHost.querySelector('.contact-success') ? 2
        : formHost.querySelector('.contact-confirm.is-active') ? 1 : 0;
      contact.dataset.ysStep = String(step);
      steps.forEach((element, index) => {
        if (step === index) element.setAttribute('aria-current', 'step');
        else element.removeAttribute('aria-current');
      });

      const errors = [...formHost.querySelectorAll('.contact-error')].filter((element) => element.textContent.trim());
      if (errorSummary) {
        const summary = errors.length && step === 0 ? `入力内容に誤りがあります（${errors.length} か所）` : '';
        if (errorSummary.textContent !== summary) errorSummary.textContent = summary;
        errorSummary.hidden = summary === '';
        if (submitted && summary) {
          submitted = false;
          errorSummary.focus({ preventScroll: true });
          errorSummary.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
        }
      }
      if (step === 1) {
        formHost.querySelectorAll('.contact-confirm-table tr').forEach((row) => {
          if (row.querySelector('th')?.textContent.includes('同意')) row.hidden = true;
        });
      }
      if (success) {
        success.hidden = step !== 2;
        if (step === 2 && previous !== 2) success.focus();
      }
    }
    new MutationObserver(syncContactSteps).observe(formHost, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['class'],
    });
    syncContactSteps();
  }

  const hoverHeader = document.querySelector('.ys-header');
  const sections = [...document.querySelectorAll('.ys-section,.ys-cta')];
  let entering;
  if (!preview && !reduced.matches && 'IntersectionObserver' in window) {
    entering = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || document.hidden) return;
        entering.unobserve(entry.target);
        entry.target.animate(
          [{ opacity: .68, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
          { duration: 920, easing: 'cubic-bezier(.2,.7,.2,1)' },
        );
      });
    }, { threshold: .04 });
    sections.forEach((section) => section.querySelectorAll('.ys-copy,.ys-section-picture,.ys-card').forEach((element) => {
      entering.observe(element);
    }));
  }
  if (hoverHeader && !preview) {
    let pending = false;
    const syncHeader = () => {
      const y = Math.ceil(hoverHeader.getBoundingClientRect().bottom) + 2;
      const below = document.elementFromPoint(innerWidth / 2, y)?.closest('.ys-band,.ys-section,.ys-cta');
      hoverHeader.dataset.ysTone = below?.dataset.tone === 'deep' || below?.matches('.ys-band,.ys-cta') ? 'deep' : 'paper';
      pending = false;
    };
    addEventListener('scroll', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(syncHeader);
    }, { passive: true });
    syncHeader();
  }

  const trail = document.querySelector('.ys-scent-trail');
  const main = trail?.parentElement;
  if (!main) return;
  const paths = trail.querySelector('g');
  const targets = [...main.querySelectorAll('.ys-section, .ys-cta')];
  const namespace = 'http://www.w3.org/2000/svg';
  const maxWave = 13;
  const animated = [];
  let frame = 0;
  let gradient;
  let fadeHeight = 0;
  let revealed = 0;
  let previousTime = 0;
  let previousScroll = 0;
  let speed = 1;
  let phase = 0;

  function runningMotion() {
    return !preview && !reduced.matches && !document.hidden;
  }

  function createRevealMask(bounds) {
    const definitions = document.createElementNS(namespace, 'defs');
    const mask = document.createElementNS(namespace, 'mask');
    const rect = document.createElementNS(namespace, 'rect');
    gradient = document.createElementNS(namespace, 'linearGradient');
    gradient.id = 'ys-scent-reveal-gradient';
    gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
    gradient.setAttribute('x1', '0');
    gradient.setAttribute('x2', '0');
    for (let step = 0; step <= 8; step += 1) {
      const stop = document.createElementNS(namespace, 'stop');
      stop.setAttribute('stop-color', 'white');
      stop.setAttribute('offset', String(step / 8));
      stop.setAttribute('stop-opacity', String(1 - step / 8));
      gradient.append(stop);
    }
    mask.id = 'ys-scent-reveal';
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    mask.setAttribute('x', '0');
    mask.setAttribute('y', '0');
    mask.setAttribute('width', String(bounds.width));
    mask.setAttribute('height', String(bounds.height));
    rect.setAttribute('width', String(bounds.width));
    rect.setAttribute('height', String(bounds.height));
    rect.setAttribute('fill', 'url(#ys-scent-reveal-gradient)');
    mask.append(rect);
    definitions.append(gradient, mask);
    definitions.dataset.reveal = '';
    trail.prepend(definitions);
    paths.setAttribute('mask', 'url(#ys-scent-reveal)');
  }

  function cacheWave(path, length, line) {
    const samples = [];
    const intervals = Math.max(2, Math.ceil(length / 18));
    for (let index = 0; index <= intervals; index += 1) {
      const distance = index * length / intervals;
      const point = path.getPointAtLength(distance);
      const before = path.getPointAtLength(Math.max(0, distance - 1));
      const after = path.getPointAtLength(Math.min(length, distance + 1));
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const magnitude = Math.hypot(dx, dy) || 1;
      const edge = Math.min(1, distance / 300, (length - distance) / 300);
      samples.push({ x: point.x, y: point.y, dx: -dy / magnitude, dy: dx / magnitude, distance, edge });
    }
    animated.push({
      path, samples, line,
      start: Math.min(samples[0].y, samples.at(-1).y),
      end: Math.max(samples[0].y, samples.at(-1).y),
    });
  }

  function tick(time) {
    frame = 0;
    if (!runningMotion()) {
      if (!document.hidden && gradient) schedule();
      return;
    }
    if (!gradient) return;
    const bounds = main.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return;
    const elapsed = previousTime ? Math.min(.05, (time - previousTime) / 1000) : 0;
    const scrollDistance = Math.abs(scrollY - previousScroll);
    const acceleration = 1 + Math.min(2, scrollDistance / 12);
    speed += (acceleration - speed) * (1 - Math.exp(-elapsed * 3));
    phase += elapsed * speed;
    previousTime = time;
    previousScroll = scrollY;

    const leading = -bounds.top + innerHeight * .8 + fadeHeight * .55;
    if (!revealed || scrollDistance > innerHeight) revealed = Math.max(revealed, leading);
    const remaining = Math.max(0, leading - revealed);
    revealed += Math.min(1100 * elapsed, remaining * (1 - Math.exp(-2.2 * elapsed)));
    gradient.setAttribute('y1', String(revealed - fadeHeight));
    gradient.setAttribute('y2', String(revealed));

    for (const wave of animated) {
      if (wave.end + bounds.top < -maxWave || wave.start + bounds.top > innerHeight + maxWave) continue;
      const shape = wave.samples.map((sample, index) => {
        const p = sample.distance;
        const displacement = sample.edge * (
          Math.sin((p - phase * 29) * Math.PI * 2 / (490 + wave.line * 220)) * 8 +
          Math.sin((p + phase * 14) * Math.PI * 2 / (236 + wave.line * 95)) * 5
        );
        const x = sample.x + sample.dx * displacement;
        const y = sample.y + sample.dy * displacement;
        return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
      }).join(' ');
      wave.path.setAttribute('d', shape);
    }
    frame = requestAnimationFrame(tick);
  }

  function resumeTrail() {
    if (!runningMotion() || frame) return;
    if (!gradient) {
      schedule();
      return;
    }
    previousTime = 0;
    frame = requestAnimationFrame(tick);
  }

  function draw() {
    if (document.hidden) return;
    const bounds = main.getBoundingClientRect();
    const mobile = bounds.width <= 700;
    const clearance = mobile ? 24 : 38;
    const outer = clearance * 2;
    const definitions = document.createElementNS(namespace, 'defs');
    paths.replaceChildren(definitions);
    trail.querySelector('defs[data-reveal]')?.remove();
    paths.removeAttribute('mask');
    animated.length = 0;
    gradient = null;
    trail.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    const canAnimate = runningMotion();
    fadeHeight = mobile ? 165 : 285;
    if (canAnimate) createRevealMask(bounds);
    const range = document.createRange();
    const samplingClearance = clearance + 5;
    const verticalClearance = samplingClearance + (canAnimate ? 14 : 0);
    const textRects = [...main.querySelectorAll('.ys-copy :is(h1,h2,p,a),.ys-card-copy :is(h3,p,a),.ys-news li,.ys-hero-end')]
      .flatMap((node) => {
        range.selectNodeContents(node);
        return [...range.getClientRects()];
      })
      .filter((rect) => rect.width && rect.height)
      .map((rect) => ({
        left: rect.left - bounds.left - samplingClearance, right: rect.right - bounds.left + samplingClearance,
        top: rect.top - bounds.top - verticalClearance, bottom: rect.bottom - bounds.top + verticalClearance,
      }));
    for (const [index, section] of targets.entries()) {
      const box = section.getBoundingClientRect();
      const top = box.top - bounds.top;
      const bottom = box.bottom - bounds.top;
      const dark = section.dataset.tone === 'deep' || section.classList.contains('ys-cta');
      const right = index % 2 === 0;
      const start = right ? bounds.width + outer : -outer;
      const end = right ? -outer : bounds.width + outer;
      const last = index === targets.length - 1;
      const light = ['#8e86be', '#7c9e8b', '#8e86be'];
      const night = ['#fff', '#e2dbfa', '#fff'];
      for (let line = 0; line < 3; line += 1) {
        const offset = 5 * line;
        const path = document.createElementNS(namespace, 'path');
        path.setAttribute('stroke-width', String([1.2, .85, .7][line]));
        paths.append(path);
        const candidates = [0, .14, .3, .46, .6].map((position) => {
          const begin = top + Math.min((bottom - top) * position, box.width * .3) + offset;
          const finish = Math.min(bottom + offset, begin + Math.max(75, Math.min(box.width * .46, (bottom - top) * .55)));
          const a = start + (end - start) * .24;
          const b = start + (end - start) * .72;
          const mid = (begin + finish) * .5;
          return `M ${start} ${begin} C ${a} ${begin + 8}, ${b} ${mid}, ${end} ${finish}`;
        });
        if (!mobile && section.id === 'fv') {
          const width = bounds.width;
          const height = bottom - top;
          for (const startHeight of [.15, .22, .3]) {
            const y = top + height * startHeight + offset;
            candidates.unshift(
              `M ${width * .95} ${y} C ${width * .82} ${y + height * .1}, ${width * .75} ${y + height * .28}, ${width * .64} ${y + height * .42}`,
            );
          }
        }

        function isClear(length, margin) {
          for (let distance = 0; distance <= length; distance += 4) {
            const point = path.getPointAtLength(distance);
            if (textRects.some((rect) => point.x > rect.left - margin && point.x < rect.right + margin &&
                point.y > rect.top - margin && point.y < rect.bottom + margin)) return false;
          }
          return true;
        }

        let staticShape = '';
        let waveLength = 0;
        for (const candidate of candidates) {
          path.setAttribute('d', candidate);
          const length = path.getTotalLength();
          if (!isClear(length, 0)) continue;
          staticShape ||= candidate;
          if (!canAnimate) break;
          if (isClear(length, maxWave + 3)) {
            waveLength = length;
            break;
          }
        }
        if (!staticShape) {
          // If full-width arcs collide with the text, keep the same motif in a measured side gutter.
          const gutter = Math.min(clearance * .65, bounds.width * .035);
          for (const x of [right ? bounds.width - gutter : gutter, right ? gutter : bounds.width - gutter]) {
            const startY = top + (bottom - top) * .14 + offset;
            const endY = top + Math.min((bottom - top) * .78, 290) + offset;
            const curve = x < bounds.width / 2 ? gutter * .4 : -gutter * .4;
            const candidate = `M ${x} ${startY} C ${x + curve} ${startY + 45}, ${x - curve} ${endY - 30}, ${x} ${endY}`;
            path.setAttribute('d', candidate);
            const length = path.getTotalLength();
            if (!isClear(length, -Math.min(14, samplingClearance * .4))) continue;
            staticShape = candidate;
            break;
          }
        }
        if (!staticShape) { path.remove(); continue; }
        if (waveLength) cacheWave(path, waveLength, line);
        else path.setAttribute('d', staticShape);

        const gradient = document.createElementNS(namespace, 'linearGradient');
        const id = `ys-trail-${index}-${line}`;
        gradient.id = id;
        gradient.setAttribute('x1', right ? '100%' : '0%');
        gradient.setAttribute('x2', right ? '0%' : '100%');
        const stops = last ? [[0, 0],[.23, .72],[.63, .18],[1, 0]] : [[0, 0],[.16, .74],[.84, .74],[1, 0]];
        stops.forEach(([offset, opacity]) => {
          const stop = document.createElementNS(namespace, 'stop');
          stop.setAttribute('offset', String(offset));
          stop.setAttribute('stop-color', dark ? night[line] : light[line]);
          stop.setAttribute('stop-opacity', String(opacity));
          gradient.append(stop);
        });
        definitions.append(gradient);
        path.setAttribute('stroke', `url(#${id})`);
      }
    }
    resumeTrail();
  }

  let scheduled = false;
  const schedule = () => {
    if (scheduled || document.hidden) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      draw();
    });
  };

  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(main);
  document.fonts?.ready.then(schedule);
  function updateMotion() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    schedule();
  }

  addEventListener('scroll', resumeTrail, { passive: true });
  document.addEventListener('visibilitychange', updateMotion);
  reduced.addEventListener('change', updateMotion);
  schedule();
})();

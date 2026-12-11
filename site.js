(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function syncOverlayLock() {
    var anyOpen = $$('dialog[open]').length > 0;
    document.body.classList.toggle('overlay-open', anyOpen);
    document.body.classList.toggle('lock', anyOpen || $('#mobile-menu').classList.contains('open'));
  }

  /* ---------- Header: auto-hide on scroll + top-edge hover reveal ---------- */
  var header = $('.site-header');
  var isTouch = window.matchMedia('(hover: none)').matches;
  var lastY = window.scrollY || 0;
  var pointerRevealed = false;
  var scrollUpRevealed = false;

  function syncHeader() {
    var y = window.scrollY || 0;
    header.classList.toggle('scrolled', y > 8);
    if (y <= 40) {
      header.classList.remove('is-hidden', 'is-revealed');
      pointerRevealed = false;
      scrollUpRevealed = false;
    } else {
      header.classList.add('is-hidden');
      header.classList.toggle('is-revealed', pointerRevealed || (isTouch && scrollUpRevealed));
    }
  }

  window.addEventListener('scroll', function () {
    var y = window.scrollY || 0;
    if (isTouch && y > 40) {
      if (lastY - y > 18) scrollUpRevealed = true;
      else if (y - lastY > 12) scrollUpRevealed = false;
    } else if (!isTouch) {
      scrollUpRevealed = false;
    }
    lastY = y;
    syncHeader();
  }, { passive: true });

  document.addEventListener('mousemove', function (e) {
    if ((window.scrollY || 0) <= 40) return;
    var triggerZone = 44;
    var keepZone = (header ? header.offsetHeight : 66) + 24;
    if (e.clientY <= triggerZone) {
      pointerRevealed = true;
      syncHeader();
    } else if (pointerRevealed && e.clientY > keepZone) {
      pointerRevealed = false;
      syncHeader();
    }
  }, { passive: true });

  document.addEventListener('mouseleave', function () {
    if (pointerRevealed) {
      pointerRevealed = false;
      syncHeader();
    }
  });
  syncHeader();

  /* ---------- Navbar desktop: sliding hover pill ---------- */
  var nav = $('.nav-desktop');
  var pill = $('.nav-pill', nav);
  var links = $$('a', nav);
  var activeLink = null;

  function movePill(a, instant) {
    if (!nav || !pill) return;
    if (!a) { pill.style.opacity = 0; return; }
    var nr = nav.getBoundingClientRect();
    var ar = a.getBoundingClientRect();
    pill.classList.toggle('no-anim', !!instant);
    pill.style.width = ar.width + 'px';
    pill.style.transform = 'translateX(' + (ar.left - nr.left) + 'px)';
    pill.style.opacity = 1;
  }
  function restPill() { movePill(activeLink); }

  if (nav && pill) {
    links.forEach(function (a) {
      a.addEventListener('mouseenter', function () { movePill(a, pill.style.opacity === '0' || !pill.style.opacity); });
      a.addEventListener('focus', function () { movePill(a); });
    });
    nav.addEventListener('mouseleave', restPill);
    nav.addEventListener('focusout', restPill);
    window.addEventListener('resize', restPill);
  }

  /* ---------- Smooth anchor scroll on explicit navigation clicks ---------- */
  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (!id || id === '#') return;
      var target = $(id);
      if (!target) return;
      e.preventDefault();
      if (menu && menu.classList.contains('open')) {
        menu.classList.remove('open');
        openBtn.setAttribute('aria-expanded', false);
        menu.setAttribute('aria-hidden', true);
        syncOverlayLock();
      }
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });

  /* ---------- Slide active state (Navbar + Right Slide Rail) + Full-Slide Wheel Stepper ---------- */
  var slides = $$('.slide-section');
  var railDots = $$('.rail-dot');
  var mmLinks = $$('.mm-link');
  var desktopSlideQuery = window.matchMedia('(min-width: 981px) and (min-height: 700px)');
  var currentSlideIdx = 0;
  var wheelLockUntil = 0;

  function goToSlide(idx) {
    if (!slides.length) return;
    if (idx < 0) idx = 0;
    if (idx >= slides.length) idx = slides.length - 1;
    currentSlideIdx = idx;
    var targetY = slides[idx].offsetTop;
    window.scrollTo({ top: targetY, behavior: reduce ? 'auto' : 'smooth' });
  }

  function activeSlideIndex() {
    var y = window.scrollY || 0;
    var mid = y + (window.innerHeight * 0.45);
    for (var i = 0; i < slides.length; i++) {
      var top = slides[i].offsetTop;
      var bot = top + slides[i].offsetHeight;
      if (mid >= top && mid < bot) return i;
    }
    return slides.length - 1;
  }

  window.addEventListener('wheel', function (e) {
    if (!desktopSlideQuery.matches || document.body.classList.contains('lock')) return;
    if (e.ctrlKey || Math.abs(e.deltaY) < 4) return;
    var now = Date.now();
    if (now < wheelLockUntil) { e.preventDefault(); return; }

    var cur = activeSlideIndex();
    var el = slides[cur];
    var dir = e.deltaY > 0 ? 1 : -1;
    var isTall = el && el.offsetHeight > window.innerHeight + 12;

    if (isTall) {
      var rect = el.getBoundingClientRect();
      if (dir > 0 && rect.bottom > window.innerHeight + 12) return;
      if (dir < 0 && rect.top < -12) return;
    }

    e.preventDefault();
    wheelLockUntil = now + 620;
    goToSlide(cur + dir);
  }, { passive: false });

  document.addEventListener('keydown', function (e) {
    if (!desktopSlideQuery.matches || document.body.classList.contains('lock')) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key !== 'ArrowDown' && e.key !== 'PageDown' && e.key !== 'ArrowUp' && e.key !== 'PageUp') return;

    var cur = activeSlideIndex();
    var el = slides[cur];
    var dir = (e.key === 'ArrowDown' || e.key === 'PageDown') ? 1 : -1;
    var isTall = el && el.offsetHeight > window.innerHeight + 12;

    if (isTall) {
      var rect = el.getBoundingClientRect();
      if (dir > 0 && rect.bottom > window.innerHeight + 12) return;
      if (dir < 0 && rect.top < -12) return;
    }

    e.preventDefault();
    goToSlide(cur + dir);
  });

  if ('IntersectionObserver' in window && slides.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        for (var i = 0; i < slides.length; i++) {
          if (slides[i] === e.target) { currentSlideIdx = i; break; }
        }
        links.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + id;
          a.classList.toggle('active', on);
          if (on) activeLink = a;
        });
        if (id === 'cover') activeLink = null;
        restPill();
        railDots.forEach(function (d) {
          d.classList.toggle('active', d.getAttribute('href') === '#' + id);
        });
      });
    }, { rootMargin: '-42% 0px -48% 0px' });
    slides.forEach(function (s) { so.observe(s); });
  }

  /* ---------- Mobile menu drawer ---------- */
  var menu = $('#mobile-menu');
  var openBtn = $('.menu-btn');
  var closeBtn = $('.mm-close');

  function setMenu(open) {
    menu.classList.toggle('open', open);
    openBtn.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    syncOverlayLock();
    if (open) closeBtn.focus(); else openBtn.focus({ preventScroll: true });
  }
  openBtn.addEventListener('click', function () { setMenu(true); });
  closeBtn.addEventListener('click', function () { setMenu(false); });
  mmLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      menu.classList.remove('open');
      openBtn.setAttribute('aria-expanded', false);
      menu.setAttribute('aria-hidden', true);
      syncOverlayLock();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false);
  });
  window.matchMedia('(min-width: 821px)').addEventListener('change', function (m) {
    if (m.matches && menu.classList.contains('open')) setMenu(false);
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('.reveal, .section-head');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Shared Lightbox for project images ---------- */
  var lb = $('#img-lightbox');
  var lbImg = $('.lb-img', lb);
  var lbCap = $('.lb-caption', lb);
  var lastShotBtn = null;

  function openLightbox(src, alt, caption, triggerEl) {
    if (!lb) return;
    lbImg.src = src;
    lbImg.alt = alt || caption || 'Project preview';
    lbCap.textContent = caption || alt || '';
    lastShotBtn = triggerEl || null;
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
    syncOverlayLock();
  }
  function closeLightbox() {
    if (!lb || !lb.open) return;
    if (reduce) { lb.close(); return; }
    lb.classList.add('closing');
    setTimeout(function () { lb.classList.remove('closing'); lb.close(); }, 200);
  }
  if (lb) {
    $$('.shot-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = $('img', btn);
        var fig = btn.closest('.proj-shot');
        var cap = fig ? $('figcaption', fig) : null;
        openLightbox(img.currentSrc || img.src, img.alt, cap ? cap.textContent : img.alt, btn);
      });
    });
    $('.lb-close', lb).addEventListener('click', closeLightbox);
    lb.addEventListener('cancel', function (e) { e.preventDefault(); closeLightbox(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
    lb.addEventListener('close', function () {
      syncOverlayLock();
      if (lastShotBtn) lastShotBtn.focus({ preventScroll: true });
    });
  }

  /* ---------- Unified Blurred Project Modal (Core Competencies + Works) ---------- */
  var portfolioDataEl = $('#portfolio-data');
  var portfolioData = portfolioDataEl ? JSON.parse(portfolioDataEl.textContent) : { pillars: [], projects: [], certificates: [] };
  var projectsById = {};
  (portfolioData.projects || []).forEach(function (p) { projectsById[p.id] = p; });

  var projDlg = $('#project-dlg');
  var projKicker = $('.dlg-kicker', projDlg);
  var projTitle = $('.dlg-title', projDlg);
  var projSub = $('.dlg-sub', projDlg);
  var projBody = $('.pillar-modal-body', projDlg);
  var lastProjTrigger = null;
  var projNav = { list: [], index: 0, mode: 'works', label: 'All Works' };
  var projSliding = false;
  var ANIM_CLASSES = ['proj-anim-out-left', 'proj-anim-out-right', 'proj-anim-in-right', 'proj-anim-in-left'];

  function clearProjAnim(targets) {
    targets.forEach(function (el) {
      if (!el) return;
      ANIM_CLASSES.forEach(function (c) { el.classList.remove(c); });
    });
  }

  function navigateProject(dir) {
    if (projSliding) return;
    var nextIdx = projNav.index + dir;
    if (nextIdx < 0 || nextIdx >= projNav.list.length) return;
    if (reduce) {
      projNav.index = nextIdx;
      renderProjectModal();
      return;
    }
    var targets = [$('.dlg-head-copy', projDlg), projBody].filter(Boolean);
    var outCls = dir > 0 ? 'proj-anim-out-left' : 'proj-anim-out-right';
    var inCls = dir > 0 ? 'proj-anim-in-right' : 'proj-anim-in-left';

    projSliding = true;
    clearProjAnim(targets);
    void projBody.offsetWidth;
    targets.forEach(function (el) { el.classList.add(outCls); });

    setTimeout(function () {
      if (!projDlg.open) { projSliding = false; return; }
      projNav.index = nextIdx;
      renderProjectModal();
      clearProjAnim(targets);
      void projBody.offsetWidth;
      targets.forEach(function (el) { el.classList.add(inCls); });
      setTimeout(function () {
        clearProjAnim(targets);
        projSliding = false;
      }, 310);
    }, 160);
  }

  function renderProjectModal() {
    var entry = projNav.list[projNav.index];
    if (!entry || !projDlg) return;
    var proj = entry.project || entry;
    var total = projNav.list.length;
    var idx = projNav.index;

    if (projNav.mode === 'pillar' && entry.pillar) {
      projKicker.textContent = 'Pillar ' + entry.pillar.num + ' · Featured Project (' + (idx + 1) + ' / ' + total + ')';
      projSub.textContent = entry.pillar.title + ' · ' + proj.context;
    } else {
      projKicker.textContent = projNav.label + ' · ' + (idx + 1) + ' / ' + total;
      projSub.textContent = proj.context;
    }
    projTitle.textContent = proj.title;

    var shotsHtml = (proj.previews || []).map(function (sh) {
      var cls = sh.contain ? 'shot-btn shot-contain' : 'shot-btn';
      return '<figure class="proj-shot">' +
        '<button type="button" class="' + cls + '" data-src="' + escHtml(sh.src) + '" data-cap="' + escHtml(sh.caption) + '" aria-label="Zoom preview: ' + escHtml(sh.caption) + '">' +
          '<img src="' + escHtml(sh.src) + '" alt="' + escHtml(sh.caption) + '" width="' + sh.width + '" height="' + sh.height + '">' +
          '<span class="shot-zoom" aria-hidden="true">Zoom</span>' +
        '</button>' +
        '<figcaption>' + escHtml(sh.caption) + '</figcaption>' +
      '</figure>';
    }).join('');

    var tagsHtml = (proj.stack || []).map(function (t) {
      return '<span class="ed-tag">' + escHtml(t) + '</span>';
    }).join('');

    var repoHtml = proj.github
      ? '<a class="ed-link" href="' + escHtml(proj.github) + '" target="_blank" rel="noopener noreferrer">' +
          'GitHub Repository <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</a>'
      : '<span class="no-repo">Academic case study archive.</span>';

    var prevDis = idx <= 0 ? ' disabled' : '';
    var nextDis = idx >= total - 1 ? ' disabled' : '';

    projBody.innerHTML =
      '<div class="pm-shots">' + shotsHtml + '</div>' +
      '<p class="ed-project-desc">' + escHtml(proj.desc) + '</p>' +
      '<div class="ed-tags">' + tagsHtml + '</div>' +
      '<div class="pm-foot">' +
        '<div>' + repoHtml + '</div>' +
        '<div class="pm-nav-wrap">' +
          '<span class="pm-nav-pos">' + (idx + 1) + ' / ' + total + '</span>' +
          '<button type="button" class="cert-nav-btn pm-nav" data-dir="-1"' + prevDis + '>← Previous Project</button>' +
          '<button type="button" class="cert-nav-btn pm-nav" data-dir="1"' + nextDis + '>Next Project →</button>' +
        '</div>' +
      '</div>';

    $$('.shot-btn', projBody).forEach(function (sb) {
      sb.addEventListener('click', function () {
        openLightbox(sb.getAttribute('data-src'), sb.getAttribute('data-cap'), sb.getAttribute('data-cap'), sb);
      });
    });

    $$('.pm-nav', projBody).forEach(function (nb) {
      nb.addEventListener('click', function () {
        navigateProject(parseInt(nb.getAttribute('data-dir'), 10));
      });
    });

    projBody.scrollTop = 0;
    if (!projDlg.open) {
      projSliding = false;
      clearProjAnim([$('.dlg-head-copy', projDlg), projBody]);
      if (projDlg.showModal) projDlg.showModal(); else projDlg.setAttribute('open', '');
    }
    syncOverlayLock();
  }

  function openPillarModal(idx, triggerBtn) {
    var list = (portfolioData.pillars || []).map(function (pil) {
      return { pillar: pil, project: projectsById[pil.featured_project_id] };
    }).filter(function (entry) { return !!entry.project; });
    if (!list[idx]) return;
    lastProjTrigger = triggerBtn || null;
    projNav = { list: list, index: idx, mode: 'pillar', label: 'Core Competencies' };
    renderProjectModal();
  }

  function closeProjDlg() {
    if (!projDlg || !projDlg.open) return;
    if (reduce) { projDlg.close(); return; }
    projDlg.classList.add('closing');
    setTimeout(function () { projDlg.classList.remove('closing'); projDlg.close(); }, 210);
  }

  if (projDlg) {
    $$('.pillar-card').forEach(function (card) {
      card.addEventListener('click', function () {
        var idx = parseInt(card.getAttribute('data-pillar-index'), 10);
        openPillarModal(idx, card);
      });
    });
    $('.dlg-close', projDlg).addEventListener('click', closeProjDlg);
    projDlg.addEventListener('cancel', function (e) { e.preventDefault(); closeProjDlg(); });
    projDlg.addEventListener('click', function (e) { if (e.target === projDlg) closeProjDlg(); });
    projDlg.addEventListener('close', function () {
      projSliding = false;
      clearProjAnim([$('.dlg-head-copy', projDlg), projBody]);
      syncOverlayLock();
      if (lastProjTrigger) lastProjTrigger.focus({ preventScroll: true });
    });
    projDlg.addEventListener('keydown', function (e) {
      if (lb && lb.open) return;
      if (e.key === 'ArrowLeft' && projNav.index > 0) {
        e.preventDefault();
        navigateProject(-1);
      } else if (e.key === 'ArrowRight' && projNav.index < projNav.list.length - 1) {
        e.preventDefault();
        navigateProject(1);
      }
    });
  }

  /* ---------- SLIDE 4: What I've Built (3x3 Grid -> Blur Project Modal w/ Category Prev/Next) ---------- */
  var activeCat = 'all';
  var activeCatLabel = 'All Works';
  var projCards = $$('.proj-card');
  var catBtns = $$('.cat-btn');

  function openWorkModal(projId, triggerBtn) {
    var filtered = (portfolioData.projects || []).filter(function (p) {
      return activeCat === 'all' || p.category === activeCat;
    });
    var idx = -1;
    for (var i = 0; i < filtered.length; i++) {
      if (filtered[i].id === projId) { idx = i; break; }
    }
    if (idx === -1) return;
    lastProjTrigger = triggerBtn || null;
    projNav = { list: filtered, index: idx, mode: 'works', label: activeCatLabel };
    renderProjectModal();
  }

  projCards.forEach(function (card) {
    card.addEventListener('click', function () {
      openWorkModal(card.getAttribute('data-project-id'), card);
    });
  });

  catBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      catBtns.forEach(function (x) { x.classList.remove('active'); x.setAttribute('aria-pressed', false); });
      b.classList.add('active'); b.setAttribute('aria-pressed', true);
      activeCat = b.getAttribute('data-cat') || 'all';
      activeCatLabel = b.getAttribute('data-label') || 'All Works';
      var n = 0;
      projCards.forEach(function (c) {
        var show = activeCat === 'all' || c.getAttribute('data-cat') === activeCat;
        c.hidden = !show;
        if (show) {
          c.classList.remove('pop'); void c.offsetWidth;
          c.style.setProperty('--d', (n++ * 45) + 'ms');
          c.classList.add('pop');
        }
      });
    });
  });

  /* ---------- SLIDE 5: Certificate (Unified dark folders -> 2-stage blur overlay) ---------- */
  var certGroups = portfolioData.certificates || [];
  var certById = {};
  certGroups.forEach(function (g) { certById[g.id] = g; });

  var dlg = $('#cert-dlg');
  var stageGrid = $('#cert-stage-grid');
  var stageDetail = $('#cert-stage-detail');
  var dlgTitle = $('.dlg-title', dlg);
  var dlgSub = $('.dlg-sub', dlg);
  var dlgKicker = $('.dlg-kicker', dlg);
  var dlgGrid = $('#cert-thumb-grid', dlg);

  var backBtn = $('.dlg-back-btn', dlg);
  var dlgPos = $('.dlg-pos', dlg);
  var detailMedia = $('.cert-detail-media', dlg);
  var detailKicker = $('.cert-detail-kicker', dlg);
  var detailTitle = $('.cert-detail-title', dlg);
  var detailMeta = $('.cert-detail-meta', dlg);
  var detailActions = $('.cert-detail-actions', dlg);

  var currentGroup = null;
  var currentItemIndex = 0;
  var lastFolder = null;
  var lastPointerType = 'mouse';

  function showGridStage() {
    stageDetail.hidden = true;
    stageGrid.hidden = false;
  }

  function renderGridStage(group) {
    dlgKicker.textContent = group.items.length + (group.items.length === 1 ? ' Certificate' : ' Certificates');
    dlgTitle.textContent = group.title;
    dlgSub.textContent = group.sub;
    dlgGrid.innerHTML = '';

    group.items.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cert-thumb-card';
      btn.style.setProperty('--i', idx);

      var numStr = (idx + 1 < 10 ? '0' : '') + (idx + 1);
      var mediaHtml = '<img src="' + escHtml(item.image) + '" alt="' + escHtml(item.title) + '" width="1100" height="850" loading="lazy">';
      var specBadge = item.specialization ? '<span class="cert-thumb-spec">Specialization</span>' : '';

      btn.innerHTML =
        '<div class="cert-thumb-media">' + mediaHtml + '<span class="cert-thumb-num">' + numStr + '</span>' + specBadge + '</div>' +
        '<div class="cert-thumb-body">' +
          '<div class="cert-thumb-title">' + escHtml(item.title) + '</div>' +
          '<span class="cert-thumb-hint">View credential details</span>' +
        '</div>';

      btn.addEventListener('click', function () {
        openDetailStage(idx);
      });
      dlgGrid.appendChild(btn);
    });

    dlgGrid.scrollTop = 0;
    showGridStage();
  }

  function openDetailStage(idx) {
    if (!currentGroup || !currentGroup.items[idx]) return;
    currentItemIndex = idx;
    var item = currentGroup.items[idx];
    var total = currentGroup.items.length;

    dlgPos.textContent = (idx + 1) + ' / ' + total;
    detailKicker.textContent = currentGroup.title + (item.specialization ? ' · Specialization' : '');
    detailTitle.textContent = item.title;

    detailMedia.innerHTML = '<img src="' + escHtml(item.image) + '" alt="Certificate ' + escHtml(item.title) + '" width="1100" height="850">';

    detailMeta.innerHTML =
      '<dt>Issuer</dt><dd>' + escHtml(item.issuer) + '</dd>' +
      '<dt>Credential ID</dt><dd>' + escHtml(item.code || 'Verified Archive') + '</dd>' +
      '<dt>Type</dt><dd>' + (item.specialization ? 'Specialization' : 'Course Certificate') + '</dd>';

    var verifyLabel = item.url && item.url.indexOf('coursera.org') !== -1 ? 'Verify on Coursera' : 'Verify Credential';
    var verifyHtml = item.url
      ? '<a class="verify-btn" href="' + escHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span>' + verifyLabel + '</span>' +
          '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</a>'
      : '<div class="no-link-box">Issued via ' + escHtml(item.issuer) + ' (Adobe Learning Manager).</div>';

    var prevDisabled = idx === 0 ? ' disabled' : '';
    var nextDisabled = idx === total - 1 ? ' disabled' : '';
    detailActions.innerHTML = verifyHtml +
      '<div class="cert-nav-row">' +
        '<button type="button" class="cert-nav-btn" data-dir="-1"' + prevDisabled + '>← Previous</button>' +
        '<button type="button" class="cert-nav-btn" data-dir="1"' + nextDisabled + '>Next →</button>' +
      '</div>';

    $$('.cert-nav-btn', detailActions).forEach(function (nb) {
      nb.addEventListener('click', function () {
        var dir = parseInt(nb.getAttribute('data-dir'), 10);
        openDetailStage(currentItemIndex + dir);
      });
    });

    stageGrid.hidden = true;
    stageDetail.hidden = false;
    $('.cert-detail-layout', dlg).scrollTop = 0;
    backBtn.focus({ preventScroll: true });
  }

  function openCertOverlay(folderBtn) {
    var gid = folderBtn.getAttribute('data-group');
    var group = certById[gid];
    if (!group) return;
    currentGroup = group;
    lastFolder = folderBtn;
    renderGridStage(group);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    syncOverlayLock();
  }

  function closeDlg() {
    if (!dlg.open) return;
    if (reduce) { dlg.close(); return; }
    dlg.classList.add('closing');
    setTimeout(function () { dlg.classList.remove('closing'); dlg.close(); }, 210);
  }

  var folders = $$('.cert-folder');
  folders.forEach(function (folder) {
    folder.addEventListener('pointerdown', function (e) {
      lastPointerType = e.pointerType || 'mouse';
    });
    folder.addEventListener('click', function () {
      if (lastPointerType === 'touch' && !folder.classList.contains('is-peeking')) {
        folders.forEach(function (f) { f.classList.remove('is-peeking'); });
        folder.classList.add('is-peeking');
        return;
      }
      folders.forEach(function (f) { f.classList.remove('is-peeking'); });
      openCertOverlay(folder);
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.cert-folder')) {
      folders.forEach(function (f) { f.classList.remove('is-peeking'); });
    }
  });

  backBtn.addEventListener('click', function () {
    showGridStage();
    var target = $$('.cert-thumb-card', dlgGrid)[currentItemIndex];
    if (target) target.focus({ preventScroll: true });
  });

  $$('.dlg-close', dlg).forEach(function (btn) {
    btn.addEventListener('click', closeDlg);
  });

  dlg.addEventListener('close', function () {
    syncOverlayLock();
    showGridStage();
    if (lastFolder) lastFolder.focus({ preventScroll: true });
  });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeDlg(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });

  dlg.addEventListener('keydown', function (e) {
    if (stageDetail.hidden) return;
    if (e.key === 'ArrowLeft' && currentItemIndex > 0) {
      e.preventDefault();
      openDetailStage(currentItemIndex - 1);
    } else if (e.key === 'ArrowRight' && currentGroup && currentItemIndex < currentGroup.items.length - 1) {
      e.preventDefault();
      openDetailStage(currentItemIndex + 1);
    }
  });

  /* ---------- Search filter ---------- */
  var search = $('#cred-search');
  var empty = $('.no-result');
  if (search) {
    search.addEventListener('input', function () {
      var q = search.value.toLowerCase().trim();
      var shown = 0;
      folders.forEach(function (g) {
        g.classList.remove('is-peeking');
        var ok = !q || g.getAttribute('data-text').indexOf(q) !== -1;
        g.hidden = !ok;
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
    });
  }
})();

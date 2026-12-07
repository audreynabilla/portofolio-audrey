(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: auto-hide saat scroll + reveal saat hover atas ---------- */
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
    var keepZone = (header ? header.offsetHeight : 68) + 24;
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

  /* ---------- Navbar desktop: pill yang mengikuti hover ---------- */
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

  /* ---------- Section aktif ---------- */
  var sections = $$('main section[id]');
  var mmLinks = $$('.mm-link');
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        links.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + id;
          a.classList.toggle('active', on);
          if (on) activeLink = a;
        });
        restPill();
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ---------- Menu HP (geser dari kanan) ---------- */
  var menu = $('#mobile-menu');
  var openBtn = $('.menu-btn');
  var closeBtn = $('.mm-close');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    document.body.classList.toggle('lock', open);
    openBtn.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    if (open) closeBtn.focus(); else openBtn.focus({ preventScroll: true });
  }
  openBtn.addEventListener('click', function () { setMenu(true); });
  closeBtn.addEventListener('click', function () { setMenu(false); });
  mmLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      menu.classList.remove('open');
      document.body.classList.remove('lock');
      openBtn.setAttribute('aria-expanded', false);
      menu.setAttribute('aria-hidden', true);
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false);
  });
  window.matchMedia('(min-width: 821px)').addEventListener('change', function (m) {
    if (m.matches && menu.classList.contains('open')) setMenu(false);
  });

  /* ---------- Reveal saat scroll ---------- */
  var revealEls = $$('.reveal, .ed-section-head');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Proyek: 2 kolom -> expand full-width dengan transisi FLIP halus ---------- */
  var projs = $$('.proj');

  function setProjState(p, open) {
    var btn = $('.proj-trigger', p);
    var body = $('.proj-body', p);
    var label = $('.proj-toggle span', p);
    p.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    body.setAttribute('aria-hidden', !open);
    label.textContent = open ? 'Tutup detail' : 'Lihat detail';
  }

  projs.forEach(function (p) {
    var btn = $('.proj-trigger', p);
    btn.addEventListener('click', function () {
      var willOpen = !p.classList.contains('open');
      var visible = projs.filter(function (x) { return !x.hidden; });
      var firstRects = new Map();
      visible.forEach(function (x) { firstRects.set(x, x.getBoundingClientRect()); });

      projs.forEach(function (o) {
        if (o !== p && o.classList.contains('open')) setProjState(o, false);
      });
      setProjState(p, willOpen);

      if (!reduce) {
        visible.forEach(function (x) {
          var first = firstRects.get(x);
          var last = x.getBoundingClientRect();
          var dx = first.left - last.left;
          var dy = first.top - last.top;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            x.style.transition = 'none';
            x.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
          }
        });
        void document.body.offsetWidth;
        requestAnimationFrame(function () {
          visible.forEach(function (x) {
            if (x.style.transform) {
              x.style.transition = 'transform 0.46s cubic-bezier(0.22, 1, 0.36, 1)';
              x.style.transform = '';
            }
          });
          setTimeout(function () {
            visible.forEach(function (x) {
              x.style.transition = '';
              x.style.transform = '';
            });
          }, 480);
        });
      }

      if (willOpen) {
        setTimeout(function () {
          var rect = p.getBoundingClientRect();
          if (rect.top < 28) {
            window.scrollTo({ top: window.scrollY + rect.top - 28, behavior: reduce ? 'auto' : 'smooth' });
          }
        }, 120);
      }
    });
  });

  /* ---------- Proyek: filter kategori ---------- */
  var catBtns = $$('.cat-btn');
  catBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      catBtns.forEach(function (x) { x.classList.remove('active'); x.setAttribute('aria-pressed', false); });
      b.classList.add('active'); b.setAttribute('aria-pressed', true);
      var cat = b.getAttribute('data-cat');
      var n = 0;
      projs.forEach(function (p) {
        if (p.classList.contains('open')) setProjState(p, false);
        var show = cat === 'all' || p.getAttribute('data-cat') === cat;
        p.hidden = !show;
        if (show) {
          p.classList.remove('pop'); void p.offsetWidth;
          p.style.setProperty('--d', (n++ * 60) + 'ms');
          p.classList.add('pop');
        }
      });
    });
  });

  /* ---------- Lightbox preview gambar proyek ---------- */
  var lb = $('#img-lightbox');
  var lbImg = $('.lb-img', lb);
  var lbCap = $('.lb-caption', lb);
  var lastShotBtn = null;

  function openLightbox(btn) {
    if (!lb) return;
    var img = $('img', btn);
    var fig = btn.closest('.proj-shot');
    var cap = fig ? $('figcaption', fig) : null;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = cap ? cap.textContent : img.alt;
    lastShotBtn = btn;
    document.body.classList.add('lock', 'overlay-open');
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }
  function closeLightbox() {
    if (!lb || !lb.open) return;
    lb.close();
  }
  if (lb) {
    $$('.shot-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { openLightbox(btn); });
    });
    $('.lb-close', lb).addEventListener('click', closeLightbox);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
    lb.addEventListener('close', function () {
      document.body.classList.remove('lock', 'overlay-open');
      if (lastShotBtn) lastShotBtn.focus({ preventScroll: true });
    });
  }

  /* ---------- Sertifikasi: folder solid -> overlay blur 2 tahap ---------- */
  var certDataEl = $('#cert-data');
  var certGroups = certDataEl ? JSON.parse(certDataEl.textContent) : [];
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

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showGridStage() {
    stageDetail.hidden = true;
    stageGrid.hidden = false;
  }

  function renderGridStage(group) {
    dlgKicker.textContent = group.items.length + ' sertifikat';
    dlgTitle.textContent = group.title;
    dlgSub.textContent = group.sub;
    dlgGrid.innerHTML = '';

    group.items.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cert-thumb-card';
      btn.style.setProperty('--i', idx);

      var numStr = (idx + 1 < 10 ? '0' : '') + (idx + 1);
      var mediaHtml = item.image
        ? '<img src="' + escHtml(item.image) + '" alt="' + escHtml(item.title) + '" width="1100" height="850" loading="lazy">'
        : '<div class="cert-thumb-paper"><span>Kredensial Kursus</span><strong>' + escHtml(item.title) + '</strong><em>' + escHtml(item.issuer) + ' · ' + escHtml(item.date) + '</em></div>';
      var specBadge = item.specialization ? '<span class="cert-thumb-spec">Specialization</span>' : '';

      btn.innerHTML =
        '<div class="cert-thumb-media">' + mediaHtml + '<span class="cert-thumb-num">' + numStr + '</span>' + specBadge + '</div>' +
        '<div class="cert-thumb-body">' +
          '<div class="cert-thumb-title">' + escHtml(item.title) + '</div>' +
          '<span class="cert-thumb-hint">Ketuk untuk detail</span>' +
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

    if (item.image) {
      detailMedia.innerHTML = '<img src="' + escHtml(item.image) + '" alt="Sertifikat ' + escHtml(item.title) + '" width="1100" height="850">';
    } else {
      detailMedia.innerHTML =
        '<div class="cert-detail-paper">' +
          '<span>Arsip Kredensial</span>' +
          '<strong>' + escHtml(item.title) + '</strong>' +
          '<em>' + escHtml(item.issuer) + ' · ' + escHtml(item.date) + '</em>' +
        '</div>';
    }

    detailMeta.innerHTML =
      '<dt>Penerbit</dt><dd>' + escHtml(item.issuer) + '</dd>' +
      '<dt>Tanggal</dt><dd>' + escHtml(item.date) + '</dd>' +
      '<dt>Kode ID</dt><dd>' + escHtml(item.code || 'Belum tersedia') + '</dd>' +
      '<dt>Kategori</dt><dd>' + (item.specialization ? 'Spesialisasi' : 'Sertifikat Kursus') + '</dd>';

    var verifyHtml = item.url
      ? '<a class="verify-btn" href="' + escHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span>Verifikasi di Coursera</span>' +
          '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</a>'
      : '<div class="no-link-box">Tautan verifikasi Coursera belum tersedia untuk sertifikat ini.</div>';

    var prevDisabled = idx === 0 ? ' disabled' : '';
    var nextDisabled = idx === total - 1 ? ' disabled' : '';
    detailActions.innerHTML = verifyHtml +
      '<div class="cert-nav-row">' +
        '<button type="button" class="cert-nav-btn" data-dir="-1"' + prevDisabled + '>← Sebelumnya</button>' +
        '<button type="button" class="cert-nav-btn" data-dir="1"' + nextDisabled + '>Berikutnya →</button>' +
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
    document.body.classList.add('lock', 'overlay-open');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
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
    document.body.classList.remove('lock', 'overlay-open');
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

  /* ---------- Sertifikasi: pencarian ---------- */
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

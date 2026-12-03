/* ==========================================================================
   TMA Explainable AI Solutions — Interactive Logic & Charts
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- 0. Smooth Scroll Engine (Wheel Momentum + Eased Anchor Links) ---------- */
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let wheelCurrentY = window.scrollY || window.pageYOffset;
  let wheelTargetY = wheelCurrentY;
  let wheelRafId = null;
  let anchorRafId = null;
  let isProgrammaticScroll = false;

  function maxScrollY() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function stopWheelLoop() {
    if (wheelRafId !== null) {
      cancelAnimationFrame(wheelRafId);
      wheelRafId = null;
    }
  }

  function stopAnchorLoop() {
    if (anchorRafId !== null) {
      cancelAnimationFrame(anchorRafId);
      anchorRafId = null;
    }
    isProgrammaticScroll = false;
  }

  function smoothScrollTo(targetY, duration) {
    const clampedTarget = Math.max(0, Math.min(maxScrollY(), targetY));
    if (prefersReducedMotion) {
      window.scrollTo(0, clampedTarget);
      return;
    }

    stopWheelLoop();
    stopAnchorLoop();
    isProgrammaticScroll = true;

    const startY = window.scrollY || window.pageYOffset;
    const distance = clampedTarget - startY;
    const totalDuration = duration || Math.min(900, Math.max(480, Math.abs(distance) * 0.45));
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDuration);
      const nextY = startY + distance * easeInOutCubic(progress);

      window.scrollTo(0, nextY);
      wheelCurrentY = nextY;
      wheelTargetY = nextY;

      if (progress < 1) {
        anchorRafId = requestAnimationFrame(step);
      } else {
        anchorRafId = null;
        isProgrammaticScroll = false;
        wheelCurrentY = clampedTarget;
        wheelTargetY = clampedTarget;
      }
    }

    anchorRafId = requestAnimationFrame(step);
  }

  function getTargetScrollY(el) {
    const rectTop = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset);
    const marginTop = parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0;
    return Math.max(0, rectTop - marginTop);
  }

  if (!prefersReducedMotion) {
    document.documentElement.classList.add('js-smooth-scroll');

    window.addEventListener(
      'wheel',
      (e) => {
        if (document.body.classList.contains('modal-open')) return;
        if (e.ctrlKey || e.metaKey) return;
        const scrollable = e.target && e.target.closest('pre, .sticky-tabs, textarea, select, [data-scrollable]');
        if (scrollable && scrollable.scrollHeight > scrollable.clientHeight) return;

        e.preventDefault();
        stopAnchorLoop();

        if (wheelRafId === null) {
          wheelCurrentY = window.scrollY || window.pageYOffset;
          wheelTargetY = wheelCurrentY;
        }

        let delta = e.deltaY;
        if (e.deltaMode === 1) delta *= 36;
        else if (e.deltaMode === 2) delta *= window.innerHeight;

        wheelTargetY = Math.max(0, Math.min(maxScrollY(), wheelTargetY + delta));

        function tickWheel() {
          const diff = wheelTargetY - wheelCurrentY;
          if (Math.abs(diff) < 0.6) {
            wheelCurrentY = wheelTargetY;
            window.scrollTo(0, wheelTargetY);
            wheelRafId = null;
            return;
          }
          wheelCurrentY += diff * 0.14;
          isProgrammaticScroll = true;
          window.scrollTo(0, wheelCurrentY);
          isProgrammaticScroll = false;
          wheelRafId = requestAnimationFrame(tickWheel);
        }

        if (wheelRafId === null) {
          wheelRafId = requestAnimationFrame(tickWheel);
        }
      },
      { passive: false }
    );

    window.addEventListener(
      'scroll',
      () => {
        if (!isProgrammaticScroll && wheelRafId === null) {
          wheelCurrentY = window.scrollY || window.pageYOffset;
          wheelTargetY = wheelCurrentY;
        }
      },
      { passive: true }
    );
  }

  // Smooth scroll on all internal #anchor hyperlinks
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const targetEl = document.getElementById(href.slice(1));
      if (!targetEl) return;

      e.preventDefault();
      smoothScrollTo(getTargetScrollY(targetEl));
      if (history.pushState) {
        history.pushState(null, '', href);
      }
    });
  });

  /* ---------- 1. Header Scroll State & Back-to-Top ---------- */
  const header = document.getElementById('siteHeader');
  const backToTop = document.getElementById('backToTop');

  function handleScrollChrome() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-fixed', y > 24);
    if (backToTop) backToTop.classList.toggle('show', y > 480);
  }

  window.addEventListener('scroll', handleScrollChrome, { passive: true });
  handleScrollChrome();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      smoothScrollTo(0, 720);
    });
  }

  /* ---------- 2. Mobile Menu Drawer ---------- */
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- 3. Scroll Reveal Observer ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('revealed'));
  }

  /* ---------- 4. Right-Edge Dot Navigation & Sticky Tab Sync ---------- */
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const dotNav = document.getElementById('dotNav');
  const stickyTabs = Array.from(document.querySelectorAll('.sticky-tab'));
  const topNavLinks = Array.from(document.querySelectorAll('.main-nav .nav-link'));

  if (dotNav && sections.length) {
    sections.forEach((sec) => {
      const btn = document.createElement('button');
      btn.className = 'dot-nav-item';
      btn.setAttribute('aria-label', sec.dataset.sectionName || sec.id);
      const tip = document.createElement('span');
      tip.className = 'dot-nav-tooltip';
      tip.textContent = sec.dataset.sectionName || sec.id;
      btn.appendChild(tip);
      btn.addEventListener('click', () => {
        smoothScrollTo(getTargetScrollY(sec));
      });
      dotNav.appendChild(btn);
    });
  }

  const dotItems = dotNav ? Array.from(dotNav.querySelectorAll('.dot-nav-item')) : [];

  function syncActiveSection() {
    const scrollPos = (window.scrollY || window.pageYOffset) + 210;
    let currentIdx = 0;

    sections.forEach((sec, idx) => {
      if (sec.offsetTop <= scrollPos) {
        currentIdx = idx;
      }
    });

    const currentId = sections[currentIdx] ? sections[currentIdx].id : '';

    dotItems.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === currentIdx);
    });

    stickyTabs.forEach((tab) => {
      const target = tab.dataset.target;
      const match =
        target === currentId ||
        (target === 'xai-techniques' && currentId === 'xai-solution');
      tab.classList.toggle('active', match);
    });

    topNavLinks.forEach((link) => {
      const hrefId = (link.getAttribute('href') || '').replace('#', '');
      link.classList.toggle('active', hrefId === currentId);
    });
  }

  window.addEventListener('scroll', syncActiveSection, { passive: true });
  syncActiveSection();

  /* ---------- 5. XAI Techniques Taxonomy Selector ---------- */
  const techInfo = {
    transparent: {
      title: 'Transparent Methods (Intrinsically Interpretable)',
      desc: 'Intrinsically interpretable model families where feature weights, odds ratios, or tree splits are directly inspectable for regulated scoring and baseline governance.',
    },
    boosting: {
      title: 'Transparent • Boosting Methods',
      desc: 'Gradient boosted decision trees (e.g., LightGBM, XGBoost) structured with monotonic constraints and shallow feature interactions paired with exact TreeSHAP.',
    },
    bayesian: {
      title: 'Transparent • Bayesian Model',
      desc: 'Probabilistic graphical models quantifying explicit prior assumptions, conditional dependencies, and epistemic uncertainty intervals.',
    },
    logistic: {
      title: 'Transparent • Logistic Regression',
      desc: 'Classic linear log-odds scorecard baseline providing exact additive feature weights and regulatory audit familiarity.',
    },
    posthoc: {
      title: 'Post-hoc Methods',
      desc: 'Explainability layers applied after or alongside complex non-linear models to attribute exact marginal feature contributions per prediction.',
    },
    agnostic: {
      title: 'Post-hoc • Model Agnostic',
      desc: 'Model-independent attribution methods working across tree ensembles, neural nets, and hybrid pipelines via consistent mathematical perturbation.',
    },
    shap: {
      title: 'SHAP (SHapley Additive exPlanations)',
      desc: 'Game-theoretic feature attribution computing exact local and global +/- contributions from baseline E[f(X)] to final prediction f(x).',
    },
    lime: {
      title: 'LIME (Local Interpretable Model-agnostic Explanations)',
      desc: 'Fits fast local surrogate models around an individual decision boundary to explain specific predictions in human-readable terms.',
    },
    specific: {
      title: 'Post-hoc • Model Specific',
      desc: 'Techniques tailored to leverage internal tree paths, split gains, or architecture-specific structures for millisecond real-time inference.',
    },
    rulebased: {
      title: 'Rule-Based Learners',
      desc: 'Extracts crisp IF–THEN decision rules alongside deterministic business hard rules so compliance officers can verify policy enforcement.',
    },
    local: {
      title: 'Local Explanation',
      desc: 'Instance-level diagnostic breakdowns detailing why a specific applicant or SKU week shifted away from portfolio averages.',
    },
  };

  const taxBtns = document.querySelectorAll('[data-tech]');
  const taxTag = document.getElementById('taxDetailTag');
  const taxText = document.getElementById('taxDetailText');

  taxBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tech;
      const info = techInfo[key];
      if (!info) return;

      taxBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (taxTag) taxTag.textContent = info.title;
      if (taxText) taxText.textContent = info.desc;
    });
  });

  /* ---------- 6. Case Study 3-Card Tabs & Near-Fullscreen Modal ---------- */
  const csCards = document.querySelectorAll('.cs-card[data-cs]');
  const csPanels = document.querySelectorAll('.cs-panel');
  const csModalBackdrop = document.getElementById('csModalBackdrop');
  const csModalClose = document.getElementById('csModalClose');
  const csModalTitle = document.getElementById('csModalTitle');
  const csModalBadge = document.getElementById('csModalBadge');
  const csModalBody = document.getElementById('csModalBody');
  const modalPanes = document.querySelectorAll('.cs-modal-pane');
  const modalSwitchBtns = document.querySelectorAll('[data-modal-switch]');

  const modalMeta = {
    credit: {
      badge: 'Case Study 01 • Commercial Credit Risk Assessment',
      title: 'ANZ Non-Bank Lender — Hybrid Scorecard, SHAP & Model Risk Diagnostics',
    },
    fmcg: {
      badge: 'Case Study 02 • FMCG Demand Forecasting & S&OP',
      title: 'Vietnamese FMCG Manufacturer — 118→5 Feature Mapping & What-If Simulator',
    },
    cdp: {
      badge: 'Case Study 03 • Customer Data Platform (Asia • Since 2020)',
      title: '360° Customer Profile, Dynamic Segmentation, CLV & Churn Prediction',
    },
  };

  function selectCaseTab(key) {
    const targetId = `cs-${key}`;
    csCards.forEach((card) => {
      const active = card.dataset.cs === key;
      card.classList.toggle('active', active);
      card.setAttribute('aria-selected', String(active));
    });
    csPanels.forEach((p) => {
      p.classList.toggle('active', p.id === targetId);
    });
  }

  function setModalPane(key) {
    const meta = modalMeta[key] || modalMeta.credit;
    if (csModalBadge) csModalBadge.textContent = meta.badge;
    if (csModalTitle) csModalTitle.textContent = meta.title;
    modalPanes.forEach((pane) => {
      pane.classList.toggle('active', pane.id === `modal-pane-${key}`);
    });
    modalSwitchBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.modalSwitch === key);
    });
    if (csModalBody) csModalBody.scrollTop = 0;
  }

  function openCaseModal(key) {
    selectCaseTab(key);
    setModalPane(key);
    if (csModalBackdrop) {
      csModalBackdrop.classList.add('open');
      csModalBackdrop.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('modal-open');
  }

  function closeCaseModal() {
    if (csModalBackdrop) {
      csModalBackdrop.classList.remove('open');
      csModalBackdrop.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('modal-open');
  }

  csCards.forEach((card) => {
    card.addEventListener('click', () => {
      selectCaseTab(card.dataset.cs);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectCaseTab(card.dataset.cs);
      }
    });
  });

  document.querySelectorAll('[data-modal-open]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openCaseModal(btn.dataset.modalOpen);
    });
  });

  modalSwitchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.modalSwitch;
      selectCaseTab(key);
      setModalPane(key);
    });
  });

  if (csModalClose) csModalClose.addEventListener('click', closeCaseModal);
  if (csModalBackdrop) {
    csModalBackdrop.addEventListener('click', (e) => {
      if (e.target === csModalBackdrop) closeCaseModal();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && csModalBackdrop && csModalBackdrop.classList.contains('open')) {
      closeCaseModal();
    }
  });

  /* ---------- 7. Case Study 1: Sanitized Credit Risk SHAP Simulator (0-800) ---------- */
  const creditCases = {
    demo: {
      banner: 'Prediction updated successfully • 0 hard-rule violations (Manual Review Band).',
      isFail: false,
      result: 'PASS',
      score: 540,
      prob: 0.560,
      base: 0.500,
      conf: 72,
      bandLabel: 'Score: 540 / 800 • Manual Review Band',
      pos: ['payment_history_24m', 'collateral_coverage', 'cashflow_ratio', 'business_tenure_years'],
      neg: ['debt_to_income_ratio', 'credit_utilization_rate', 'recent_inquiries'],
      shap: [
        { name: 'Payment History (24m)', val: 0.052 },
        { name: 'Collateral Coverage', val: 0.036 },
        { name: 'Debt-to-Income Ratio', val: -0.034 },
        { name: 'Cashflow Coverage Ratio', val: 0.028 },
        { name: 'Credit Utilization Rate', val: -0.024 },
        { name: 'Business Operating Tenure', val: 0.018 },
        { name: 'Recent Credit Inquiries', val: -0.016 },
      ],
    },
    instant: {
      banner: 'Instant Fast-Track Approval • High Band (> 560 / 800) • 0 hard-rule violations.',
      isFail: false,
      result: 'PASS',
      score: 725,
      prob: 0.840,
      base: 0.500,
      conf: 91,
      bandLabel: 'Score: 725 / 800 • Instant Pass Band',
      pos: ['credit_bureau_score', 'payment_history_24m', 'collateral_coverage', 'cashflow_ratio', 'business_tenure_years'],
      neg: ['loan_to_value_ratio'],
      shap: [
        { name: 'Credit Bureau Score', val: 0.112 },
        { name: 'Payment History (24m)', val: 0.088 },
        { name: 'Collateral Coverage', val: 0.064 },
        { name: 'Cashflow Coverage Ratio', val: 0.055 },
        { name: 'Business Operating Tenure', val: 0.037 },
        { name: 'Loan-to-Value Ratio', val: -0.016 },
      ],
    },
    fail: {
      banner: 'High-Risk Declined • 1 Deterministic Hard Rule Triggered (Severe Delinquency Flag).',
      isFail: true,
      result: 'FAIL',
      score: 310,
      prob: 0.240,
      base: 0.500,
      conf: 84,
      bandLabel: 'Score: 310 / 800 • High-Risk Fail Band',
      pos: ['collateral_coverage'],
      neg: ['delinquency_history', 'debt_to_income_ratio', 'credit_utilization_rate', 'recent_inquiries'],
      shap: [
        { name: 'Delinquency History', val: -0.105 },
        { name: 'Debt-to-Income Ratio', val: -0.068 },
        { name: 'Credit Utilization Rate', val: -0.052 },
        { name: 'Recent Credit Inquiries', val: -0.036 },
        { name: 'Business Operating Tenure', val: -0.023 },
        { name: 'Collateral Coverage', val: 0.024 },
      ],
    },
  };

  const simBanner = document.getElementById('simBanner');
  const simResult = document.getElementById('simResult');
  const simScore = document.getElementById('simScore');
  const simProb = document.getElementById('simProb');
  const simConfFill = document.getElementById('simConfFill');
  const simConfVal = document.getElementById('simConfVal');
  const simPosPills = document.getElementById('simPosPills');
  const simNegPills = document.getElementById('simNegPills');
  const modalSwBaseline = document.getElementById('modalSwBaseline');
  const modalShapRows = document.getElementById('modalShapRows');
  const sgMarker = document.getElementById('sgMarker');
  const sgMarkerVal = document.getElementById('sgMarkerVal');
  const wfGaugeLabel = document.getElementById('wfGaugeLabel');
  const waterfallSvg = document.getElementById('waterfallSvg');

  function renderWaterfallSvg(c) {
    if (!waterfallSvg) return;
    const items = c.shap;
    const startX = 162;
    const chartW = 248;
    const minP = 0.15;
    const maxP = 0.90;
    const toX = (p) => startX + ((Math.max(minP, Math.min(maxP, p)) - minP) / (maxP - minP)) * chartW;

    let running = c.base;
    const rowH = 30;
    const topPad = 30;
    let svgContent = '';

    // Grid lines
    const axisY = topPad + items.length * rowH + 6;
    [0.2, 0.4, 0.5, 0.6, 0.8].forEach((tick) => {
      const tx = toX(tick);
      svgContent += `<line x1="${tx}" y1="22" x2="${tx}" y2="${axisY}" stroke="${tick === 0.5 ? '#94a3b8' : '#e6eef8'}" stroke-dasharray="${tick === 0.5 ? '3 3' : '2 3'}" stroke-width="1"/>`;
      svgContent += `<text x="${tx}" y="${axisY + 15}" text-anchor="middle" font-size="10" fill="#64748b" font-family="JetBrains Mono, monospace">${tick.toFixed(1)}</text>`;
    });

    // Base label placed cleanly at bottom-right of baseline so it never collides with top f(x) pill
    const baseX = toX(c.base);
    svgContent += `<rect x="${baseX - 34}" y="${axisY + 21}" width="68" height="15" rx="4" fill="#eef4fb" stroke="#cbd5e1" stroke-width="0.8"/>`;
    svgContent += `<text x="${baseX}" y="${axisY + 32}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0d1c53" font-family="JetBrains Mono, monospace">Base ${c.base.toFixed(2)}</text>`;

    items.forEach((item, idx) => {
      const y = topPad + idx * rowH;
      const next = running + item.val;
      const x1 = toX(running);
      const x2 = toX(next);
      const barX = Math.min(x1, x2);
      const barW = Math.max(4, Math.abs(x2 - x1));
      const isPos = item.val >= 0;
      const color = isPos ? '#19a964' : '#e53955';
      const labelSign = isPos ? '+' : '';

      svgContent += `<text x="154" y="${y + 15}" text-anchor="end" font-size="10.5" font-weight="600" fill="#0d1c53" font-family="Inter, sans-serif">${item.name}</text>`;
      svgContent += `<rect x="${barX}" y="${y + 4}" width="${barW}" height="16" rx="3" fill="${color}"/>`;
      svgContent += `<text x="${Math.max(x1, x2) + 6}" y="${y + 15}" font-size="10.5" font-weight="700" fill="${color}" font-family="JetBrains Mono, monospace">${labelSign}${item.val.toFixed(3)}</text>`;

      if (idx < items.length - 1) {
        svgContent += `<line x1="${x2}" y1="${y + 20}" x2="${x2}" y2="${y + rowH + 4}" stroke="#cbd5e1" stroke-dasharray="2 2" stroke-width="1"/>`;
      }
      running = next;
    });

    // Final prediction marker
    const finalX = toX(c.prob);
    const finalColor = c.isFail ? '#e53955' : '#0094ff';
    svgContent += `<line x1="${finalX}" y1="22" x2="${finalX}" y2="${axisY}" stroke="${finalColor}" stroke-width="2" stroke-dasharray="4 3"/>`;
    svgContent += `<rect x="${finalX - 36}" y="2" width="72" height="16" rx="4" fill="${finalColor}"/>`;
    svgContent += `<text x="${finalX}" y="13" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff" font-family="JetBrains Mono, monospace">f(x)=${c.prob.toFixed(3)}</text>`;

    waterfallSvg.innerHTML = svgContent;
  }

  function renderCreditSim(key) {
    const c = creditCases[key];
    if (!c) return;
    if (simBanner) {
      simBanner.textContent = c.banner;
      simBanner.classList.toggle('fail', c.isFail);
    }
    if (simResult) {
      simResult.textContent = c.result;
      simResult.className = `sm-res ${c.isFail ? 'fail' : 'pass'}`;
    }
    if (simScore) simScore.textContent = `${c.score} / 800`;
    if (simProb) simProb.textContent = c.prob.toFixed(3);
    if (simConfFill) simConfFill.style.width = `${c.conf}%`;
    if (simConfVal) simConfVal.textContent = `${c.conf}%`;
    if (modalSwBaseline) modalSwBaseline.textContent = `Base E[f(X)] = ${c.base.toFixed(3)} → f(x) = ${c.prob.toFixed(3)}`;
    if (sgMarker) sgMarker.style.left = `${(c.score / 800) * 100}%`;
    if (sgMarkerVal) sgMarkerVal.textContent = String(c.score);
    if (wfGaugeLabel) wfGaugeLabel.textContent = c.bandLabel;

    if (simPosPills) {
      simPosPills.innerHTML = c.pos.map((p) => `<span class="drv-pill pos">${p}</span>`).join('');
    }
    if (simNegPills) {
      simNegPills.innerHTML = c.neg.map((n) => `<span class="drv-pill neg">${n}</span>`).join('');
    }

    const maxAbs = Math.max(...c.shap.map((s) => Math.abs(s.val)), 0.05);
    const shapMarkup = c.shap
      .map((item) => {
        const isPos = item.val >= 0;
        const pct = Math.min(48, Math.round((Math.abs(item.val) / maxAbs) * 46));
        const sign = isPos ? '+' : '';
        return `
          <div class="sw-row">
            <span class="sw-feat" title="${item.name}">${item.name}</span>
            <div class="sw-bar-area">
              <span class="sw-zero-line"></span>
              <div class="sw-bar ${isPos ? 'pos' : 'neg'}" style="width:${pct}%"></div>
            </div>
            <span class="sw-val ${isPos ? 'pos' : 'neg'}">${sign}${item.val.toFixed(3)}</span>
          </div>
        `;
      })
      .join('');

    if (modalShapRows) modalShapRows.innerHTML = shapMarkup;

    renderWaterfallSvg(c);
  }

  document.querySelectorAll('.case-sim-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.case-sim-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderCreditSim(btn.dataset.sim);
    });
  });

  renderCreditSim('demo');

  /* Render Sanitized Global Feature Importance Bars (Common Credit Factors) */
  const globalShapBars = document.getElementById('globalShapBars');
  if (globalShapBars) {
    const globalDrivers = [
      { label: 'Credit Bureau Score', val: 0.095, pct: 95 },
      { label: 'Debt-to-Income Ratio', val: 0.072, pct: 72 },
      { label: 'Payment History (24m)', val: 0.058, pct: 58 },
      { label: 'Collateral Coverage', val: 0.044, pct: 44 },
      { label: 'Credit Utilization Rate', val: 0.036, pct: 36 },
      { label: 'Cashflow Coverage Ratio', val: 0.029, pct: 29 },
      { label: 'Business Operating Tenure', val: 0.021, pct: 21 },
      { label: 'Recent Credit Inquiries', val: 0.015, pct: 15 },
    ];
    globalShapBars.innerHTML = globalDrivers
      .map(
        (d) => `
      <div class="gs-row">
        <span>${d.label}</span>
        <div class="gs-track"><div class="gs-fill" style="width:${d.pct}%"></div></div>
        <em class="gs-val">+${d.val.toFixed(3)}</em>
      </div>`
      )
      .join('');
  }

  /* Render FMCG Basic Preview Bars & Placeholder Sample Bars */
  const fmcgBasicDrivers = document.getElementById('fmcgBasicDrivers');
  if (fmcgBasicDrivers) {
    const baseFmcg = [
      { name: 'Baseline Demand & Trend', vars: '68 vars (lags, rolling, lifecycle)', pct: 77 },
      { name: 'Seasonality & Lunar Calendar', vars: '27 vars (Tet, Mid-Autumn, YoY)', pct: 18 },
      { name: 'Distribution & Coverage', vars: '7 vars (active outlets, orders)', pct: 3 },
      { name: 'Price & Promotions', vars: '6 vars (discount depth, price)', pct: -2 },
    ];
    fmcgBasicDrivers.innerHTML = baseFmcg
      .map((d) => {
        const isNeg = d.pct < 0;
        const sign = d.pct > 0 ? '+' : '';
        return `
          <div class="fmcg-drv-row">
            <div class="fdr-name"><strong>${d.name}</strong><span>${d.vars}</span></div>
            <div class="fdr-track"><div class="fdr-fill ${isNeg ? 'neg' : ''}" style="width:${Math.abs(d.pct)}%"></div></div>
            <span class="fdr-val">${sign}${d.pct}%</span>
          </div>`;
      })
      .join('');
  }

  /* Credit Diagnostics Sub-Tabs (A2 Sensitivity & A3 Threshold Routing inside CS1) */
  const diagTabs = document.querySelectorAll('.diag-tab');
  const diagPanels = document.querySelectorAll('.diag-panel');

  diagTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetId = `diag-${tab.dataset.diag}`;
      diagTabs.forEach((t) => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
      });
      diagPanels.forEach((p) => {
        p.classList.toggle('active', p.id === targetId);
      });
    });
  });

  /* ---------- 8. Case Study 2: Interactive FMCG Week 35 What-If Simulator ---------- */
  const sliderPromo = document.getElementById('sliderPromo');
  const sliderSeason = document.getElementById('sliderSeason');
  const sliderWeather = document.getElementById('sliderWeather');
  const valPromo = document.getElementById('valPromo');
  const valSeason = document.getElementById('valSeason');
  const valWeather = document.getElementById('valWeather');
  const fmcgForecastVal = document.getElementById('fmcgForecastVal');
  const fmcgNarrative = document.getElementById('fmcgNarrative');
  const fmcgDriversList = document.getElementById('fmcgDriversList');
  const resetFmcgBtn = document.getElementById('resetFmcgBtn');

  function updateFmcgSim() {
    if (!sliderPromo || !sliderSeason || !sliderWeather) return;
    const promoDiscount = Number(sliderPromo.value);
    const seasonSurge = Number(sliderSeason.value);
    const weatherImpact = Number(sliderWeather.value);

    if (valPromo) valPromo.textContent = String(promoDiscount);
    if (valSeason) valSeason.textContent = String(seasonSurge);
    if (valWeather) valWeather.textContent = (weatherImpact > 0 ? '+' : '') + weatherImpact;

    const promoEffect = Math.round((promoDiscount - 10) * 0.4 - 2);
    const baseTrend = Math.max(40, 77 - Math.round((seasonSurge - 18) * 0.5));
    const outletCov = 3;

    const deltaFactor = 1 + (seasonSurge - 18) * 0.012 + (promoDiscount - 10) * 0.006 + weatherImpact * 0.01;
    const forecastCases = Math.max(1200, Math.round(5416 * deltaFactor));

    if (fmcgForecastVal) fmcgForecastVal.textContent = forecastCases.toLocaleString('en-US');

    const drivers = [
      { name: 'Baseline Demand & Trend', vars: '68 vars (lags, rolling, lifecycle)', pct: baseTrend },
      { name: 'Seasonality & Lunar Calendar', vars: '27 vars (Tet, Mid-Autumn, YoY)', pct: seasonSurge },
      { name: 'Distribution & Coverage', vars: '7 vars (active outlets, orders)', pct: outletCov },
      { name: 'Price & Promotions', vars: '6 vars (discount depth, price)', pct: promoEffect },
      { name: 'External & Weather Trends', vars: '10 vars (Rainfall, Storm, CPI)', pct: weatherImpact },
    ];

    if (fmcgDriversList) {
      fmcgDriversList.innerHTML = drivers
        .map((d) => {
          const isNeg = d.pct < 0;
          const width = Math.min(100, Math.abs(d.pct));
          const sign = d.pct > 0 ? '+' : '';
          return `
            <div class="fmcg-drv-row">
              <div class="fdr-name">
                <strong>${d.name}</strong>
                <span>${d.vars}</span>
              </div>
              <div class="fdr-track">
                <div class="fdr-fill ${isNeg ? 'neg' : ''}" style="width:${width}%"></div>
              </div>
              <span class="fdr-val">${sign}${d.pct}%</span>
            </div>
          `;
        })
        .join('');
    }

    if (fmcgNarrative) {
      const pText = promoEffect >= 0 ? `+ ${promoEffect}% promo lift` : `- ${Math.abs(promoEffect)}% price effect`;
      const wText = weatherImpact !== 0 ? ` ${weatherImpact > 0 ? '+' : '-'} ${Math.abs(weatherImpact)}% weather/market shift` : '';
      fmcgNarrative.textContent = `"${baseTrend}% base trend + ${seasonSurge}% Mid-Autumn surge + ${outletCov}% outlet coverage ${pText}${wText}."`;
    }
  }

  [sliderPromo, sliderSeason, sliderWeather].forEach((sl) => {
    if (sl) sl.addEventListener('input', updateFmcgSim);
  });

  if (resetFmcgBtn) {
    resetFmcgBtn.addEventListener('click', () => {
      if (sliderPromo) sliderPromo.value = '10';
      if (sliderSeason) sliderSeason.value = '18';
      if (sliderWeather) sliderWeather.value = '0';
      updateFmcgSim();
    });
  }

  updateFmcgSim();
})();

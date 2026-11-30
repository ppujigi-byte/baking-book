(function () {
  const state = {
    recipes: Array.isArray(window.RECIPES_DATA) ? window.RECIPES_DATA : [],
    selectedCategory: '전체',
    searchQuery: '',
    activeRecipeId: null,
    scaleFactor: 1,
    showStepVisuals: true,
    wakeLockSentinel: null,
    wakeLockWanted: false
  };

  const LEGACY_SPEC_LABELS = [
    { key: 'doughTemp', label: '반죽 완성 온도', highlight: false },
    { key: 'firstFerment', label: '1차 발효', highlight: false },
    { key: 'benchTime', label: '벤치타임', highlight: false },
    { key: 'secondFerment', label: '2차 발효', highlight: false },
    { key: 'preheatOven', label: '오븐 예열', highlight: true },
    { key: 'bakeOven', label: '굽기 온도 · 시간', highlight: true }
  ];

  const els = {
    appMain: document.getElementById('appMain'),
    recipeCountBadge: document.getElementById('recipeCountBadge'),
    homeBrandBtn: document.getElementById('homeBrandBtn'),
    wakeLockBtn: document.getElementById('wakeLockBtn'),
    wakeLockText: document.getElementById('wakeLockText'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    photoLightbox: document.getElementById('photoLightbox'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2400);
  }

  function openLightbox(src, altText) {
    if (!els.photoLightbox || !els.lightboxImg) return;
    els.lightboxImg.src = src;
    els.lightboxImg.alt = altText || '실습 사진 확대';
    els.photoLightbox.style.display = 'flex';
  }

  function closeLightbox() {
    if (!els.photoLightbox || !els.lightboxImg) return;
    els.photoLightbox.style.display = 'none';
    els.lightboxImg.src = '';
  }

  if (els.photoLightbox) {
    els.photoLightbox.addEventListener('click', (e) => {
      if (e.target === els.photoLightbox) closeLightbox();
    });
  }
  if (els.lightboxCloseBtn) {
    els.lightboxCloseBtn.addEventListener('click', closeLightbox);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  function initTheme() {
    const saved = localStorage.getItem('baking_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);

    els.themeToggleBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem('baking_theme', next);
      applyTheme(next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    els.themeToggleBtn.textContent = theme === 'dark' ? '라이트' : '다크';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#151413' : '#FAF7F2');
    }
  }

  async function requestWakeLock(silent) {
    if (!('wakeLock' in navigator)) {
      if (!silent) showToast('현재 브라우저 환경에서는 화면 켜짐 유지를 지원하지 않습니다.');
      return;
    }
    try {
      state.wakeLockSentinel = await navigator.wakeLock.request('screen');
      state.wakeLockWanted = true;
      updateWakeLockUI(true);
      if (!silent) showToast('조리 중 화면이 꺼지지 않도록 유지합니다.');

      state.wakeLockSentinel.addEventListener('release', () => {
        if (!state.wakeLockWanted) {
          updateWakeLockUI(false);
        }
      });
    } catch (_) {
      state.wakeLockWanted = false;
      updateWakeLockUI(false);
      if (!silent) showToast('화면 켜짐 유지를 활성화할 수 없습니다 (HTTPS 접속 필요).');
    }
  }

  async function releaseWakeLock() {
    state.wakeLockWanted = false;
    if (state.wakeLockSentinel) {
      try {
        await state.wakeLockSentinel.release();
      } catch (_) {}
      state.wakeLockSentinel = null;
    }
    updateWakeLockUI(false);
    showToast('화면 켜짐 유지를 해제했습니다.');
  }

  function updateWakeLockUI(isActive) {
    els.wakeLockBtn.classList.toggle('active', isActive);
    els.wakeLockText.textContent = isActive ? '화면 유지 중' : '화면 켜짐 유지';
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.wakeLockWanted) {
      requestWakeLock(true);
    }
  });

  els.wakeLockBtn.addEventListener('click', () => {
    if (state.wakeLockWanted) {
      releaseWakeLock();
    } else {
      requestWakeLock(false);
    }
  });

  function formatAmount(val) {
    const scaled = Number(val);
    if (!Number.isFinite(scaled)) return '';
    if (scaled > 0 && scaled < 1) {
      return String(Number(scaled.toFixed(2)));
    }
    if (Math.abs(scaled - Math.round(scaled)) < 0.05) {
      return String(Math.round(scaled));
    }
    return scaled.toFixed(1).replace(/\.0$/, '');
  }

  function getBaseFlourWeight(recipe) {
    let sum = 0;
    (recipe.ingredientGroups || []).forEach((group) => {
      (group.items || []).forEach((item) => {
        if (item.isFlour && typeof item.amount === 'number') {
          sum += item.amount;
        }
      });
    });
    return sum;
  }

  function getTotalWeight(recipe, factor) {
    let sum = 0;
    (recipe.ingredientGroups || []).forEach((group) => {
      (group.items || []).forEach((item) => {
        if (!item.excludeFromTotal && item.unit === 'g' && typeof item.amount === 'number') {
          sum += item.amount * factor;
        }
      });
    });
    return Math.round(sum);
  }

  function getRecipeCover(recipe) {
    if (recipe.coverImage) return recipe.coverImage;
    if (recipe.youtubeId) return `https://i.ytimg.com/vi/${encodeURIComponent(recipe.youtubeId)}/maxresdefault.jpg`;
    return '';
  }

  function getRecipeSourceUrl(recipe) {
    if (recipe.source && recipe.source.url) return recipe.source.url;
    if (recipe.youtubeId) return `https://youtu.be/${encodeURIComponent(recipe.youtubeId)}`;
    return '';
  }

  function getRecipeSpecs(recipe) {
    if (Array.isArray(recipe.specItems) && recipe.specItems.length > 0) {
      return recipe.specItems;
    }
    if (recipe.specs) {
      return LEGACY_SPEC_LABELS
        .filter((s) => recipe.specs[s.key])
        .map((s) => ({ label: s.label, value: recipe.specs[s.key], highlight: s.highlight }));
    }
    return [];
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTipHtml(tipStr) {
    return escapeHtml(tipStr).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function formatStepDetail(rawText, factor, isScaled) {
    const safe = escapeHtml(rawText);
    return safe.replace(/\{\{([^|}]*)\|([0-9.]+)\|([^}]*)\}\}/g, (_, rawName, rawNum, rawUnit) => {
      const base = parseFloat(rawNum);
      if (!Number.isFinite(base)) return _;
      const formattedVal = `${formatAmount(base * factor)}${rawUnit}`;
      const cls = isScaled ? 'step-ing scaled' : 'step-ing';
      if (rawName && rawName.trim().length > 0) {
        return `<strong class="${cls}">${rawName.trim()}(${formattedVal})</strong>`;
      }
      return `<strong class="${cls}">${formattedVal}</strong>`;
    });
  }

  function bindCoverFallbacks(rootEl) {
    rootEl.querySelectorAll('img[data-yt-fallback]').forEach((img) => {
      img.addEventListener('error', function onErr() {
        img.removeEventListener('error', onErr);
        if (img.src.includes('maxresdefault.jpg')) {
          img.src = img.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
        }
      });
    });
  }

  function renderBakingLogsHtml(recipe) {
    const logs = Array.isArray(recipe.bakingLogs) ? recipe.bakingLogs : [];
    const totalCount = logs.length;
    const logsHeading = recipe.logsTitle || '베이킹 실습 노트';

    if (totalCount === 0) {
      return `
        <section class="panel-card logs-section">
          <div class="panel-title-row">
            <h2 class="panel-title">${escapeHtml(logsHeading)}</h2>
            <span class="total-weight-badge">아직 기록 없음</span>
          </div>
          <div class="log-empty-box">
            <p>직접 만든 뒤 구글 드라이브 <strong>제빵사진</strong> 폴더에 사진을 올리고 제미나이에게 후기를 남기면 회차별 사진과 개선 노트가 이곳에 쌓입니다.</p>
          </div>
        </section>
      `;
    }

    return `
      <section class="panel-card logs-section">
        <div class="panel-title-row">
          <h2 class="panel-title">${escapeHtml(logsHeading)}</h2>
          <span class="total-weight-badge">총 ${totalCount}회 기록</span>
        </div>

        <div class="logs-timeline">
          ${logs.map((log, idx) => {
            const roundLabel = log.round || `${totalCount - idx}회차`;
            const photos = Array.isArray(log.photos) ? log.photos.filter(Boolean) : [];
            const hasBothPoints = Boolean(log.goodPoints && log.improvements);
            return `
              <article class="log-card">
                <div class="log-meta-row">
                  <div class="log-meta-left">
                    <span class="log-round-badge">${escapeHtml(roundLabel)}</span>
                    ${log.date ? `<span class="log-date">${escapeHtml(log.date)}</span>` : ''}
                  </div>
                  ${log.rating ? `<span class="log-status-badge">${escapeHtml(log.rating)}</span>` : ''}
                </div>

                ${photos.length > 0 ? `
                  <div class="log-photos-grid ${photos.length === 1 ? 'single-photo' : ''}">
                    ${photos.map((photoSrc, pIdx) => `
                      <button
                        type="button"
                        class="log-photo-btn"
                        data-zoom-src="${escapeHtml(photoSrc)}"
                        data-zoom-alt="${escapeHtml(recipe.title)} ${escapeHtml(roundLabel)} 사진 ${pIdx + 1}"
                      >
                        <img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(recipe.title)} ${escapeHtml(roundLabel)} 사진 ${pIdx + 1}" class="log-photo-img" loading="lazy" />
                      </button>
                    `).join('')}
                  </div>
                ` : ''}

                ${(log.goodPoints || log.improvements) ? `
                  <div class="log-points-grid ${hasBothPoints ? 'two-cols' : ''}">
                    ${log.goodPoints ? `
                      <div class="log-point-box good">
                        <div class="log-point-label">잘된 점</div>
                        <p class="log-point-text">${formatTipHtml(log.goodPoints)}</p>
                      </div>
                    ` : ''}
                    ${log.improvements ? `
                      <div class="log-point-box improve">
                        <div class="log-point-label">다음번 개선할 점</div>
                        <p class="log-point-text">${formatTipHtml(log.improvements)}</p>
                      </div>
                    ` : ''}
                  </div>
                ` : ''}

                ${log.note ? `<p class="log-note-text">${formatTipHtml(log.note)}</p>` : ''}
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function syncRouteFromHash() {
    closeLightbox();
    const hash = window.location.hash || '';
    const match = hash.match(/^#recipe=([^&]+)/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      const found = state.recipes.find((r) => r.id === id);
      if (found) {
        if (state.activeRecipeId !== id) {
          state.activeRecipeId = id;
          state.scaleFactor = 1;
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
        renderDetail(found);
        return;
      }
    }
    state.activeRecipeId = null;
    renderList();
  }

  els.homeBrandBtn.addEventListener('click', () => {
    if (window.location.hash) {
      window.location.hash = '';
    } else {
      renderList();
    }
  });

  window.addEventListener('hashchange', syncRouteFromHash);

  function renderList() {
    els.recipeCountBadge.textContent = `${state.recipes.length}개`;

    const categories = ['전체'];
    state.recipes.forEach((r) => {
      if (r.category && !categories.includes(r.category)) {
        categories.push(r.category);
      }
    });

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.recipes.filter((r) => {
      const matchCat = state.selectedCategory === '전체' || r.category === state.selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      const ingNames = (r.ingredientGroups || [])
        .flatMap((g) => (g.items || []).map((i) => i.name))
        .join(' ');
      const target = `${r.title} ${r.subtitle || ''} ${r.category || ''} ${ingNames}`.toLowerCase();
      return target.includes(q);
    });

    els.appMain.innerHTML = `
      <section class="filter-bar">
        <div class="search-wrap">
          <input
            type="search"
            id="searchInput"
            class="search-input"
            placeholder="레시피 이름이나 재료(예: 풀드치킨, 깜빠뉴, 버터바, 오트밀)로 검색..."
            value="${escapeHtml(state.searchQuery)}"
          />
          ${state.searchQuery ? '<button type="button" id="clearSearchBtn" class="search-clear" aria-label="검색어 지우기">×</button>' : ''}
        </div>
        ${categories.length > 2 ? `
          <div class="category-chips">
            ${categories.map((cat) => `
              <button
                type="button"
                class="cat-chip ${state.selectedCategory === cat ? 'active' : ''}"
                data-cat="${escapeHtml(cat)}"
              >${escapeHtml(cat)}</button>
            `).join('')}
          </div>
        ` : ''}
      </section>

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <p>등록된 레시피가 없거나 검색 조건에 맞는 항목이 없습니다.</p>
        </div>
      ` : `
        <section class="recipe-grid">
          ${filtered.map((r) => {
            const baseFlour = getBaseFlourWeight(r);
            const baseLabel = r.baseBadgeLabel || '기준';
            const specs = getRecipeSpecs(r);
            const bakeSpec = specs.find((s) => s.highlight) || specs[specs.length - 1];
            const cover = getRecipeCover(r);
            const logCount = Array.isArray(r.bakingLogs) ? r.bakingLogs.length : 0;
            return `
              <article class="recipe-card" data-recipe-id="${escapeHtml(r.id)}">
                ${cover ? `
                  <div class="card-cover-wrap">
                    <img src="${escapeHtml(cover)}" data-yt-fallback="1" alt="${escapeHtml(r.title)}" class="card-cover-img" loading="lazy" />
                  </div>
                ` : ''}
                <div class="card-body">
                  <div>
                    <div class="card-top-meta">
                      <span class="badge-cat">${escapeHtml(r.category || '레시피')}</span>
                      ${r.addedAt ? `<span class="detail-yield">${escapeHtml(r.addedAt)}</span>` : ''}
                    </div>
                    <h2 class="card-title">${escapeHtml(r.title)}</h2>
                    <p class="card-subtitle">${escapeHtml(r.subtitle || '')}</p>
                  </div>
                  <div class="card-spec-strip">
                    ${baseFlour > 0 ? `<span class="spec-pill">${escapeHtml(baseLabel)} ${baseFlour}g</span>` : ''}
                    ${bakeSpec ? `<span class="spec-pill">${escapeHtml(bakeSpec.value)}</span>` : ''}
                    ${logCount > 0 ? `<span class="spec-pill log-pill">실습 ${logCount}회</span>` : ''}
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </section>
      `}
    `;

    bindCoverFallbacks(els.appMain);

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderList();
        const nextInput = document.getElementById('searchInput');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    const clearBtn = document.getElementById('clearSearchBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.searchQuery = '';
        renderList();
      });
    }

    els.appMain.querySelectorAll('.cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.getAttribute('data-cat');
        renderList();
      });
    });

    els.appMain.querySelectorAll('.recipe-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-recipe-id');
        window.location.hash = `recipe=${encodeURIComponent(id)}`;
      });
    });
  }

  function renderDetail(recipe) {
    els.recipeCountBadge.textContent = `${state.recipes.length}개`;
    const baseFlour = getBaseFlourWeight(recipe);
    const presets = [0.5, 1, 1.5, 2, 3];
    const specItems = getRecipeSpecs(recipe);
    const hasAnyStepImage = (recipe.steps || []).some((s) => Boolean(s.image));
    const flourLabel = recipe.flourInputLabel || '총 가루량 기준 환산';
    const processHeading = recipe.processTitle || '단계별 제조 공정';
    const cover = getRecipeCover(recipe);
    const sourceUrl = getRecipeSourceUrl(recipe);

    els.appMain.innerHTML = `
      <div class="detail-back-row">
        <button type="button" id="backToListBtn" class="back-btn">← 전체 레시피 목록</button>
        ${sourceUrl ? `
          <a class="source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml((recipe.source && recipe.source.label) || '원본 출처 열기')} ↗
          </a>
        ` : ''}
      </div>

      <header class="detail-header">
        <div class="detail-hero-grid ${cover ? 'has-cover' : ''}">
          <div>
            <div class="card-top-meta">
              <span class="badge-cat">${escapeHtml(recipe.category || '레시피')}</span>
              ${recipe.addedAt ? `<span class="detail-yield">등록일 ${escapeHtml(recipe.addedAt)}</span>` : ''}
            </div>
            <h1 class="detail-title">${escapeHtml(recipe.title)}</h1>
            ${recipe.subtitle ? `<p class="detail-subtitle">${escapeHtml(recipe.subtitle)}</p>` : ''}
            ${recipe.yieldText ? `<div class="detail-yield">기준 분량: ${escapeHtml(recipe.yieldText)}</div>` : ''}
          </div>
          ${cover ? `
            <div class="detail-cover-wrap">
              <img src="${escapeHtml(cover)}" data-yt-fallback="1" alt="${escapeHtml(recipe.title)}" class="detail-cover-img" />
            </div>
          ` : ''}
        </div>

        ${specItems.length > 0 ? `
          <div class="specs-grid">
            ${specItems.map((s) => `
              <div class="spec-card ${s.highlight ? 'oven-highlight' : ''}">
                <div class="spec-label">${escapeHtml(s.label)}</div>
                <div class="spec-value">${escapeHtml(s.value)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </header>

      <div class="workbench-layout">
        <aside class="panel-card ingredients-panel">
          <div class="panel-title-row">
            <h2 class="panel-title">재료 배합표</h2>
            <span id="totalWeightBadge" class="total-weight-badge"></span>
          </div>

          <div class="scaler-box">
            <div class="scaler-label-row">
              <span id="scaleStatusLabel">배합량 자동 환산 (기본 1배)</span>
              <button type="button" id="resetScaleBtn" class="reset-scale-btn" style="display: none;">1배 초기화</button>
            </div>

            <div class="multiplier-row">
              ${presets.map((p) => `
                <button type="button" class="mult-btn" data-mult="${p}">${p}배</button>
              `).join('')}
            </div>

            <div class="custom-inputs-row">
              ${baseFlour > 0 ? `
                <div class="input-group">
                  <label for="flourGramInput">${escapeHtml(flourLabel)}</label>
                  <div class="input-with-unit">
                    <input type="number" id="flourGramInput" min="10" step="10" inputmode="decimal" />
                    <span class="unit-tag">g</span>
                  </div>
                </div>
              ` : ''}
              <div class="input-group">
                <label for="customMultInput">직접 배수 입력</label>
                <div class="input-with-unit">
                  <input type="number" id="customMultInput" min="0.1" step="0.1" inputmode="decimal" />
                  <span class="unit-tag">배</span>
                </div>
              </div>
            </div>
          </div>

          <div id="ingredientsContainer"></div>
        </aside>

        <div class="process-column">
          <section id="processSection" class="panel-card ${state.showStepVisuals ? '' : 'hide-step-visuals'}">
            <div class="panel-title-row">
              <div>
                <h2 class="panel-title">${escapeHtml(processHeading)}</h2>
                <span class="total-weight-badge">본문 괄호 안 수치도 배합 환산에 맞춰 자동 변경됩니다</span>
              </div>
              ${hasAnyStepImage ? `
                <button type="button" id="toggleVisualsBtn" class="visual-toggle-btn">
                  ${state.showStepVisuals ? '단계별 그림 접기' : '단계별 그림 펼치기'}
                </button>
              ` : ''}
            </div>

            <ol class="steps-list">
              ${(recipe.steps || []).map((step, idx) => `
                <li class="step-card">
                  <div class="step-head">
                    <div class="step-num">${idx + 1}</div>
                    <h3 class="step-stage">${escapeHtml(step.stage)}</h3>
                  </div>

                  <p class="step-detail" data-step-index="${idx}"></p>

                  ${step.image ? `
                    <div class="step-visual-box">
                      <img src="${escapeHtml(step.image)}" alt="${escapeHtml(step.stage)} 안내 그림" class="step-visual-img" loading="lazy" />
                      ${step.imageCaption ? `<div class="step-visual-caption" data-base-caption="${escapeHtml(step.imageCaption)}">${escapeHtml(step.imageCaption)}</div>` : ''}
                    </div>
                  ` : ''}

                  ${step.videoClip && step.videoClip.videoId ? `
                    <div class="step-video-bar">
                      <button
                        type="button"
                        class="video-clip-btn"
                        data-vid="${escapeHtml(step.videoClip.videoId)}"
                        data-start="${Number(step.videoClip.startSec || 0)}"
                        data-target-box="vidBox_${idx}"
                      >▶ ${escapeHtml(step.videoClip.label || '이 단계 영상 보기')}</button>
                      <a
                        class="video-ext-link"
                        href="https://youtu.be/${escapeHtml(step.videoClip.videoId)}?t=${Number(step.videoClip.startSec || 0)}"
                        target="_blank"
                        rel="noopener noreferrer"
                      >유튜브 앱으로 열기 ↗</a>
                    </div>
                    <div id="vidBox_${idx}" class="step-iframe-wrap" style="display: none;"></div>
                  ` : ''}
                </li>
              `).join('')}
            </ol>
          </section>

          ${recipe.tips && recipe.tips.length > 0 ? `
            <section class="tips-card">
              <h2 class="tips-title">${escapeHtml(recipe.tipsTitle || '핵심 팁 & 메모')}</h2>
              <ul class="tips-list">
                ${recipe.tips.map((tip) => `<li>${formatTipHtml(tip)}</li>`).join('')}
              </ul>
            </section>
          ` : ''}
        </div>
      </div>

      ${renderBakingLogsHtml(recipe)}
    `;

    bindCoverFallbacks(els.appMain);

    document.getElementById('backToListBtn').addEventListener('click', () => {
      window.location.hash = '';
    });

    const toggleVisualsBtn = document.getElementById('toggleVisualsBtn');
    if (toggleVisualsBtn) {
      toggleVisualsBtn.addEventListener('click', () => {
        state.showStepVisuals = !state.showStepVisuals;
        const sec = document.getElementById('processSection');
        if (sec) sec.classList.toggle('hide-step-visuals', !state.showStepVisuals);
        toggleVisualsBtn.textContent = state.showStepVisuals ? '단계별 그림 접기' : '단계별 그림 펼치기';
      });
    }

    els.appMain.querySelectorAll('.log-photo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLightbox(btn.getAttribute('data-zoom-src'), btn.getAttribute('data-zoom-alt'));
      });
    });

    els.appMain.querySelectorAll('.video-clip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const boxId = btn.getAttribute('data-target-box');
        const vid = btn.getAttribute('data-vid');
        const start = Number(btn.getAttribute('data-start') || 0);
        const box = document.getElementById(boxId);
        if (!box) return;

        const isOpen = box.style.display !== 'none';
        if (isOpen) {
          box.style.display = 'none';
          box.innerHTML = '';
          btn.classList.remove('open');
        } else {
          box.style.display = 'block';
          box.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(vid)}?start=${start}&rel=0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="단계별 참고 영상"></iframe>`;
          btn.classList.add('open');
        }
      });
    });

    const flourInput = document.getElementById('flourGramInput');
    const multInput = document.getElementById('customMultInput');
    const resetBtn = document.getElementById('resetScaleBtn');

    els.appMain.querySelectorAll('.mult-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = parseFloat(btn.getAttribute('data-mult'));
        if (m > 0) {
          state.scaleFactor = m;
          updateScaledIngredients(recipe, baseFlour, 'preset');
        }
      });
    });

    if (flourInput) {
      flourInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (val > 0 && baseFlour > 0) {
          state.scaleFactor = val / baseFlour;
          updateScaledIngredients(recipe, baseFlour, 'flour');
        }
      });
    }

    if (multInput) {
      multInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (val > 0) {
          state.scaleFactor = val;
          updateScaledIngredients(recipe, baseFlour, 'mult');
        }
      });
    }

    resetBtn.addEventListener('click', () => {
      state.scaleFactor = 1;
      updateScaledIngredients(recipe, baseFlour, 'reset');
    });

    updateScaledIngredients(recipe, baseFlour, 'init');
  }

  function updateScaledIngredients(recipe, baseFlour, sourceTrigger) {
    const factor = state.scaleFactor;
    const isScaled = Math.abs(factor - 1) > 0.004;

    const statusLabel = document.getElementById('scaleStatusLabel');
    const resetBtn = document.getElementById('resetScaleBtn');
    const totalBadge = document.getElementById('totalWeightBadge');
    const flourInput = document.getElementById('flourGramInput');
    const multInput = document.getElementById('customMultInput');
    const container = document.getElementById('ingredientsContainer');

    if (statusLabel) {
      statusLabel.textContent = isScaled
        ? `현재 ${Number(factor.toFixed(2))}배 환산 적용 중`
        : '배합량 자동 환산 (기본 1배)';
    }

    if (resetBtn) {
      resetBtn.style.display = isScaled ? 'inline-block' : 'none';
    }

    if (totalBadge) {
      const totalG = getTotalWeight(recipe, factor);
      const weightLabel = recipe.totalWeightLabel || '반죽 총량';
      totalBadge.textContent = totalG > 0 ? `${weightLabel} 약 ${totalG}g` : '';
    }

    els.appMain.querySelectorAll('.mult-btn').forEach((btn) => {
      const m = parseFloat(btn.getAttribute('data-mult'));
      btn.classList.toggle('active', Math.abs(m - factor) < 0.005);
    });

    if (flourInput && sourceTrigger !== 'flour' && baseFlour > 0) {
      flourInput.value = Math.round(baseFlour * factor);
    }

    if (multInput && sourceTrigger !== 'mult') {
      multInput.value = Number(factor.toFixed(2));
    }

    if (container) {
      container.innerHTML = (recipe.ingredientGroups || []).map((group) => `
        <div class="ing-group">
          <h3 class="ing-group-title">${escapeHtml(group.groupName)}</h3>
          <ul class="ing-list">
            ${(group.items || []).map((item) => {
              const hasNumeric = typeof item.amount === 'number';
              const scaledText = hasNumeric
                ? `${formatAmount(item.amount * factor)}${escapeHtml(item.unit || 'g')}`
                : escapeHtml(item.unit || '');
              return `
                <li class="ing-item">
                  <div class="ing-name-wrap">
                    <span class="ing-name">${escapeHtml(item.name)}</span>
                    ${item.note ? `<span class="ing-note">${escapeHtml(item.note)}</span>` : ''}
                  </div>
                  <div class="ing-amount-wrap">
                    <span class="ing-amount ${isScaled ? 'scaled' : ''}">${scaledText}</span>
                    ${isScaled && hasNumeric ? `<span class="ing-orig">기본 ${formatAmount(item.amount)}${escapeHtml(item.unit || 'g')}</span>` : ''}
                  </div>
                </li>
              `;
            }).join('')}
          </ul>
        </div>
      `).join('');
    }

    els.appMain.querySelectorAll('.step-detail[data-step-index]').forEach((pEl) => {
      const idx = Number(pEl.getAttribute('data-step-index'));
      const stepObj = recipe.steps && recipe.steps[idx];
      if (stepObj) {
        pEl.innerHTML = formatStepDetail(stepObj.detail, factor, isScaled);
      }
    });

    els.appMain.querySelectorAll('.step-visual-caption[data-base-caption]').forEach((capEl) => {
      const baseCap = capEl.getAttribute('data-base-caption') || '';
      capEl.textContent = isScaled
        ? `${baseCap} (그림 안 숫자는 기본 1배 기준 · 본문 괄호 수치가 현재 환산량입니다)`
        : baseCap;
    });
  }

  function refreshLatestRecipesIfOnline() {
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
      return;
    }
    const script = document.createElement('script');
    script.src = `./recipes.js?t=${Date.now()}`;
    script.onload = () => {
      if (Array.isArray(window.RECIPES_DATA)) {
        const prevJson = JSON.stringify(state.recipes);
        const nextJson = JSON.stringify(window.RECIPES_DATA);
        if (prevJson !== nextJson) {
          state.recipes = window.RECIPES_DATA;
          syncRouteFromHash();
        }
      }
    };
    document.head.appendChild(script);
  }

  initTheme();
  syncRouteFromHash();
  refreshLatestRecipesIfOnline();

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();

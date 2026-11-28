(function () {
  const state = {
    recipes: Array.isArray(window.RECIPES_DATA) ? window.RECIPES_DATA : [],
    selectedCategory: '전체',
    searchQuery: '',
    activeRecipeId: null,
    scaleFactor: 1,
    wakeLockSentinel: null,
    wakeLockWanted: false
  };

  const SPEC_LABELS = [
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

  // 테마 관리 (시스템 다크모드 연동 + 수동 전환)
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

  // 화면 꺼짐 방지 (Screen Wake Lock API)
  async function requestWakeLock(silent) {
    if (!('wakeLock' in navigator)) {
      if (!silent) showToast('현재 브라우저 환경에서는 화면 켜짐 유지를 지원하지 않습니다.');
      return;
    }
    try {
      state.wakeLockSentinel = await navigator.wakeLock.request('screen');
      state.wakeLockWanted = true;
      updateWakeLockUI(true);
      if (!silent) showToast('베이킹 중 화면이 꺼지지 않도록 유지합니다.');

      state.wakeLockSentinel.addEventListener('release', () => {
        if (!state.wakeLockWanted) {
          updateWakeLockUI(false);
        }
      });
    } catch (err) {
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

  // 숫자 포맷팅 (소량 재료는 소수점 첫째 자리까지 정밀 표시)
  function formatAmount(val) {
    const scaled = Number(val);
    if (!Number.isFinite(scaled)) return '';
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
        if (item.unit === 'g' && typeof item.amount === 'number') {
          sum += item.amount * factor;
        }
      });
    });
    return Math.round(sum);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // URL 해시 기반 라우팅 (안드로이드 뒤로가기 및 아이패드 스와이프 완벽 대응)
  function syncRouteFromHash() {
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

  // 목록 화면 렌더링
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
            placeholder="빵 이름이나 재료(예: 식빵, 소금빵, 우유)로 검색..."
            value="${escapeHtml(state.searchQuery)}"
          />
          ${state.searchQuery ? '<button type="button" id="clearSearchBtn" class="search-clear" aria-label="검색어 지우기">×</button>' : ''}
        </div>
        <div class="category-chips">
          ${categories.map((cat) => `
            <button
              type="button"
              class="cat-chip ${state.selectedCategory === cat ? 'active' : ''}"
              data-cat="${escapeHtml(cat)}"
            >${escapeHtml(cat)}</button>
          `).join('')}
        </div>
      </section>

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <p>조건에 맞는 레시피가 없습니다.</p>
        </div>
      ` : `
        <section class="recipe-grid">
          ${filtered.map((r) => {
            const baseFlour = getBaseFlourWeight(r);
            return `
              <article class="recipe-card" data-recipe-id="${escapeHtml(r.id)}">
                <div>
                  <div class="card-top-meta">
                    <span class="badge-cat">${escapeHtml(r.category || '제빵')}</span>
                    ${r.isSample ? '<span class="badge-sample">샘플</span>' : ''}
                  </div>
                  <h2 class="card-title">${escapeHtml(r.title)}</h2>
                  <p class="card-subtitle">${escapeHtml(r.subtitle || '')}</p>
                </div>
                <div class="card-spec-strip">
                  ${baseFlour > 0 ? `<span class="spec-pill">총 가루 ${baseFlour}g</span>` : ''}
                  ${r.specs && r.specs.bakeOven ? `<span class="spec-pill">굽기 ${escapeHtml(r.specs.bakeOven)}</span>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </section>
      `}
    `;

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

  // 상세 화면 렌더링
  function renderDetail(recipe) {
    els.recipeCountBadge.textContent = `${state.recipes.length}개`;
    const baseFlour = getBaseFlourWeight(recipe);
    const presets = [0.5, 1, 1.5, 2, 3];

    const specItems = SPEC_LABELS.filter(
      (s) => recipe.specs && recipe.specs[s.key]
    );

    els.appMain.innerHTML = `
      <div class="detail-back-row">
        <button type="button" id="backToListBtn" class="back-btn">← 전체 레시피 목록</button>
        ${recipe.source && recipe.source.url ? `
          <a class="source-link" href="${escapeHtml(recipe.source.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(recipe.source.label || '원본 출처 열기')} ↗
          </a>
        ` : ''}
      </div>

      <header class="detail-header">
        <div class="card-top-meta">
          <span class="badge-cat">${escapeHtml(recipe.category || '제빵')}</span>
          ${recipe.addedAt ? `<span class="detail-yield">등록일 ${escapeHtml(recipe.addedAt)}</span>` : ''}
        </div>
        <h1 class="detail-title">${escapeHtml(recipe.title)}</h1>
        ${recipe.subtitle ? `<p class="detail-subtitle">${escapeHtml(recipe.subtitle)}</p>` : ''}
        ${recipe.yieldText ? `<div class="detail-yield">기준 분량: ${escapeHtml(recipe.yieldText)}</div>` : ''}

        ${specItems.length > 0 ? `
          <div class="specs-grid">
            ${specItems.map((s) => `
              <div class="spec-card ${s.highlight ? 'oven-highlight' : ''}">
                <div class="spec-label">${escapeHtml(s.label)}</div>
                <div class="spec-value">${escapeHtml(recipe.specs[s.key])}</div>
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
                  <label for="flourGramInput">총 가루량 기준 환산</label>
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
          <section class="panel-card">
            <div class="panel-title-row">
              <h2 class="panel-title">제조 공정</h2>
              <span class="total-weight-badge">총 ${(recipe.steps || []).length}단계</span>
            </div>
            <ol class="steps-list">
              ${(recipe.steps || []).map((step, idx) => `
                <li class="step-card">
                  <div class="step-num">${idx + 1}</div>
                  <div>
                    <h3 class="step-stage">${escapeHtml(step.stage)}</h3>
                    <p class="step-detail">${escapeHtml(step.detail)}</p>
                  </div>
                </li>
              `).join('')}
            </ol>
          </section>

          ${recipe.tips && recipe.tips.length > 0 ? `
            <section class="tips-card">
              <h2 class="tips-title">베이킹 핵심 팁 & 메모</h2>
              <ul class="tips-list">
                ${recipe.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
              </ul>
            </section>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('backToListBtn').addEventListener('click', () => {
      window.location.hash = '';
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
        ? `현재 ${ Number(factor.toFixed(2)) }배 환산 적용 중`
        : '배합량 자동 환산 (기본 1배)';
    }

    if (resetBtn) {
      resetBtn.style.display = isScaled ? 'inline-block' : 'none';
    }

    if (totalBadge) {
      const totalG = getTotalWeight(recipe, factor);
      totalBadge.textContent = totalG > 0 ? `총 배합량 약 ${totalG}g` : '';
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
  }

  // 웹 서버(GitHub Pages 등) 접속 시 최신 recipes.js 강제 동기화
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

  // 초기화 실행
  initTheme();
  syncRouteFromHash();
  refreshLatestRecipesIfOnline();

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();

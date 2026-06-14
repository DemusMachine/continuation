const CONFIG = {
  BACKEND_URL: 'https://script.google.com/macros/s/AKfycbxvJtV0M5o9F1Co0iKsschTGl3bdIstYft6ZjJrtzMVyoPBXhSdsS4qK2g6mq1Qov8kzw/exec',
  PROLIFIC_CODE: 'TIDAL2026'
};

const urlParams = new URLSearchParams(window.location.search);
const forcedCondition = urlParams.get('condition');
const condition = forcedCondition === 'hover' || forcedCondition === 'auto'
  ? forcedCondition
  : (Math.random() < 0.5 ? 'hover' : 'auto');

const EXPERIMENT = {
  condition,
  session_id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '_' + Math.random().toString(16).slice(2),
  start_time: new Date().toISOString(),
  store_start_time: null,
  store_end_time: null,
  store_active: false,
  first_user_action_ms: null,
  first_reveal_ms: null,
  first_select_ms: null,
  product_view_events: [],
  reveal_events: [],
  detail_exposure_events: [],
  hover_events: [],
  filter_events: [],
  selected_items: [],
  selection_order: [],
  select_deselect_count: 0,
  survey_responses: {},
  demographics: {}
};

const products = [
  { id: 'drink_familiar',     subcategory: 'Drinkware',   type: 'familiar', code: 'TBL-01', name: 'Classic Recycled Steel Tumbler',  price: 25, img: 'images/battlecreek-coffee-roasters-Yh_EB2snOrw-unsplash.jpg',     detail: 'Insulated tumbler with a smooth recycled-steel finish for hot or cold drinks.' },
  { id: 'drink_novel',        subcategory: 'Drinkware',   type: 'novel',    code: 'TBL-02', name: 'Seagrass-Composite Tumbler',        price: 25, img: 'images/feng-liang-C4n20ovAI1g-unsplash.jpg',         detail: 'Insulated tumbler with a lightly textured seagrass-composite finish for hot or cold drinks.' },
  { id: 'bag_familiar',       subcategory: 'Bags',        type: 'familiar', code: 'TOT-01', name: 'Everyday Recycled Canvas Tote',     price: 30, img: 'images/brando-makes-branding-smTDI-z1rlY-unsplash.jpg',       detail: 'Open-top tote with a familiar recycled-canvas finish for daily carrying.' },
  { id: 'bag_novel',          subcategory: 'Bags',        type: 'novel',    code: 'TOT-02', name: 'Recycled-Sail Tote',                price: 30, img: 'images/A000QC2ACQE6976_F.jpg',           detail: 'Open-top tote with a lightly textured recycled-sail finish for daily carrying.' },
  { id: 'stationery_familiar',subcategory: 'Stationery',  type: 'familiar', code: 'NTB-01', name: 'Recycled Paper Notebook',           price: 16, img: 'images/mockupbee-5E5eFrPTzLI-unsplash.jpg', detail: 'Soft-cover notebook with recycled paper pages for notes, lists, and planning.' },
  { id: 'stationery_novel',   subcategory: 'Stationery',  type: 'novel',    code: 'NTB-02', name: 'Stone-Paper Notebook',              price: 16, img: 'images/kelly-sikkema-LtIqWwDs70s-unsplash.jpg',   detail: 'Soft-cover notebook with smooth stone-paper pages for notes, lists, and planning.' },
  { id: 'desk_familiar',      subcategory: 'Desk',        type: 'familiar', code: 'DSK-01', name: 'Bamboo Desk Tray',                  price: 23, img: 'images/mihael-stojcevic-IsLmpZpaBF8-unsplash (1).jpg',       detail: 'Compact desk tray with a smooth bamboo finish for pens, clips, and small items.' },
  { id: 'desk_novel',         subcategory: 'Desk',        type: 'novel',    code: 'DSK-02', name: 'Reclaimed-Cork Desk Tray',          price: 23, img: 'images/oakywood-R60vO3uz1gc-unsplash.jpg',         detail: 'Compact desk tray with a lightly textured cork-blend finish for pens, clips, and small items.' },
  { id: 'tech_familiar',      subcategory: 'Tech',        type: 'familiar', code: 'CBL-01', name: 'Recycled Plastic Cable Keeper',     price: 15, img: 'images/81mXc7FVSCL.jpg',       detail: 'Flexible cable keeper with a smooth recycled-plastic finish for organizing cords.' },
  { id: 'tech_novel',         subcategory: 'Tech',        type: 'novel',    code: 'CBL-02', name: 'Ocean-Plastic Cable Keeper',        price: 15, img: 'images/71Gs63wd8fL._AC_SX466_.jpg',   fit:'contain',      detail: 'Flexible cable keeper with a lightly textured ocean-plastic finish for organizing cords.' },
  { id: 'home_familiar',      subcategory: 'Home',        type: 'familiar', code: 'CND-01', name: 'Soy-Wax Candle',                   price: 28, img: 'images/no-revisions-OAW0OCLn52I-unsplash.jpg',       detail: 'Soy-wax candle with a clean cotton scent profile for everyday home use.' },
  { id: 'home_novel',         subcategory: 'Home',        type: 'novel',    code: 'CND-02', name: 'Sea-Mineral Candle',               price: 28, img: 'images/stories-mFTOFzUKdl0-unsplash.jpg',         detail: 'Soy-wax candle with a mineral coastal scent profile for everyday home use.' }
];

let productOrder = [];
let currentSurveyPage = 0;
let visibleObserver = null;
let activeFilter = 'All';
const detailOpenStart = new Map();
const autoRevealTimers = new Map();
let storeDwellMet = false;

const surveyPages = [
  {
    key: 'pa',
    intro: 'Please answer the following items based on how the shopping page felt to you.',
    items: [
      ['pa_1', 'I felt in control of how I explored the products.'],
      ['pa_2', 'It was up to me to decide when and what information to view.'],
      ['pa_3', 'I was in charge of my own browsing experience in this store.'],
      ['pa_4', 'The way I obtained the product information was up to me.']
    ]
  },
  {
    key: 'em',
    intro: 'Please answer the following items based on how you browsed the store.',
    items: [
      ['em_1', 'While browsing, I felt like I was actively exploring the products on my own.'],
      ['em_2', 'Browsing this store felt like a process of discovery.'],
      ['em_3', 'I found myself paying attention to a wide range of products.'],
      ['em_4', 'I approached this store with an open, exploring mindset.']
    ]
  },
  {
    key: 'enj_rv',
    intro: 'Please answer the following items about your overall experience.',
    items: [
      ['enj_1', 'I enjoyed browsing this store.'],
      ['enj_2', 'Browsing this store was a pleasant experience.'],
      ['rv_1',  'I would like to visit this store again in the future.'],
      ['rv_2',  'I would be interested in coming back to browse this store another time.']
    ]
  },
  {
    key: 'mc',
    intro: 'Please answer the following items about what happened on the shopping page.',
    items: [
      ['mc_1', 'I had to actively interact with the products to see their details.'],
      ['mc_2', 'I discovered the product information myself.']
    ]
  },
  {
    key: 'ns',
    intro: 'Please answer the following items about your general shopping preferences.',
    items: [
      ['ns_1', 'In general, I like to try new and different products.'],
      ['ns_2', 'I am usually among the first to try a new product.'],
      ['ns_3', 'I enjoy taking chances on unfamiliar products.']
    ]
  },
  {
    key: 'demo',
    intro: 'Finally, please answer the following background questions.',
    demographics: true
  }
];

function $(id) { return document.getElementById(id); }
function nowMs() { return performance.now(); }
function elapsedStore() { return EXPERIMENT.store_start_time ? Math.round(nowMs() - EXPERIMENT.store_start_time) : null; }
function setFirstUserAction() { if (EXPERIMENT.first_user_action_ms === null) EXPERIMENT.first_user_action_ms = elapsedStore(); }
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo(0, 0);
}
function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }
function getProduct(id) { return products.find(p => p.id === id); }

function setupConsent() {
  const update = () => { $('startBtn').disabled = !($('deviceCheck').checked && $('consentCheck').checked); };
  $('deviceCheck').addEventListener('change', update);
  $('consentCheck').addEventListener('change', update);
  $('startBtn').addEventListener('click', () => showScreen('introScreen'));
  $('goStoreBtn').addEventListener('click', () => {
    showScreen('storeScreen');
    startStore();
  });
}

function startStore() {
  if (EXPERIMENT.store_start_time) return;
  EXPERIMENT.store_start_time = nowMs();
  EXPERIMENT.store_active = true;
  storeDwellMet = false;
  setTimeout(() => { storeDwellMet = true; updateCartState(); }, 15000);  
  $('storeGrid').dataset.condition = EXPERIMENT.condition;  
  productOrder = shuffle(products);
  renderStore();
  setupFilters();
  setupViewportTracking();
}

function renderStore() {
  const grid = $('storeGrid');
  grid.innerHTML = '';
  productOrder.forEach(product => grid.appendChild(createProductCard(product)));
}

function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'productCard';
  card.dataset.id = product.id;
  card.dataset.subcategory = product.subcategory;
  card.dataset.type = product.type;
  card.tabIndex = 0;
  card.innerHTML = `
    <div class="productImageWrap">
      <img src="${product.img}" alt="${product.name}" loading="lazy" />
    </div>
    <div class="productInfo">
      <div class=\"metaRow\">
        <span class=\"category\">${product.subcategory}</span>
        <span class=\"typeBadge ${product.type === 'familiar' ? 'bestsellerBadge' : 'newBadge'}\">
          ${product.type === 'familiar' ? '★ Bestseller' : 'New'}
        </span>
      </div>
      <h2>${product.name}</h2>
    </div>
    <div class="quickCue" aria-hidden="true"><span>Quick details</span><span class="plusMark">+</span></div>
    <div class="productInfo productInfoBottom">
      <div class="bottomRow">
        <span class="price">$${product.price}</span>
        <button class="selectBtn" type="button">Add to basket</button>
      </div>
    </div>
    <div class="detailDrawer" id="detail_${product.id}" aria-hidden="true">
      <span class="drawerLabel">Material note</span>
      <p>${product.detail}</p>
    </div>
  `;

  if (EXPERIMENT.condition === 'hover') {
    const openOnHover = () => {
      setFirstUserAction();
      EXPERIMENT.hover_events.push({ product_id: product.id, event: 'enter', t_ms: elapsedStore() });
      openDetail(product.id, 'hover');
    };
    const closeOnLeave = () => {
      EXPERIMENT.hover_events.push({ product_id: product.id, event: 'leave', t_ms: elapsedStore() });
      closeDetail(product.id, 'hover_leave');
    };
    card.addEventListener('mouseenter', openOnHover);
    card.addEventListener('mouseleave', closeOnLeave);
    card.addEventListener('focusin', openOnHover);
    card.addEventListener('focusout', closeOnLeave);
  }

  card.querySelector('.selectBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    setFirstUserAction();
    toggleSelect(product.id);
  });
  return card;
}

function setupViewportTracking() {
  if (visibleObserver) visibleObserver.disconnect();
  const seen = new Set();
  visibleObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.45) return;
      const card = entry.target;
      const productId = card.dataset.id;
      if (!seen.has(productId)) {
        seen.add(productId);
        EXPERIMENT.product_view_events.push({ product_id: productId, t_ms: elapsedStore() });
      }
      if (EXPERIMENT.condition === 'auto' && !card.dataset.autoScheduled) {
        card.dataset.autoScheduled = '1';
        const timer = setTimeout(() => openDetail(productId, 'auto_visible'), 600);
        autoRevealTimers.set(productId + '_open', timer);
      }
    });
  }, { threshold: [0.45, 0.65] });

  document.querySelectorAll('.productCard').forEach(card => visibleObserver.observe(card));
}

function openDetail(productId, trigger) {
  if (!EXPERIMENT.store_active) return;
  const box = $('detail_' + productId);
  if (!box) return;
  const card = document.querySelector(`.productCard[data-id="${productId}"]`);
  const wasOpen = box.classList.contains('open');
  box.classList.add('open');
  if (card) card.classList.add('detailsOpen');
  box.setAttribute('aria-hidden', 'false');
  if (!wasOpen) {
    const t = elapsedStore();
    detailOpenStart.set(productId, { t, trigger });
    if (EXPERIMENT.first_reveal_ms === null) EXPERIMENT.first_reveal_ms = t;
    EXPERIMENT.reveal_events.push({ product_id: productId, trigger, event: 'open', t_ms: t });
  }
}

function closeDetail(productId, trigger) {
  const box = $('detail_' + productId);
  if (!box || !box.classList.contains('open')) return;
  const card = document.querySelector(`.productCard[data-id="${productId}"]`);
  const t = elapsedStore();
  const start = detailOpenStart.get(productId);
  box.classList.remove('open');
  if (card) card.classList.remove('detailsOpen');
  box.setAttribute('aria-hidden', 'true');
  if (start) {
    EXPERIMENT.detail_exposure_events.push({
      product_id: productId,
      trigger_open: start.trigger,
      trigger_close: trigger,
      open_t_ms: start.t,
      close_t_ms: t,
      duration_ms: Math.max(0, t - start.t)
    });
    detailOpenStart.delete(productId);
  }
  EXPERIMENT.reveal_events.push({ product_id: productId, trigger, event: 'close', t_ms: t });
}

function closeAllOpenDetails(trigger) {
  [...detailOpenStart.keys()].forEach(productId => closeDetail(productId, trigger));
}

function toggleSelect(productId) {
  const selected = EXPERIMENT.selected_items;
  const card = document.querySelector(`.productCard[data-id="${productId}"]`);
  const btn = card.querySelector('.selectBtn');
  if (selected.includes(productId)) {
    EXPERIMENT.selected_items = selected.filter(id => id !== productId);
    EXPERIMENT.select_deselect_count += 1;
    card.classList.remove('selected');
    btn.textContent = 'Add to basket';
  } else {
    if (selected.length >= 5) {
      $('storeHint').textContent = 'Your basket already has five products. Remove one to change your choices.';
      return;
    }
    if (EXPERIMENT.first_select_ms === null) EXPERIMENT.first_select_ms = elapsedStore();
    EXPERIMENT.selected_items.push(productId);
    EXPERIMENT.selection_order.push({ product_id: productId, t_ms: elapsedStore() });
    EXPERIMENT.select_deselect_count += 1;
    card.classList.add('selected');
    btn.textContent = 'Added';
  }
  updateCartState();
}

function updateCartState() {
  const n = EXPERIMENT.selected_items.length;
  $('selectedCount').textContent = n;
  $('continueBtn').disabled = (n !== 5) || !storeDwellMet;
  if (n === 5 && !storeDwellMet)      $('storeHint').textContent = 'Great! Please take a moment to browse before continuing.';
  else if (n === 5)                   $('storeHint').textContent = 'Your basket has five products. Ready to continue!';
  else                                $('storeHint').textContent = `Add ${5 - n} more product${5 - n === 1 ? '' : 's'} to continue.`;
}

function setupFilters() {
  document.querySelectorAll('.filter').forEach(btn => {
    btn.addEventListener('click', () => {
      setFirstUserAction();
      activeFilter = btn.dataset.filter;
      EXPERIMENT.filter_events.push({ filter: activeFilter, t_ms: elapsedStore() });
      document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      $('collectionTitle').textContent = activeFilter === 'All' ? 'All products' : activeFilter;
      applyFilter();
    });
  });
}

function applyFilter() {
  document.querySelectorAll('.productCard').forEach(card => {
    const hide = activeFilter !== 'All' && card.dataset.subcategory !== activeFilter;
    card.classList.toggle('hiddenByFilter', hide);
  });
}

function finishStore() {
  closeAllOpenDetails('store_end');
  autoRevealTimers.forEach(timer => clearTimeout(timer));
  autoRevealTimers.clear();
  EXPERIMENT.store_active = false;
  EXPERIMENT.store_end_time = new Date().toISOString();
  showScreen('surveyScreen');
  renderSurveyPage();
}

function renderSurveyPage() {
  const page = surveyPages[currentSurveyPage];
  $('surveyProgress').textContent = `Question set ${currentSurveyPage + 1} of ${surveyPages.length}`;
  $('surveyTitle').textContent = 'A few questions';
  $('surveyInstruction').textContent = page.intro;
  $('progressFill').style.width = `${((currentSurveyPage + 1) / surveyPages.length) * 100}%`;
  $('surveyBackBtn').style.visibility = currentSurveyPage === 0 ? 'hidden' : 'visible';
  $('surveyNextBtn').textContent = currentSurveyPage === surveyPages.length - 1 ? 'Finish' : 'Next';
  $('surveyError').textContent = '';
  const form = $('surveyForm');
  form.innerHTML = '';
  if (page.demographics) {
    form.innerHTML = `
      <div class="demographicGrid">
        <div class="field"><label for="age">Age</label><input id="age" name="age" type="number" min="18" max="100" value="${EXPERIMENT.demographics.age || ''}" /></div>
        <div class="field"><label for="gender">Gender</label><select id="gender" name="gender">
          <option value="">Select one</option>
          <option value="female" ${EXPERIMENT.demographics.gender === 'female' ? 'selected' : ''}>Female</option>
          <option value="male" ${EXPERIMENT.demographics.gender === 'male' ? 'selected' : ''}>Male</option>
          <option value="nonbinary" ${EXPERIMENT.demographics.gender === 'nonbinary' ? 'selected' : ''}>Non-binary</option>
          <option value="prefer_not" ${EXPERIMENT.demographics.gender === 'prefer_not' ? 'selected' : ''}>Prefer not to say</option>
          <option value="other" ${EXPERIMENT.demographics.gender === 'other' ? 'selected' : ''}>Other</option>
        </select></div>
      </div>
    `;
    return;
  }
  page.items.forEach(([name, text]) => {
    const current = EXPERIMENT.survey_responses[name];
    const box = document.createElement('div');
    box.className = 'itemBox';
    box.innerHTML = `
      <p class="itemText">${text}</p>
      <div class="scaleRow">
        ${[1,2,3,4,5,6,7].map(v => `
          <label class="scaleOption">
            <input type="radio" name="${name}" value="${v}" ${Number(current) === v ? 'checked' : ''} />
            <span>${v}</span>
          </label>`).join('')}
      </div>
      <div class="anchorRow"><span>Strongly disagree</span><span>Strongly agree</span></div>
    `;
    form.appendChild(box);
  });
}

function saveSurveyPage() {
  const page = surveyPages[currentSurveyPage];
  $('surveyError').textContent = '';
  if (page.demographics) {
    const age = $('age').value.trim();
    const gender = $('gender').value;
    if (!age || !gender) {
      $('surveyError').textContent = 'Please answer the questions before continuing.';
      return false;
    }
    EXPERIMENT.demographics.age = age;
    EXPERIMENT.demographics.gender = gender;
    return true;
  }
  for (const [name] of page.items) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    if (!checked) {
      $('surveyError').textContent = 'Please answer every item before continuing.';
      return false;
    }
    EXPERIMENT.survey_responses[name] = Number(checked.value);
  }
  return true;
}

function setupSurvey() {
  $('continueBtn').addEventListener('click', finishStore);
  $('surveyNextBtn').addEventListener('click', () => {
    if (!saveSurveyPage()) return;
    if (currentSurveyPage < surveyPages.length - 1) {
      currentSurveyPage += 1;
      renderSurveyPage();
      window.scrollTo(0, 0);
    } else {
      completeStudy();
    }
  });
  $('surveyBackBtn').addEventListener('click', () => {
    if (currentSurveyPage > 0) {
      saveSurveyPage();
      currentSurveyPage -= 1;
      renderSurveyPage();
      window.scrollTo(0, 0);
    }
  });
}

function composite(keys) {
  const vals = keys.map(k => EXPERIMENT.survey_responses[k]).filter(v => Number.isFinite(v));
  if (!vals.length) return null;
  return Math.round((vals.reduce((a,b) => a+b, 0) / vals.length) * 1000) / 1000;
}

function summarizeData() {
  const selectedProducts = EXPERIMENT.selected_items.map(getProduct);
  const selectedCategories = new Set(selectedProducts.map(p => p.subcategory));
  const novelChoices = selectedProducts.filter(p => p.type === 'novel').length;
  const familiarChoices = selectedProducts.filter(p => p.type === 'familiar').length;
  const revealedIds = [...new Set(EXPERIMENT.detail_exposure_events.map(e => e.product_id))];
  const viewedIds = [...new Set(EXPERIMENT.product_view_events.map(e => e.product_id))];
  const revealedProducts = revealedIds.map(getProduct).filter(Boolean);
  const exposureByProduct = {};
  EXPERIMENT.detail_exposure_events.forEach(e => {
    exposureByProduct[e.product_id] = (exposureByProduct[e.product_id] || 0) + (e.duration_ms || 0);
  });
  const detailExposureMsTotal = Object.values(exposureByProduct).reduce((a, b) => a + b, 0);
  const detailExposureMsNovel = Object.entries(exposureByProduct).reduce((sum, [id, ms]) => {
    const p = getProduct(id); return sum + (p && p.type === 'novel' ? ms : 0);
  }, 0);
  const detailExposureMsFamiliar = Object.entries(exposureByProduct).reduce((sum, [id, ms]) => {
    const p = getProduct(id); return sum + (p && p.type === 'familiar' ? ms : 0);
  }, 0);

  // add this derivation above the return:
  const allProductIds = products.map(p => p.id);
  const hoverCountPerProduct = Object.fromEntries(allProductIds.map(id => [id, 0]));

  const hoverEnters = EXPERIMENT.hover_events.filter(e => e.event === 'enter');
  hoverEnters.forEach(e => {
    hoverCountPerProduct[e.product_id] = (hoverCountPerProduct[e.product_id] || 0) + 1;
  });

  return {
    session_id:               EXPERIMENT.session_id,
    condition:                EXPERIMENT.condition,
    start_time:               EXPERIMENT.start_time,
    end_time:                 new Date().toISOString(),
    store_time_ms:            EXPERIMENT.store_start_time ? Math.round(nowMs() - EXPERIMENT.store_start_time) : null,
    time_to_first_action_ms:  EXPERIMENT.first_user_action_ms,
    time_to_first_reveal_ms:  EXPERIMENT.first_reveal_ms,
    time_to_first_select_ms:  EXPERIMENT.first_select_ms,
    time_to_first_hover_ms:   EXPERIMENT.condition === 'hover' ? (hoverEnters[0]?.t_ms ?? null) : null,
    products_opened:          revealedIds.length,
    opened_new_count:         revealedProducts.filter(p => p.type === 'novel').length,
    total_opens:              EXPERIMENT.reveal_events.filter(e => e.event === 'open').length,
    reveal_triggered:         EXPERIMENT.reveal_events.length > 0,
    hover_count_per_product:  hoverCountPerProduct,
    total_hover_enters:       hoverEnters.length,
    selected_items:           EXPERIMENT.selected_items,
    basket_variety:           selectedCategories.size,
    novel_choices:            novelChoices,
    repeat_subcategory:       5 - selectedCategories.size,
    select_deselect_count:    EXPERIMENT.select_deselect_count,
    selection_order:          EXPERIMENT.selection_order,
    detail_exposure_ms_total:    detailExposureMsTotal,
    detail_exposure_ms_novel:    detailExposureMsNovel,
    detail_exposure_ms_familiar: detailExposureMsFamiliar,
    perceived_control:        composite(['pa_1','pa_2','pa_3','pa_4']),
    exploration_mindset:      composite(['em_1','em_2','em_3','em_4']),
    browsing_enjoyment:       composite(['enj_1','enj_2']),
    revisit_intention:        composite(['rv_1','rv_2']),
    manipulation_check:       composite(['mc_1','mc_2']),
    novelty_seeking_trait:    composite(['ns_1','ns_2','ns_3']),
    responses:                EXPERIMENT.survey_responses,
    demographics:             EXPERIMENT.demographics,
    open_sequence:            EXPERIMENT.reveal_events,
    detail_exposure_events:   EXPERIMENT.detail_exposure_events,
    product_view_events:      EXPERIMENT.product_view_events,
    hover_events:             EXPERIMENT.hover_events,
    filter_events:            EXPERIMENT.filter_events
  };
}

let FINAL_DATA = null;
function completeStudy() {
  FINAL_DATA = summarizeData();
  document.querySelector('.code').textContent = CONFIG.PROLIFIC_CODE;
  sendToBackend(FINAL_DATA);
  showScreen('completeScreen');
}

function sendToBackend(data) {
  if (!CONFIG.BACKEND_URL || CONFIG.BACKEND_URL.startsWith('PASTE')) return;
  fetch(CONFIG.BACKEND_URL, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(flattenForCsv(data))
  }).catch(() => {});
}

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function flattenForCsv(obj, prefix = '') {
  const out = {};
  Object.entries(obj).forEach(([key, value]) => {
    const fullKey = prefix ? `${prefix}_${key}` : key;
    if (Array.isArray(value)) out[fullKey] = JSON.stringify(value);
    else if (value && typeof value === 'object') Object.assign(out, flattenForCsv(value, fullKey));
    else out[fullKey] = value;
  });
  return out;
}

function toCsv(obj) {
  const flat = flattenForCsv(obj);
  const headers = Object.keys(flat);
  const vals = headers.map(h => `"${String(flat[h] ?? '').replace(/"/g, '""')}"`);
  return headers.join(',') + '\n' + vals.join(',');
}

function setupDownloads() {
  $('downloadJsonBtn').addEventListener('click', () => {
    if (!FINAL_DATA) FINAL_DATA = summarizeData();
    download('tidal_participant_data.json', JSON.stringify(FINAL_DATA, null, 2), 'application/json');
  });
  $('downloadCsvBtn').addEventListener('click', () => {
    if (!FINAL_DATA) FINAL_DATA = summarizeData();
    download('tidal_participant_data.csv', toCsv(FINAL_DATA), 'text/csv');
  });
  $('restartBtn').addEventListener('click', () => window.location.href = window.location.pathname + window.location.search);
}

setupConsent();
setupSurvey();
setupDownloads();

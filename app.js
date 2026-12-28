const STORAGE_KEY = "han-kki-note-recipes";
const PERSONAL_KEY = "han-kki-note-personal";
const COOK_LOGS_KEY = "han-kki-note-cook-logs";
const SHOPPING_CHECKS_KEY = "han-kki-note-shopping-checks";
const IMAGE_BUCKET = "recipe-images";
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=85";

const starterRecipes = [
  {
    id: "starter-1",
    name: "바질 토마토 파스타",
    category: "양식",
    time: "20분",
    image:
      "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85",
    ingredients: "파스타면, 방울토마토, 바질, 마늘, 올리브오일",
    steps: "1. 소금을 넣은 물에 파스타면을 삶아요.\n2. 올리브오일에 마늘과 토마토를 볶아요.\n3. 면과 바질을 넣고 가볍게 섞어 완성해요.",
  },
  {
    id: "starter-2",
    name: "포근한 버섯 크림수프",
    category: "양식",
    time: "30분",
    image:
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
    ingredients: "양송이버섯, 양파, 버터, 우유, 생크림",
    steps: "1. 버섯과 양파를 잘게 썰어요.\n2. 버터에 양파와 버섯을 부드럽게 볶아요.\n3. 우유와 생크림을 넣고 끓인 뒤 곱게 갈아요.",
  },
  {
    id: "starter-3",
    name: "간단한 아보카도 토스트",
    category: "간식",
    time: "10분",
    image:
      "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=85",
    ingredients: "식빵, 아보카도, 달걀, 레몬즙, 소금",
    steps: "1. 식빵을 노릇하게 구워요.\n2. 아보카도를 으깨 레몬즙과 소금을 섞어요.\n3. 빵에 올리고 취향에 따라 달걀을 더해요.",
  },
  {
    id: "starter-4",
    name: "따끈한 집밥 된장찌개",
    category: "한식",
    time: "25분",
    image:
      "https://images.unsplash.com/photo-1547592180-6a31f09097e2?auto=format&fit=crop&w=900&q=85",
    ingredients: "된장, 두부, 애호박, 양파, 대파, 멸치육수",
    steps: "1. 멸치육수에 된장을 풀어요.\n2. 애호박과 양파를 넣고 끓여요.\n3. 두부와 대파를 넣고 한소끔 더 끓여요.",
  },
  {
    id: "starter-5",
    name: "고소한 연어 덮밥",
    category: "일식",
    time: "15분",
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85",
    ingredients: "밥, 연어, 아보카도, 간장, 와사비",
    steps: "1. 연어와 아보카도를 먹기 좋은 크기로 썰어요.\n2. 따뜻한 밥 위에 가지런히 올려요.\n3. 간장과 와사비를 곁들여 맛있게 먹어요.",
  },
  {
    id: "starter-6",
    name: "바삭한 군만두",
    category: "중식",
    time: "12분",
    image:
      "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=85",
    ingredients: "냉동만두, 식용유, 물",
    steps: "1. 팬에 기름을 두르고 만두 밑면을 구워요.\n2. 물을 조금 붓고 뚜껑을 덮어 익혀요.\n3. 물이 사라지면 바삭하게 마무리해요.",
  },
];

const grid = document.querySelector("#recipe-grid");
const count = document.querySelector("#recipe-count");
const searchInput = document.querySelector("#search-input");
const filters = document.querySelector("#category-filters");
const formDialog = document.querySelector("#recipe-dialog");
const detailDialog = document.querySelector("#detail-dialog");
const authDialog = document.querySelector("#auth-dialog");
const recipeForm = document.querySelector("#recipe-form");
const authForm = document.querySelector("#auth-form");
const detail = document.querySelector("#recipe-detail");
const statusMessage = document.querySelector("#app-status");
const authMessage = document.querySelector("#auth-message");
const authSubmit = document.querySelector("#auth-submit");
const authTitle = document.querySelector("#auth-title");
const authModeToggle = document.querySelector("#auth-mode-toggle");
const imageFileInput = document.querySelector("#recipe-image-file");
const config = window.SUPABASE_CONFIG || {};
const shareToken = new URLSearchParams(window.location.search).get("share");
const cloudEnabled =
  Boolean(config.url && config.anonKey) &&
  !config.url.startsWith("YOUR_") &&
  !config.anonKey.startsWith("YOUR_") &&
  Boolean(window.supabase?.createClient);
const supabaseClient = cloudEnabled
  ? window.supabase.createClient(config.url, config.anonKey)
  : null;

let recipes = loadLocalRecipes();
let activeCategory = "전체";
let searchTerm = "";
let sortMode = "newest";
let ingredientMode = "all";
let selectedIngredients = new Set();
let bookmarkOnly = false;
let basketOnly = false;
let personalStates = loadJsonMap(PERSONAL_KEY);
let cookingLogs = loadJsonList(COOK_LOGS_KEY);
let shoppingChecks = loadJsonMap(SHOPPING_CHECKS_KEY);
let currentUser = null;
let authMode = "sign-in";
const isSharedView = Boolean(shareToken);

function loadLocalRecipes() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    return starterRecipes.map((recipe) => ({ ...recipe }));
  }

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error("저장된 레시피 형식이 올바르지 않습니다.");
    }
    return parsed;
  } catch (error) {
    console.error("레시피를 불러오지 못했습니다.", error);
    return starterRecipes.map((recipe) => ({ ...recipe }));
  }
}

function saveLocalRecipes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
}

function loadJsonMap(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function loadJsonList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function savePersonalData() {
  localStorage.setItem(PERSONAL_KEY, JSON.stringify(personalStates));
  localStorage.setItem(COOK_LOGS_KEY, JSON.stringify(cookingLogs));
  localStorage.setItem(SHOPPING_CHECKS_KEY, JSON.stringify(shoppingChecks));
}

function getPersonalState(recipeId) {
  return personalStates[recipeId] || { bookmarked: false, in_basket: false, memo: "" };
}

function splitIngredients(value = "") {
  return String(value)
    .split(/[,;\n]/)
    .map((item) => item.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function ingredientSearchName(value) {
  return String(value).toLocaleLowerCase("ko").replace(/\s+/g, "");
}

function getRecipeIngredients(recipe) {
  return splitIngredients(recipe.ingredients);
}

function getIngredientOptions() {
  const names = new Map();
  recipes.forEach((recipe) => {
    getRecipeIngredients(recipe).forEach((ingredient) => {
      const name = ingredient.replace(/\s*[0-9]+(?:[.,][0-9]+)?\s*(?:g|kg|mg|ml|l|개|쪽|줌|큰술|작은술|컵|공기|T|t|스푼)\s*$/i, "").trim();
      const key = ingredientSearchName(name);
      if (key) names.set(key, name);
    });
  });
  return [...names.entries()].sort((a, b) => a[1].localeCompare(b[1], "ko"));
}

function buildShoppingList() {
  const items = new Map();
  recipes
    .filter((recipe) => getPersonalState(recipe.id).in_basket)
    .forEach((recipe) => {
      getRecipeIngredients(recipe).forEach((ingredient) => {
        const key = ingredientSearchName(ingredient);
        if (key && !items.has(key)) items.set(key, ingredient);
      });
    });
  return [...items.entries()].map(([key, name]) => ({ key, name }));
}

function getCookingLogs(recipeId) {
  return cookingLogs
    .filter((log) => log.recipe_id === recipeId)
    .sort((a, b) => new Date(b.cooked_at) - new Date(a.cooked_at));
}

function formatCookDate(value) {
  if (!value) return "기록 없음";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "기록 없음";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

function toLocalDateTimeInput(value = new Date()) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

function showAuthDialog() {
  if (!cloudEnabled) {
    setStatus("클라우드 기능을 사용하려면 supabase-config.js 설정이 필요해요.", true);
    return;
  }
  authMessage.textContent = "";
  authForm.reset();
  authDialog.showModal();
  document.querySelector("#auth-email").focus();
}

function updateAccountUi() {
  const authOpen = document.querySelector("#auth-open");
  const signOut = document.querySelector("#sign-out");
  const accountLabel = document.querySelector("#account-label");

  if (!cloudEnabled) {
    authOpen.textContent = "클라우드 로그인";
    signOut.hidden = true;
    accountLabel.hidden = true;
    imageFileInput.disabled = true;
    document.querySelector("#image-upload-help").textContent =
      "사진 파일 업로드는 Supabase를 설정한 뒤 사용할 수 있어요.";
    return;
  }

  if (isSharedView) {
    authOpen.hidden = true;
    signOut.hidden = true;
    accountLabel.hidden = true;
    document.querySelector("#open-form").hidden = true;
    return;
  }

  document.querySelector("#open-form").hidden = false;
  authOpen.hidden = Boolean(currentUser);
  signOut.hidden = !currentUser;
  accountLabel.hidden = !currentUser;
  accountLabel.textContent = currentUser?.email || "";
  imageFileInput.disabled = !currentUser;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function renderFilters() {
  const categories = ["전체", ...new Set(recipes.map((recipe) => recipe.category || "기타"))];
  if (!categories.includes(activeCategory)) {
    activeCategory = "전체";
  }

  filters.innerHTML = categories
    .map(
      (category) => `
        <button class="filter-chip${activeCategory === category ? " active" : ""}"
          type="button" data-category="${escapeHtml(category)}"
          aria-pressed="${activeCategory === category}">
          ${escapeHtml(category)}
        </button>
      `,
    )
    .join("");
}

function renderRecipes() {
  let visibleRecipes = recipes.filter((recipe) => {
    const state = getPersonalState(recipe.id);
    const haystack = `${recipe.name || ""} ${recipe.ingredients || ""}`.toLocaleLowerCase("ko");
    const matchesCategory = activeCategory === "전체" || recipe.category === activeCategory;
    const matchesSearch = haystack.includes(searchTerm);
    const matchesBookmark = !bookmarkOnly || state.bookmarked;
    const matchesBasket = !basketOnly || state.in_basket;

    const ingredientNames = getRecipeIngredients(recipe).map(ingredientSearchName);
    const selected = [...selectedIngredients];
    const matchesIngredients = selected.length === 0 || (ingredientMode === "all"
      ? selected.every((key) => ingredientNames.some((name) => name.includes(key)))
      : selected.some((key) => ingredientNames.some((name) => name.includes(key))));

    const logs = getCookingLogs(recipe.id);
    const matchesNever = sortMode !== "never-cooked" || logs.length === 0;
    return matchesCategory && matchesSearch && matchesBookmark && matchesBasket && matchesIngredients && matchesNever;
  });

  visibleRecipes = visibleRecipes.sort((a, b) => {
    if (sortMode === "recent-cooked") {
      const aRecent = getCookingLogs(a.id)[0]?.cooked_at || "";
      const bRecent = getCookingLogs(b.id)[0]?.cooked_at || "";
      return String(bRecent).localeCompare(String(aRecent));
    }
    if (sortMode === "most-cooked") {
      return getCookingLogs(b.id).length - getCookingLogs(a.id).length;
    }
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime;
  });

  count.textContent = String(visibleRecipes.length);

  if (cloudEnabled && !currentUser && !isSharedView) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-emoji">☁️</div><h3>로그인하고 내 레시피를 확인하세요</h3><p>같은 계정으로 로그인하면 다른 폰에서도 레시피를 볼 수 있어요.</p></div>`;
    return;
  }

  if (visibleRecipes.length === 0) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-emoji">🔎</div><h3>조건에 맞는 레시피가 없어요</h3><p>필터를 조금 넓혀 다시 찾아보세요.</p></div>`;
    return;
  }

  grid.innerHTML = visibleRecipes.map((recipe) => {
    const state = getPersonalState(recipe.id);
    const cookCount = getCookingLogs(recipe.id).length;
    return `
      <article class="recipe-card" tabindex="0" role="button" aria-label="${escapeHtml(recipe.name)} 레시피 보기" data-id="${escapeHtml(recipe.id)}">
        <div class="card-image-wrap">
          <img class="card-image" src="${escapeHtml(recipe.image || FALLBACK_IMAGE)}" alt="${escapeHtml(recipe.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';" />
          <span class="category-label">${escapeHtml(recipe.category || "기타")}</span>
          ${isSharedView ? "" : `<div class="card-actions">
            <button class="card-action ${state.bookmarked ? "active" : ""}" type="button" data-card-action="bookmark" aria-label="북마크 ${state.bookmarked ? "해제" : "등록"}" title="북마크">${state.bookmarked ? "★" : "☆"}</button>
            <button class="card-action ${state.in_basket ? "active basket" : ""}" type="button" data-card-action="basket" aria-label="바구니 ${state.in_basket ? "제거" : "담기"}" title="바구니">${state.in_basket ? "✓" : "＋"}</button>
          </div>`}
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(recipe.name)}</h3>
          <div class="card-meta">
            <span>${recipe.time ? `◷ ${escapeHtml(recipe.time)}` : "나만의 레시피"}</span>
            <span class="cook-count">🍽 ${cookCount}회</span>
          </div>
        </div>
      </article>`;
  }).join("");
}

function renderIngredientFilter() {
  const chips = document.querySelector("#ingredient-chips");
  chips.innerHTML = getIngredientOptions().map(([key, name]) => `
    <button type="button" class="ingredient-chip${selectedIngredients.has(key) ? " active" : ""}" data-ingredient="${escapeHtml(key)}" aria-pressed="${selectedIngredients.has(key)}">
      ${escapeHtml(name)}
    </button>`).join("");
}

function renderBasketCount() {
  const countValue = recipes.filter((recipe) => getPersonalState(recipe.id).in_basket).length;
  document.querySelector("#basket-count").textContent = String(countValue);
  document.querySelector("#basket-count-heading").textContent = String(countValue);
}

function renderBasketPage() {
  const basketRecipes = recipes.filter((recipe) => getPersonalState(recipe.id).in_basket);
  const basketContainer = document.querySelector("#basket-recipes");
  basketContainer.innerHTML = basketRecipes.length
    ? basketRecipes.map((recipe) => `
      <article class="basket-recipe" data-id="${escapeHtml(recipe.id)}">
        <img src="${escapeHtml(recipe.image || FALLBACK_IMAGE)}" alt="" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';" />
        <div><h3>${escapeHtml(recipe.name)}</h3><p>${escapeHtml(recipe.time || recipe.category || "나만의 레시피")}</p></div>
        <button type="button" class="icon-button" data-basket-remove="${escapeHtml(recipe.id)}" aria-label="바구니에서 제거">×</button>
      </article>`).join("")
    : `<div class="empty-state"><div class="empty-emoji">🧺</div><h3>바구니가 비어 있어요</h3><p>레시피 카드의 ＋ 버튼으로 요리를 담아보세요.</p></div>`;

  const shoppingContainer = document.querySelector("#shopping-items");
  const shopping = buildShoppingList();
  shoppingContainer.innerHTML = shopping.length
    ? shopping.map((item) => `
      <label class="shopping-item">
        <input type="checkbox" data-shopping-key="${escapeHtml(item.key)}" ${shoppingChecks[item.key] ? "checked" : ""} />
        <span>${escapeHtml(item.name)}</span>
      </label>`).join("")
    : `<p class="shopping-empty">바구니에 담긴 레시피의 재료가 여기에 표시돼요.</p>`;
}

function render() {
  renderFilters();
  renderIngredientFilter();
  renderRecipes();
  renderBasketCount();
  renderBasketPage();
}

function openCreateForm() {
  if (cloudEnabled && !currentUser) {
    setStatus("레시피를 저장하려면 먼저 로그인해 주세요.", true);
    showAuthDialog();
    return;
  }

  recipeForm.reset();
  document.querySelector("#recipe-id").value = "";
  document.querySelector("#form-title").textContent = "레시피 추가하기";
  formDialog.showModal();
  document.querySelector("#recipe-name").focus();
}

function openEditForm(recipe) {
  recipeForm.reset();
  document.querySelector("#recipe-id").value = recipe.id;
  document.querySelector("#form-title").textContent = "레시피 수정하기";
  document.querySelector("#recipe-name").value = recipe.name;
  document.querySelector("#recipe-category").value = recipe.category || "기타";
  document.querySelector("#recipe-time").value = recipe.time || "";
  document.querySelector("#recipe-image").value = recipe.image || "";
  document.querySelector("#recipe-ingredients").value = recipe.ingredients || "";
  document.querySelector("#recipe-steps").value = recipe.steps || "";
  detailDialog.close();
  formDialog.showModal();
}

function openDetails(recipe, readOnly = false) {
  const state = getPersonalState(recipe.id);
  const logs = getCookingLogs(recipe.id);
  const recent = logs[0] ? formatCookDate(logs[0].cooked_at) : "아직 기록 없음";
  const canManageShare = cloudEnabled && currentUser && !readOnly;
  const actionButtons = readOnly ? "" : `
    <button class="button ${state.bookmarked ? "button-dark" : "button-light"}" type="button" data-action="bookmark">${state.bookmarked ? "★ 북마크됨" : "☆ 북마크"}</button>
    <button class="button ${state.in_basket ? "button-dark" : "button-light"}" type="button" data-action="basket">${state.in_basket ? "✓ 바구니 담김" : "＋ 바구니 담기"}</button>
    ${canManageShare ? `<button class="button button-light" type="button" data-action="share">${recipe.share_token ? "공유 중지" : "링크 공유"}</button>` : ""}
    ${readOnly ? "" : `<button class="button button-light" type="button" data-action="delete">삭제</button>`}
    ${readOnly ? "" : `<button class="button button-dark" type="button" data-action="edit">수정하기 <span aria-hidden="true">↗</span></button>`}
  `;

  const logRows = logs.map((log) => `
    <div class="cook-log-row" data-log-id="${escapeHtml(log.id)}">
      <div class="cook-log-content">
        <div class="cook-log-display">
          <strong>${escapeHtml(formatCookDate(log.cooked_at))}</strong>${log.note ? `<p>${escapeHtml(log.note)}</p>` : ""}
        </div>
        ${readOnly ? "" : `<div class="cook-log-editor" hidden>
          <label>조리 날짜와 시간<input type="datetime-local" data-log-date value="${escapeHtml(toLocalDateTimeInput(log.cooked_at))}" /></label>
          <label>후기<textarea rows="2" data-log-note>${escapeHtml(log.note)}</textarea></label>
          <div class="cook-log-actions">
            <button type="button" data-action="save-log-edit" data-log-id="${escapeHtml(log.id)}">저장</button>
            <button type="button" data-action="cancel-log-edit">취소</button>
          </div>
        </div>`}
      </div>
      ${readOnly ? "" : `<div class="cook-log-actions cook-log-row-actions">
        <button type="button" data-action="edit-log" data-log-id="${escapeHtml(log.id)}">수정</button>
        <button type="button" data-action="delete-log" data-log-id="${escapeHtml(log.id)}">삭제</button>
      </div>`}
    </div>`).join("");

  detail.innerHTML = `
    <img class="detail-image" src="${escapeHtml(recipe.image || FALLBACK_IMAGE)}" alt="${escapeHtml(recipe.name)}"
      onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';" />
    <div class="detail-content">
      <div class="detail-top">
        <div><p class="eyebrow">${escapeHtml(recipe.category || "기타")}</p><h2>${escapeHtml(recipe.name)}</h2></div>
        <button class="icon-button" type="button" data-action="close" aria-label="닫기">×</button>
      </div>
      <p class="detail-meta">${recipe.time ? `◷ ${escapeHtml(recipe.time)}` : "나만의 레시피"}</p>
      <section class="detail-section"><h3>준비 재료</h3><p>${escapeHtml(recipe.ingredients || "아직 적어둔 재료가 없어요.")}</p></section>
      <section class="detail-section"><h3>만드는 법</h3><p>${escapeHtml(recipe.steps || "아직 적어둔 방법이 없어요.")}</p></section>

      ${readOnly ? "" : `
      <section class="detail-section personal-memo">
        <h3>나만의 메모</h3>
        <textarea id="memo-text" rows="4" placeholder="재료 대체, 양념 비율, 조리 후기를 자유롭게 적어보세요.">${escapeHtml(state.memo)}</textarea>
        <button class="button button-dark save-memo" type="button" data-action="save-memo">메모 저장</button>
      </section>

      <section class="detail-section cook-section">
        <div class="cook-summary"><div><h3>조리 기록</h3><p>누적 <strong>${logs.length}회</strong> · 최근 <strong>${escapeHtml(recent)}</strong></p></div>
          ${logs.length ? `<button class="button button-light" type="button" data-action="cancel-last">최근 기록 취소</button>` : ""}
        </div>
        <div class="cook-actions">
          <button class="button button-dark" type="button" data-action="cook-today">해먹었어요</button>
          <button class="button button-light" type="button" data-action="show-cook-form">과거 기록 추가</button>
        </div>
        ${state.in_basket ? `<label class="basket-remove-option"><input id="remove-from-basket" type="checkbox" checked /> 조리 후 바구니에서 제거</label>` : ""}
        <div class="cook-form" id="cook-form" hidden>
          <label>조리 날짜와 시간<input id="cooked-at" type="datetime-local" value="${escapeHtml(toLocalDateTimeInput())}" /></label>
          <label>간단한 후기<textarea id="cooked-note" rows="3" placeholder="선택 사항"></textarea></label>
          <button class="button button-dark" type="button" data-action="save-cook">기록 저장</button>
        </div>
        <div class="cook-log-list">${logRows || `<p class="shopping-empty">아직 조리 기록이 없어요.</p>`}</div>
      </section>`}

      <div class="detail-actions" data-id="${escapeHtml(recipe.id)}">${actionButtons}</div>
    </div>`;
  detailDialog.showModal();
}

function mapDatabaseRecipe(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    time: row.time,
    image: row.image,
    ingredients: row.ingredients,
    steps: row.steps,
    share_token: row.share_token,
    created_at: row.created_at,
  };
}

function mapRecipeToDatabase(recipe) {
  return {
    ...recipe,
    user_id: currentUser.id,
  };
}

async function loadSharedRecipe() {
  const { data, error } = await supabaseClient.rpc("get_shared_recipe", {
    p_share_token: shareToken,
  });

  if (error) throw error;
  const sharedRecipe = data?.[0];
  if (!sharedRecipe) {
    recipes = [];
    render();
    setStatus("공유 링크가 만료되었거나 레시피가 비공개로 전환됐어요.", true);
    return;
  }

  const recipe = mapDatabaseRecipe(sharedRecipe);
  recipes = [recipe];
  render();
  openDetails(recipe, true);
  setStatus("레시피 공유 링크로 보고 있어요.");
}

async function loadCloudRecipes() {
  const { data, error } = await supabaseClient
    .from("recipes")
    .select("id, name, category, time, image, ingredients, steps, share_token, created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  if (data.length === 0) {
    const savedLocally = localStorage.getItem(STORAGE_KEY);
    if (savedLocally !== null) {
      const localRecipes = loadLocalRecipes();
      const { error: importError } = await supabaseClient
        .from("recipes")
        .upsert(localRecipes.map(mapRecipeToDatabase), { onConflict: "id" });
      if (importError) throw importError;

      const { data: imported, error: reloadError } = await supabaseClient
        .from("recipes")
        .select("id, name, category, time, image, ingredients, steps, share_token, created_at")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false });
      if (reloadError) throw reloadError;
      recipes = imported.map(mapDatabaseRecipe);
      setStatus("이 기기에 저장돼 있던 레시피를 클라우드로 가져왔어요.");
      return;
    }
  }

  recipes = data.map(mapDatabaseRecipe);
}

async function loadPersonalCloudData() {
  if (!cloudEnabled || !currentUser) return;

  const [{ data: states, error: stateError }, { data: logs, error: logError }, { data: checks, error: checkError }] = await Promise.all([
    supabaseClient.from("recipe_personal_states").select("recipe_id, bookmarked, in_basket, memo").eq("user_id", currentUser.id),
    supabaseClient.from("cooking_logs").select("id, recipe_id, cooked_at, note").eq("user_id", currentUser.id),
    supabaseClient.from("shopping_checks").select("ingredient_key, checked").eq("user_id", currentUser.id),
  ]);
  if (stateError) throw stateError;
  if (logError) throw logError;
  if (checkError) throw checkError;

  personalStates = Object.fromEntries((states || []).map((state) => [state.recipe_id, {
    bookmarked: Boolean(state.bookmarked), in_basket: Boolean(state.in_basket), memo: state.memo || "",
  }]));
  cookingLogs = (logs || []).map((log) => ({
    id: log.id, recipe_id: log.recipe_id, cooked_at: log.cooked_at, note: log.note || "",
  }));
  shoppingChecks = Object.fromEntries((checks || []).map((check) => [check.ingredient_key, Boolean(check.checked)]));
  savePersonalData();
}

async function syncSession(session) {
  currentUser = session?.user || null;
  updateAccountUi();

  if (isSharedView) {
    await loadSharedRecipe();
    return;
  }

  if (!currentUser) {
    recipes = cloudEnabled ? [] : loadLocalRecipes();
    render();
    if (cloudEnabled) {
      setStatus("로그인하면 이 계정의 레시피를 모든 기기에서 사용할 수 있어요.");
    }
    return;
  }

  setStatus("클라우드 레시피를 불러오는 중이에요.");
  await loadCloudRecipes();
  await loadPersonalCloudData();
  render();
  setStatus(`${currentUser.email} 계정으로 동기화 중이에요.`);
}

function getImageStoragePath(imageUrl) {
  if (!imageUrl) return null;

  try {
    const url = new URL(imageUrl);
    const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
    const markerIndex = url.pathname.indexOf(marker);
    return markerIndex === -1
      ? null
      : decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

async function uploadImage(file) {
  if (!file) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("JPG, PNG, WebP 형식의 이미지만 업로드할 수 있어요.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("이미지는 8MB 이하로 선택해 주세요.");
  }

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${currentUser.id}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabaseClient.storage.from(IMAGE_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabaseClient.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

async function removeStoredImage(imageUrl) {
  const path = getImageStoragePath(imageUrl);
  if (!path) return;
  const { error } = await supabaseClient.storage.from(IMAGE_BUCKET).remove([path]);
  if (error) throw error;
}

async function persistPersonalState(recipeId) {
  savePersonalData();
  if (!cloudEnabled || !currentUser) return;
  const state = getPersonalState(recipeId);
  const { error } = await supabaseClient.from("recipe_personal_states").upsert({
    recipe_id: recipeId,
    user_id: currentUser.id,
    bookmarked: state.bookmarked,
    in_basket: state.in_basket,
    memo: state.memo,
  }, { onConflict: "user_id,recipe_id" });
  if (error) throw error;
}

async function persistPersonalStates(recipeIds) {
  savePersonalData();
  if (!cloudEnabled || !currentUser || recipeIds.length === 0) return;

  const rows = recipeIds.map((recipeId) => ({
    recipe_id: recipeId,
    user_id: currentUser.id,
    ...getPersonalState(recipeId),
  }));
  const { error } = await supabaseClient
    .from("recipe_personal_states")
    .upsert(rows, { onConflict: "user_id,recipe_id" });
  if (error) throw error;
}

async function persistCookingLog(log, operation = "upsert") {
  savePersonalData();
  if (!cloudEnabled || !currentUser) return;
  if (operation === "delete") {
    const { error } = await supabaseClient.from("cooking_logs").delete().eq("id", log.id).eq("user_id", currentUser.id);
    if (error) throw error;
  } else {
    const { error } = await supabaseClient.from("cooking_logs").upsert({
      id: log.id,
      recipe_id: log.recipe_id,
      user_id: currentUser.id,
      cooked_at: log.cooked_at,
      note: log.note,
    }, { onConflict: "id" });
    if (error) throw error;
  }
}

async function addCookingLog(recipe, cookedAt, note, removeFromBasket) {
  const log = {
    id: crypto.randomUUID(),
    recipe_id: recipe.id,
    cooked_at: cookedAt.toISOString(),
    note,
  };
  cookingLogs.push(log);

  try {
    await persistCookingLog(log);
  } catch (error) {
    cookingLogs = cookingLogs.filter((item) => item.id !== log.id);
    savePersonalData();
    throw error;
  }

  if (removeFromBasket && getPersonalState(recipe.id).in_basket) {
    const previousState = { ...getPersonalState(recipe.id) };
    personalStates[recipe.id] = { ...previousState, in_basket: false };
    try {
      await persistPersonalState(recipe.id);
    } catch (error) {
      personalStates[recipe.id] = previousState;
      savePersonalData();
      throw new Error(`조리 기록은 저장했지만 바구니에서 제거하지 못했어요: ${error.message}`);
    }
  }
}

async function persistShoppingCheck(key) {
  savePersonalData();
  if (!cloudEnabled || !currentUser) return;
  const { error } = await supabaseClient.from("shopping_checks").upsert({
    ingredient_key: key,
    user_id: currentUser.id,
    checked: Boolean(shoppingChecks[key]),
  }, { onConflict: "user_id,ingredient_key" });
  if (error) throw error;
}

async function toggleRecipeShare(recipe) {
  const nextToken = recipe.share_token || crypto.randomUUID();
  const { data, error } = await supabaseClient
    .from("recipes")
    .update({ share_token: recipe.share_token ? null : nextToken })
    .eq("id", recipe.id)
    .eq("user_id", currentUser.id)
    .select("share_token")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("레시피 공유 설정을 저장하지 못했어요.");

  const updatedRecipe = { ...recipe, share_token: data.share_token };
  recipes = recipes.map((item) => (item.id === recipe.id ? updatedRecipe : item));

  if (data.share_token) {
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("share", data.share_token);
    try {
      await navigator.clipboard.writeText(url.toString());
      setStatus("공유 링크를 복사했어요. 링크를 받은 사람은 로그인 없이 볼 수 있어요.");
    } catch {
      window.prompt("이 링크를 복사해 공유하세요. 링크를 받은 사람은 로그인 없이 볼 수 있어요.", url.toString());
    }
  } else {
    const url = new URL(window.location.href);
    if (url.searchParams.get("share") === recipe.share_token) {
      url.searchParams.delete("share");
      window.history.replaceState({}, "", url);
    }
    setStatus("공유를 중지했어요. 기존 공유 링크는 더 이상 열리지 않습니다.");
  }

  openDetails(updatedRecipe);
}

document.querySelector("#open-form").addEventListener("click", openCreateForm);
document.querySelector("#auth-open").addEventListener("click", showAuthDialog);
document.querySelector("#close-auth").addEventListener("click", () => authDialog.close());
document.querySelector("#close-form").addEventListener("click", () => formDialog.close());
document.querySelector("#cancel-form").addEventListener("click", () => formDialog.close());

document.querySelector("#auth-mode-toggle").addEventListener("click", () => {
  authMode = authMode === "sign-in" ? "sign-up" : "sign-in";
  authTitle.textContent = authMode === "sign-in" ? "로그인" : "회원가입";
  authSubmit.textContent = authMode === "sign-in" ? "로그인" : "가입하기";
  authModeToggle.textContent =
    authMode === "sign-in" ? "처음이신가요? 가입하기" : "이미 계정이 있나요? 로그인";
  document.querySelector("#auth-password").autocomplete =
    authMode === "sign-in" ? "current-password" : "new-password";
  authMessage.textContent = "";
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!authForm.reportValidity()) return;

  const email = document.querySelector("#auth-email").value.trim();
  const password = document.querySelector("#auth-password").value;
  authSubmit.disabled = true;
  authMessage.textContent = "처리 중이에요.";

  try {
    const result =
      authMode === "sign-in"
        ? await supabaseClient.auth.signInWithPassword({ email, password })
        : await supabaseClient.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin },
          });
    if (result.error) throw result.error;

    if (authMode === "sign-up" && !result.data.session) {
      authMessage.textContent = "가입 확인 이메일을 보냈어요. 이메일 인증 후 로그인해 주세요.";
      return;
    }

    authDialog.close();
    setStatus(authMode === "sign-up" ? "회원가입이 완료됐어요." : "로그인했어요.");
  } catch (error) {
    authMessage.textContent = error.message || "인증 중 문제가 발생했어요.";
  } finally {
    authSubmit.disabled = false;
  }
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    setStatus(`로그아웃하지 못했어요: ${error.message}`, true);
    return;
  }
  setStatus("로그아웃했어요.");
});

searchInput.addEventListener("input", (event) => {
  searchTerm = event.target.value.trim().toLocaleLowerCase("ko");
  renderRecipes();
});

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  render();
});

document.querySelector("#sort-select").addEventListener("change", (event) => {
  sortMode = event.target.value;
  renderRecipes();
});

document.querySelector("#bookmark-filter").addEventListener("click", (event) => {
  bookmarkOnly = !bookmarkOnly;
  event.currentTarget.classList.toggle("active", bookmarkOnly);
  event.currentTarget.setAttribute("aria-pressed", String(bookmarkOnly));
  renderRecipes();
});

document.querySelector("#basket-filter").addEventListener("click", (event) => {
  basketOnly = !basketOnly;
  event.currentTarget.classList.toggle("active", basketOnly);
  event.currentTarget.setAttribute("aria-pressed", String(basketOnly));
  renderRecipes();
});

document.querySelector("#ingredient-chips").addEventListener("click", (event) => {
  const chip = event.target.closest("[data-ingredient]");
  if (!chip) return;
  const key = chip.dataset.ingredient;
  selectedIngredients.has(key) ? selectedIngredients.delete(key) : selectedIngredients.add(key);
  renderIngredientFilter();
  renderRecipes();
});

document.querySelector(".ingredient-mode").addEventListener("click", (event) => {
  const button = event.target.closest("[data-ingredient-mode]");
  if (!button) return;
  ingredientMode = button.dataset.ingredientMode;
  document.querySelectorAll("[data-ingredient-mode]").forEach((item) => {
    const active = item === button;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  renderRecipes();
});

document.querySelector("#reset-filters").addEventListener("click", () => {
  activeCategory = "전체";
  searchTerm = "";
  sortMode = "newest";
  ingredientMode = "all";
  selectedIngredients.clear();
  bookmarkOnly = false;
  basketOnly = false;
  searchInput.value = "";
  document.querySelector("#sort-select").value = "newest";
  document.querySelector("#bookmark-filter").classList.remove("active");
  document.querySelector("#bookmark-filter").setAttribute("aria-pressed", "false");
  document.querySelector("#basket-filter").classList.remove("active");
  document.querySelector("#basket-filter").setAttribute("aria-pressed", "false");
  document.querySelectorAll("[data-ingredient-mode]").forEach((item) => {
    const active = item.dataset.ingredientMode === "all";
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  render();
  setStatus("필터를 초기화했어요.");
});

document.querySelector("#open-basket").addEventListener("click", () => {
  document.querySelector(".intro").hidden = true;
  document.querySelector(".recipe-section").hidden = true;
  document.querySelector("#basket-page").hidden = false;
  renderBasketPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelector("#close-basket").addEventListener("click", () => {
  document.querySelector(".intro").hidden = false;
  document.querySelector(".recipe-section").hidden = false;
  document.querySelector("#basket-page").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelector("#clear-basket").addEventListener("click", async () => {
  const recipeIds = recipes
    .filter((recipe) => getPersonalState(recipe.id).in_basket)
    .map((recipe) => recipe.id);
  if (recipeIds.length === 0) {
    setStatus("바구니가 이미 비어 있어요.");
    return;
  }

  const previousStates = new Map(recipeIds.map((recipeId) => [
    recipeId,
    { ...getPersonalState(recipeId) },
  ]));
  recipeIds.forEach((recipeId) => {
    personalStates[recipeId] = { ...getPersonalState(recipeId), in_basket: false };
  });

  try {
    await persistPersonalStates(recipeIds);
    render();
    setStatus("바구니를 모두 비웠어요.");
  } catch (error) {
    previousStates.forEach((state, recipeId) => {
      personalStates[recipeId] = state;
    });
    savePersonalData();
    render();
    setStatus(`바구니를 비우지 못했어요: ${error.message}`, true);
  }
});

document.querySelector("#basket-recipes").addEventListener("click", async (event) => {
  const removeButton = event.target.closest("[data-basket-remove]");
  if (!removeButton) return;
  const recipeId = removeButton.dataset.basketRemove;
  const state = getPersonalState(recipeId);
  state.in_basket = false;
  personalStates[recipeId] = state;
  try { await persistPersonalState(recipeId); render(); setStatus("바구니에서 제거했어요."); }
  catch (error) { setStatus(`바구니를 저장하지 못했어요: ${error.message}`, true); }
});

document.querySelector("#shopping-items").addEventListener("change", async (event) => {
  const checkbox = event.target.closest("[data-shopping-key]");
  if (!checkbox) return;
  shoppingChecks[checkbox.dataset.shoppingKey] = checkbox.checked;
  try { await persistShoppingCheck(checkbox.dataset.shoppingKey); }
  catch (error) { setStatus(`구매 체크를 저장하지 못했어요: ${error.message}`, true); }
});

document.querySelector("#clear-checks").addEventListener("click", async () => {
  shoppingChecks = {};
  savePersonalData();
  if (cloudEnabled && currentUser) {
    const keys = buildShoppingList().map((item) => item.key);
    for (const key of keys) {
      shoppingChecks[key] = false;
      try { await persistShoppingCheck(key); } catch (error) { setStatus(`체크를 해제하지 못했어요: ${error.message}`, true); return; }
    }
  }
  renderBasketPage();
  setStatus("장보기 체크를 해제했어요.");
});

grid.addEventListener("click", async (event) => {
  const cardAction = event.target.closest("[data-card-action]");
  const card = event.target.closest(".recipe-card");
  if (!card) return;
  const recipe = recipes.find((item) => item.id === card.dataset.id);
  if (!recipe) return;

  if (cardAction) {
    event.stopPropagation();
    const state = getPersonalState(recipe.id);
    if (cardAction.dataset.cardAction === "bookmark") state.bookmarked = !state.bookmarked;
    if (cardAction.dataset.cardAction === "basket") state.in_basket = !state.in_basket;
    personalStates[recipe.id] = state;
    try {
      await persistPersonalState(recipe.id);
      setStatus(cardAction.dataset.cardAction === "bookmark"
        ? (state.bookmarked ? "북마크에 등록했어요." : "북마크를 해제했어요.")
        : (state.in_basket ? "요리 바구니에 담았어요." : "바구니에서 제거했어요."));
    } catch (error) {
      setStatus(`상태를 저장하지 못했어요: ${error.message}`, true);
    }
    render();
    return;
  }
  openDetails(recipe, isSharedView);
});

grid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest(".recipe-card");
  if (!card || event.target !== card) return;
  event.preventDefault();
  const recipe = recipes.find((item) => item.id === card.dataset.id);
  if (recipe) openDetails(recipe, isSharedView);
});

detail.addEventListener("click", async (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;

  const recipeId = detail.querySelector(".detail-actions")?.dataset.id;
  const currentRecipe = recipes.find((recipe) => recipe.id === recipeId);
  if (action === "close") {
    detailDialog.close();
  } else if (action === "bookmark" && currentRecipe) {
    const state = getPersonalState(currentRecipe.id);
    state.bookmarked = !state.bookmarked;
    personalStates[currentRecipe.id] = state;
    try { await persistPersonalState(currentRecipe.id); setStatus(state.bookmarked ? "북마크에 등록했어요." : "북마크를 해제했어요."); }
    catch (error) { setStatus(`북마크를 저장하지 못했어요: ${error.message}`, true); }
    render(); openDetails(currentRecipe);
  } else if (action === "basket" && currentRecipe) {
    const state = getPersonalState(currentRecipe.id);
    state.in_basket = !state.in_basket;
    personalStates[currentRecipe.id] = state;
    try { await persistPersonalState(currentRecipe.id); setStatus(state.in_basket ? "요리 바구니에 담았어요." : "바구니에서 제거했어요."); }
    catch (error) { setStatus(`바구니를 저장하지 못했어요: ${error.message}`, true); }
    render(); openDetails(currentRecipe);
  } else if (action === "save-memo" && currentRecipe) {
    const state = getPersonalState(currentRecipe.id);
    state.memo = document.querySelector("#memo-text")?.value || "";
    personalStates[currentRecipe.id] = state;
    try { await persistPersonalState(currentRecipe.id); setStatus("개인 메모를 저장했어요."); }
    catch (error) { setStatus(`메모를 저장하지 못했어요: ${error.message}`, true); }
  } else if (action === "cook-today" && currentRecipe) {
    const removeFromBasket = document.querySelector("#remove-from-basket")?.checked || false;
    try {
      await addCookingLog(currentRecipe, new Date(), "", removeFromBasket);
      render();
      openDetails(currentRecipe);
      setStatus("오늘 조리 기록을 추가했어요.");
    } catch (error) {
      setStatus(`조리 기록을 저장하지 못했어요: ${error.message}`, true);
    }
  } else if (action === "show-cook-form") {
    document.querySelector("#cook-form").hidden = false;
  } else if (action === "save-cook" && currentRecipe) {
    const input = document.querySelector("#cooked-at");
    if (!input?.value) { setStatus("조리 날짜와 시간을 선택해 주세요.", true); return; }
    const cookedAt = new Date(input.value);
    if (Number.isNaN(cookedAt.getTime())) { setStatus("조리 날짜와 시간을 확인해 주세요.", true); return; }
    const note = document.querySelector("#cooked-note")?.value.trim() || "";
    const removeFromBasket = document.querySelector("#remove-from-basket")?.checked || false;
    try {
      await addCookingLog(currentRecipe, cookedAt, note, removeFromBasket);
      render(); openDetails(currentRecipe);
      setStatus("조리 기록을 추가했어요.");
    } catch (error) { setStatus(`조리 기록을 저장하지 못했어요: ${error.message}`, true); }
  } else if (action === "cancel-last" && currentRecipe) {
    const log = getCookingLogs(currentRecipe.id)[0];
    if (!log || !window.confirm("가장 최근 조리 기록을 취소할까요?")) return;
    cookingLogs = cookingLogs.filter((item) => item.id !== log.id);
    try { await persistCookingLog(log, "delete"); render(); openDetails(currentRecipe); setStatus("최근 조리 기록을 취소했어요."); }
    catch (error) {
      cookingLogs.push(log);
      savePersonalData();
      setStatus(`조리 기록을 취소하지 못했어요: ${error.message}`, true);
    }
  } else if (action === "edit-log") {
    const row = event.target.closest(".cook-log-row");
    if (!row) return;
    row.querySelector(".cook-log-display").hidden = true;
    row.querySelector(".cook-log-row-actions").hidden = true;
    row.querySelector(".cook-log-editor").hidden = false;
  } else if (action === "cancel-log-edit") {
    const row = event.target.closest(".cook-log-row");
    if (!row) return;
    row.querySelector(".cook-log-display").hidden = false;
    row.querySelector(".cook-log-row-actions").hidden = false;
    row.querySelector(".cook-log-editor").hidden = true;
  } else if (action === "save-log-edit") {
    const logId = event.target.dataset.logId;
    const log = cookingLogs.find((item) => item.id === logId);
    if (!log) return;
    const row = event.target.closest(".cook-log-row");
    const dateInput = row?.querySelector("[data-log-date]");
    if (!row || !dateInput?.value) {
      setStatus("조리 날짜와 시간을 입력해 주세요.", true);
      return;
    }
    const cookedAt = new Date(dateInput.value);
    if (Number.isNaN(cookedAt.getTime())) {
      setStatus("조리 날짜와 시간을 확인해 주세요.", true);
      return;
    }
    const previousLog = { ...log };
    log.cooked_at = cookedAt.toISOString();
    log.note = row.querySelector("[data-log-note]")?.value.trim() || "";
    try { await persistCookingLog(log); render(); openDetails(currentRecipe); setStatus("조리 기록을 수정했어요."); }
    catch (error) {
      Object.assign(log, previousLog);
      savePersonalData();
      setStatus(`조리 기록을 수정하지 못했어요: ${error.message}`, true);
    }
  } else if (action === "delete-log") {
    const logId = event.target.dataset.logId;
    const log = cookingLogs.find((item) => item.id === logId);
    if (!log || !window.confirm("이 조리 기록을 삭제할까요?")) return;
    cookingLogs = cookingLogs.filter((item) => item.id !== log.id);
    try { await persistCookingLog(log, "delete"); render(); openDetails(currentRecipe); setStatus("조리 기록을 삭제했어요."); }
    catch (error) {
      cookingLogs.push(log);
      savePersonalData();
      setStatus(`조리 기록을 삭제하지 못했어요: ${error.message}`, true);
    }
  } else if (action === "share" && currentRecipe && currentUser) {
    try {
      await toggleRecipeShare(currentRecipe);
    } catch (error) {
      setStatus(`공유 설정을 변경하지 못했어요: ${error.message}`, true);
    }
  } else if (action === "edit" && currentRecipe) {
    openEditForm(currentRecipe);
  } else if (action === "delete" && currentRecipe) {
    if (!window.confirm(`"${currentRecipe.name}" 레시피를 삭제할까요?`)) return;

    try {
      if (cloudEnabled) {
        const { error } = await supabaseClient
          .from("recipes")
          .delete()
          .eq("id", recipeId)
          .eq("user_id", currentUser.id);
        if (error) throw error;
        await supabaseClient.from("recipe_personal_states").delete().eq("recipe_id", recipeId).eq("user_id", currentUser.id);
        await supabaseClient.from("cooking_logs").delete().eq("recipe_id", recipeId).eq("user_id", currentUser.id);
        delete personalStates[recipeId];
        cookingLogs = cookingLogs.filter((log) => log.recipe_id !== recipeId);
        savePersonalData();
        recipes = recipes.filter((recipe) => recipe.id !== recipeId);
        detailDialog.close();
        render();
        try {
          await removeStoredImage(currentRecipe.image);
        } catch (imageError) {
          setStatus(`레시피는 삭제했지만 사진 파일은 정리하지 못했어요: ${imageError.message}`, true);
          return;
        }
      } else {
        recipes = recipes.filter((recipe) => recipe.id !== recipeId);
        delete personalStates[recipeId];
        cookingLogs = cookingLogs.filter((log) => log.recipe_id !== recipeId);
        saveLocalRecipes();
        savePersonalData();
      }

      if (!cloudEnabled) detailDialog.close();
      render();
      setStatus("레시피를 삭제했어요.");
    } catch (error) {
      setStatus(`삭제하지 못했어요: ${error.message}`, true);
    }
  }
});

detailDialog.addEventListener("click", (event) => {
  if (event.target === detailDialog) detailDialog.close();
});

recipeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!recipeForm.reportValidity()) return;
  if (cloudEnabled && !currentUser) {
    setStatus("레시피를 저장하려면 먼저 로그인해 주세요.", true);
    formDialog.close();
    showAuthDialog();
    return;
  }

  const submitButton = recipeForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  const id = document.querySelector("#recipe-id").value;
  const existingRecipe = recipes.find((recipe) => recipe.id === id);
  let uploadedImage = null;
  let recipeSaved = false;

  try {
    if (cloudEnabled) {
      uploadedImage = await uploadImage(imageFileInput.files[0]);
    }

    const imageUrl = document.querySelector("#recipe-image").value.trim();
    const recipe = {
      id: id || crypto.randomUUID(),
      name: document.querySelector("#recipe-name").value.trim(),
      category: document.querySelector("#recipe-category").value,
      time: document.querySelector("#recipe-time").value.trim(),
      image: uploadedImage?.url || imageUrl || existingRecipe?.image || FALLBACK_IMAGE,
      ingredients: document.querySelector("#recipe-ingredients").value.trim(),
      steps: document.querySelector("#recipe-steps").value.trim(),
      share_token: existingRecipe?.share_token || null,
    };

    if (cloudEnabled) {
      const { error } = await supabaseClient
        .from("recipes")
        .upsert(mapRecipeToDatabase(recipe), { onConflict: "id" });
      if (error) throw error;
      recipes = existingRecipe
        ? recipes.map((item) => (item.id === recipe.id ? recipe : item))
        : [recipe, ...recipes];
      recipeSaved = true;
      if (existingRecipe && existingRecipe.image !== recipe.image) {
        try {
          await removeStoredImage(existingRecipe.image);
        } catch (imageError) {
          console.error("이전 사진 파일을 정리하지 못했습니다.", imageError);
        }
      }
    } else {
      recipes = existingRecipe
        ? recipes.map((item) => (item.id === recipe.id ? recipe : item))
        : [recipe, ...recipes];
      saveLocalRecipes();
    }

    formDialog.close();
    activeCategory = "전체";
    render();
    setStatus("레시피를 저장했어요.");
  } catch (error) {
    if (uploadedImage && !recipeSaved) {
      const { error: cleanupError } = await supabaseClient.storage
        .from(IMAGE_BUCKET)
        .remove([uploadedImage.path]);
      if (cleanupError) console.error("업로드한 사진 정리에 실패했습니다.", cleanupError);
    }
    setStatus(`저장하지 못했어요: ${error.message}`, true);
  } finally {
    submitButton.disabled = false;
  }
});

formDialog.addEventListener("click", (event) => {
  if (event.target === formDialog) formDialog.close();
});

if (cloudEnabled) {
  updateAccountUi();
  setStatus("클라우드 연결을 확인하고 있어요.");
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    queueMicrotask(() => {
      syncSession(session).catch((error) => {
        setStatus(`클라우드 데이터를 불러오지 못했어요: ${error.message}`, true);
      });
    });
  });
  supabaseClient.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    return syncSession(data.session);
  }).catch((error) => {
    setStatus(`로그인 상태를 확인하지 못했어요: ${error.message}`, true);
  });
} else {
  updateAccountUi();
  setStatus("현재 이 브라우저에만 저장 중이에요. 여러 기기 동기화는 Supabase 설정 후 사용할 수 있어요.");
  render();
}

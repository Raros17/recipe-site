const STORAGE_KEY = "han-kki-note-recipes";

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
const recipeForm = document.querySelector("#recipe-form");
const detail = document.querySelector("#recipe-detail");

let recipes = loadRecipes();
let activeCategory = "전체";
let searchTerm = "";

function loadRecipes() {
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

function saveRecipes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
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
  const visibleRecipes = recipes.filter((recipe) => {
    const matchesCategory = activeCategory === "전체" || recipe.category === activeCategory;
    const matchesSearch = recipe.name.toLocaleLowerCase("ko").includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  count.textContent = String(recipes.length);

  if (visibleRecipes.length === 0) {
    const hasRecipes = recipes.length > 0;
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-emoji" aria-hidden="true">${hasRecipes ? "🔎" : "🍳"}</div>
        <h3>${hasRecipes ? "검색 결과가 없어요" : "아직 레시피가 없어요"}</h3>
        <p>${hasRecipes ? "다른 이름으로 검색해 보세요." : "나만의 요리를 한 장씩 기록해 보세요."}</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = visibleRecipes
    .map(
      (recipe) => `
        <article class="recipe-card" tabindex="0" role="button"
          aria-label="${escapeHtml(recipe.name)} 레시피 보기" data-id="${escapeHtml(recipe.id)}">
          <div class="card-image-wrap">
            <img class="card-image" src="${escapeHtml(recipe.image)}"
              alt="${escapeHtml(recipe.name)}" loading="lazy"
              onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=85';" />
            <span class="category-label">${escapeHtml(recipe.category || "기타")}</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">${escapeHtml(recipe.name)}</h3>
            <div class="card-meta">
              <span>${recipe.time ? `◷ ${escapeHtml(recipe.time)}` : "나만의 레시피"}</span>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </div>
          </div>
        </article>
      `,
    )
    .join("");
}

function render() {
  renderFilters();
  renderRecipes();
}

function openCreateForm() {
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

function openDetails(recipe) {
  detail.innerHTML = `
    <img class="detail-image" src="${escapeHtml(recipe.image)}" alt="${escapeHtml(recipe.name)}"
      onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=85';" />
    <div class="detail-content">
      <div class="detail-top">
        <div>
          <p class="eyebrow">${escapeHtml(recipe.category || "기타")}</p>
          <h2>${escapeHtml(recipe.name)}</h2>
        </div>
        <button class="icon-button" type="button" data-action="close" aria-label="닫기">×</button>
      </div>
      <p class="detail-meta">${recipe.time ? `◷ ${escapeHtml(recipe.time)}` : "나만의 레시피"}</p>
      <section class="detail-section">
        <h3>준비 재료</h3>
        <p>${escapeHtml(recipe.ingredients || "아직 적어둔 재료가 없어요.")}</p>
      </section>
      <section class="detail-section">
        <h3>만드는 법</h3>
        <p>${escapeHtml(recipe.steps || "아직 적어둔 방법이 없어요.")}</p>
      </section>
      <div class="detail-actions" data-id="${escapeHtml(recipe.id)}">
        <button class="button button-light" type="button" data-action="delete">삭제</button>
        <button class="button button-dark" type="button" data-action="edit">수정하기 <span aria-hidden="true">↗</span></button>
      </div>
    </div>
  `;
  detailDialog.showModal();
}

document.querySelector("#open-form").addEventListener("click", openCreateForm);
document.querySelector("#close-form").addEventListener("click", () => formDialog.close());
document.querySelector("#cancel-form").addEventListener("click", () => formDialog.close());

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

grid.addEventListener("click", (event) => {
  const card = event.target.closest(".recipe-card");
  if (!card) return;
  const recipe = recipes.find((item) => item.id === card.dataset.id);
  if (recipe) openDetails(recipe);
});

grid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest(".recipe-card");
  if (!card) return;
  event.preventDefault();
  const recipe = recipes.find((item) => item.id === card.dataset.id);
  if (recipe) openDetails(recipe);
});

detail.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;

  const recipeId = detail.querySelector(".detail-actions")?.dataset.id;
  const currentRecipe = recipes.find((recipe) => recipe.id === recipeId);
  if (action === "close") {
    detailDialog.close();
  } else if (action === "edit" && currentRecipe) {
    openEditForm(currentRecipe);
  } else if (action === "delete" && currentRecipe) {
    if (!window.confirm(`"${currentRecipe.name}" 레시피를 삭제할까요?`)) return;
    recipes = recipes.filter((recipe) => recipe.id !== recipeId);
    saveRecipes();
    detailDialog.close();
    render();
  }
});

detailDialog.addEventListener("click", (event) => {
  if (event.target === detailDialog) detailDialog.close();
});

recipeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!recipeForm.reportValidity()) return;

  const id = document.querySelector("#recipe-id").value;
  const existingRecipe = recipes.find((recipe) => recipe.id === id);
  const recipe = {
    id: id || crypto.randomUUID(),
    name: document.querySelector("#recipe-name").value.trim(),
    category: document.querySelector("#recipe-category").value,
    time: document.querySelector("#recipe-time").value.trim(),
    image:
      document.querySelector("#recipe-image").value.trim() ||
      "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=85",
    ingredients: document.querySelector("#recipe-ingredients").value.trim(),
    steps: document.querySelector("#recipe-steps").value.trim(),
  };

  if (existingRecipe) {
    recipes = recipes.map((item) => (item.id === id ? recipe : item));
  } else {
    recipes.unshift(recipe);
  }

  saveRecipes();
  formDialog.close();
  activeCategory = "전체";
  render();
});

render();

const auth = window.TechTermsAuth;
const adminShell = document.querySelector("#adminShell");
const termForm = document.querySelector("#termForm");
const termList = document.querySelector("#termList");
const termFormMessage = document.querySelector("#termFormMessage");
const usersTableBody = document.querySelector("#usersTableBody");
const moderationList = document.querySelector("#moderationList");

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function sanitize(value, maxLength = 600) {
  return String(value)
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .slice(0, maxLength)
    .trim();
}

function setMessage(message, isError = false) {
  termFormMessage.textContent = message;
  termFormMessage.className = `admin-message ${isError ? "error" : ""}`;
}

function termPayload() {
  const english = sanitize(document.querySelector("#termEnglish").value, 80);
  const oromo = sanitize(document.querySelector("#termOromo").value, 80);
  const amharic = sanitize(document.querySelector("#termAmharic").value, 80);
  const category = sanitize(document.querySelector("#termCategory").value, 80);
  const definition = {
    english: sanitize(document.querySelector("#definitionEnglish").value),
    oromo: sanitize(document.querySelector("#definitionOromo").value),
    amharic: sanitize(document.querySelector("#definitionAmharic").value)
  };
  const example = {
    english: sanitize(document.querySelector("#exampleEnglish").value),
    oromo: sanitize(document.querySelector("#exampleOromo").value),
    amharic: sanitize(document.querySelector("#exampleAmharic").value)
  };
  if (!english || !oromo || !amharic || !category ||
      !definition.english || !definition.oromo || !definition.amharic ||
      !example.english || !example.oromo || !example.amharic) {
    throw new Error("Complete all trilingual fields.");
  }
  const letter = english.charAt(0).toUpperCase();
  return {
    id: document.querySelector("#termId").value || `tt-${letter.toLowerCase()}-${Date.now()}`,
    letter,
    category,
    term: { english, oromo, amharic },
    definition,
    example
  };
}

function resetTermForm() {
  termForm.reset();
  document.querySelector("#termId").value = "";
  setMessage("");
}

async function loadOverview() {
  try {
    const [profiles, terms, searches, attempts] = await Promise.all([
      auth.apiRequest("profiles?select=id"),
      auth.apiRequest("dictionary_terms?select=id"),
      auth.apiRequest("search_events?select=term"),
      auth.apiRequest("quiz_activity?select=score")
    ]);
    document.querySelector("#userCount").textContent = profiles.length;
    document.querySelector("#termCount").textContent = terms.length;
    document.querySelector("#quizCount").textContent = attempts.length;

    const counts = new Map();
    searches.forEach(item => {
      const term = sanitize(item.term || "", 80);
      if (term) counts.set(term, (counts.get(term) || 0) + 1);
    });
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    document.querySelector("#mostSearched").textContent = ranked[0] ? ranked[0][0] : "—";
  } catch (error) {
    setMessage(error.message, true);
  }
}

async function loadDictionary() {
  try {
    const terms = await auth.apiRequest("dictionary_terms?select=*&order=letter.asc");
    termList.replaceChildren();
    terms.forEach(term => {
      const row = createElement("article", "term-row");
      const copy = createElement("div");
      copy.appendChild(createElement("strong", "", term.term.english));
      copy.appendChild(createElement("span", "", `${term.term.oromo} · ${term.term.amharic} · ${term.category}`));
      const actions = createElement("div", "term-row-actions");
      const edit = createElement("button", "", "Edit");
      edit.type = "button";
      edit.dataset.action = "edit";
      edit.dataset.id = term.id;
      const remove = createElement("button", "", "Delete");
      remove.type = "button";
      remove.dataset.action = "delete";
      remove.dataset.id = term.id;
      actions.append(edit, remove);
      row.append(copy, actions);
      row.dataset.term = JSON.stringify(term);
      termList.appendChild(row);
    });
  } catch (error) {
    setMessage(error.message, true);
  }
}

function populateTermForm(term) {
  document.querySelector("#termId").value = term.id;
  document.querySelector("#termEnglish").value = term.term.english;
  document.querySelector("#termOromo").value = term.term.oromo;
  document.querySelector("#termAmharic").value = term.term.amharic;
  document.querySelector("#termCategory").value = term.category;
  document.querySelector("#definitionEnglish").value = term.definition.english;
  document.querySelector("#definitionOromo").value = term.definition.oromo;
  document.querySelector("#definitionAmharic").value = term.definition.amharic;
  document.querySelector("#exampleEnglish").value = term.example.english;
  document.querySelector("#exampleOromo").value = term.example.oromo;
  document.querySelector("#exampleAmharic").value = term.example.amharic;
  termForm.scrollIntoView({ behavior: "smooth" });
}

termForm.addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const payload = termPayload();
    const existingId = document.querySelector("#termId").value;
    if (existingId) {
      await auth.apiRequest(`dictionary_terms?id=eq.${encodeURIComponent(existingId)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: payload
      });
    } else {
      await auth.apiRequest("dictionary_terms", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: payload
      });
    }
    resetTermForm();
    setMessage("Term saved.");
    await loadDictionary();
  } catch (error) {
    setMessage(error.message, true);
  }
});

document.querySelector("#resetTermForm").addEventListener("click", resetTermForm);

termList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest(".term-row");
  const term = JSON.parse(row.dataset.term);
  if (button.dataset.action === "edit") {
    populateTermForm(term);
  } else if (button.dataset.action === "delete" && window.confirm(`Delete ${term.term.english}?`)) {
    try {
      await auth.apiRequest(`dictionary_terms?id=eq.${encodeURIComponent(term.id)}`, {
        method: "DELETE",
        headers: { Prefer: "return=minimal" }
      });
      await loadDictionary();
    } catch (error) {
      setMessage(error.message, true);
    }
  }
});

async function loadUsers() {
  try {
    const users = await auth.apiRequest("profiles?select=id,email,role,active,created_at&order=created_at.desc");
    usersTableBody.replaceChildren();
    users.forEach(user => {
      const row = document.createElement("tr");
      const email = createElement("td", "", user.email || "");
      const date = createElement("td", "", new Date(user.created_at).toLocaleDateString());
      const status = createElement("td", "", user.active ? "Active" : "Suspended");
      const role = createElement("td", "", user.role);
      const actions = createElement("td");
      const toggle = createElement("button", "", user.active ? "Suspend" : "Restore");
      toggle.type = "button";
      toggle.dataset.action = "toggle";
      toggle.dataset.id = user.id;
      toggle.dataset.active = String(!user.active);
      const promote = createElement("button", "", user.role === "admin" ? "Make user" : "Make admin");
      promote.type = "button";
      promote.dataset.action = "role";
      promote.dataset.id = user.id;
      promote.dataset.role = user.role === "admin" ? "user" : "admin";
      actions.append(toggle, promote);
      row.append(email, date, status, role, actions);
      usersTableBody.appendChild(row);
    });
  } catch (error) {
    setMessage(error.message, true);
  }
}

usersTableBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const body = button.dataset.action === "toggle"
    ? { active: button.dataset.active === "true" }
    : { role: button.dataset.role };
  try {
    await auth.apiRequest(`profiles?id=eq.${encodeURIComponent(button.dataset.id)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body
    });
    await loadUsers();
  } catch (error) {
    setMessage(error.message, true);
  }
});

async function loadModeration() {
  try {
    const entries = await auth.apiRequest("pending_terms?select=*&status=eq.pending&order=created_at.desc");
    moderationList.replaceChildren();
    entries.forEach(entry => {
      const card = createElement("article", "moderation-card");
      const copy = createElement("div");
      copy.appendChild(createElement("strong", "", entry.term.english));
      copy.appendChild(createElement("span", "", `${entry.term.oromo} · ${entry.term.amharic} · ${entry.category}`));
      const actions = createElement("div", "moderation-actions");
      const approve = createElement("button", "", "Approve");
      approve.type = "button";
      approve.dataset.action = "approve";
      approve.dataset.id = entry.id;
      const reject = createElement("button", "", "Reject");
      reject.type = "button";
      reject.dataset.action = "reject";
      reject.dataset.id = entry.id;
      actions.append(approve, reject);
      card.append(copy, actions);
      moderationList.appendChild(card);
    });
  } catch (error) {
    setMessage(error.message, true);
  }
}

moderationList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  try {
    if (button.dataset.action === "approve") {
      await auth.apiRequest("rpc/approve_pending_term", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: { p_pending_id: button.dataset.id }
      });
    } else {
      await auth.apiRequest(`pending_terms?id=eq.${encodeURIComponent(button.dataset.id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: { status: "rejected" }
      });
    }
    await loadModeration();
  } catch (error) {
    setMessage(error.message, true);
  }
});

document.querySelectorAll("[data-admin-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-tab]").forEach(tab => tab.classList.toggle("active", tab === button));
    ["overview", "dictionary", "users", "moderation"].forEach(panel => {
      document.querySelector(`#${panel}Panel`).hidden = panel !== button.dataset.adminTab;
    });
    if (button.dataset.adminTab === "dictionary") loadDictionary();
    if (button.dataset.adminTab === "users") loadUsers();
    if (button.dataset.adminTab === "moderation") loadModeration();
  });
});

async function initialize() {
  await auth.initialize({
    onAuthenticated: async (session, profile) => {
      if (profile.role !== "admin") {
        window.location.replace("index.html");
        return;
      }
      adminShell.hidden = false;
      await loadOverview();
    },
    onUnauthenticated: () => {
      adminShell.hidden = true;
    }
  });
}

initialize();

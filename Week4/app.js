// ---------- Storage helpers ----------
const load = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const save = (key, value) => {
  localStorage.setItem(key, value);
};

const getUsers = () => {
  try {
    return JSON.parse(load("users")) ?? [];
  } catch {
    return [];
  }
};

const getCurrentUser = () =>
  getUsers().find((u) => u.email === load("currentUser"));

// ---------- Loading screen (every load and reload) ----------
setTimeout(() => {
  document.querySelector("#loader").classList.add("done");
}, 2000);

// ---------- Screens ----------
const views = document.querySelectorAll(".view");
const regForm = document.querySelector("#regForm");
const logForm = document.querySelector("#logForm");
const regMsg = document.querySelector("#regMsg");
const logMsg = document.querySelector("#logMsg");
const hello = document.querySelector("#welcomeText");

const show = (name) => {
  views.forEach((v) => {
    v.classList.toggle("hidden", v.id !== `view-${name}`);
  });
};

const updateHeader = (user) => {
  document.querySelectorAll(".guest-only").forEach((el) => {
    el.classList.toggle("hidden", Boolean(user));
  });
  document.querySelectorAll(".user-only").forEach((el) => {
    el.classList.toggle("hidden", !user);
  });
};

// The address ending (#login, #register, ...) decides which screen shows
const route = () => {
  const page = location.hash.slice(1);
  const user = getCurrentUser();
  updateHeader(user);

  if (page === "welcome" && !user) {
    location.hash = "login";
  } else if ((page === "login" || page === "register") && user) {
    location.hash = "welcome";
  } else if (["login", "register", "welcome"].includes(page)) {
    if (user) hello.textContent = `Welcome, ${user.name}!`;
    show(page);
    window.scrollTo({ top: 0, behavior: "instant" });
  } else {
    show("home");
    document.getElementById(page)?.scrollIntoView();
  }
};

window.addEventListener("hashchange", () => {
  regMsg.textContent = "";
  logMsg.textContent = "";
  logMsg.classList.remove("success");
  regForm.reset();
  logForm.reset();
  route();
});

// ---------- Register ----------
regForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = regForm.elements;
  try {
    const name = f.namedItem("name").value.trim();
    const email = f.email.value.trim().toLowerCase();
    if (!name) throw new Error("Enter your name");
    if (f.password.value.length < 8)
      throw new Error("Password too short");
    if (f.password.value !== f.confirm.value)
      throw new Error("Passwords do not match");
    if (getUsers().some((u) => u.email === email))
      throw new Error("Email already used");

    const users = [...getUsers(), { name, email, password: f.password.value }];
    save("users", JSON.stringify(users));
    regForm.reset();

    // Show the message after the login screen opens
    window.addEventListener("hashchange", () => {
      logMsg.textContent = "Account created. You can now log in.";
      logMsg.classList.add("success");
    }, { once: true });
    location.hash = "login";
  } catch (error) {
    regMsg.textContent = error.message;
  }
});

// ---------- Log in ----------
logForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = logForm.elements;
  const email = f.email.value.trim().toLowerCase();
  const user = getUsers().find((u) => u.email === email);

  logMsg.classList.remove("success");
  if (user && user.password === f.password.value) {
    try {
      save("currentUser", user.email);
      logForm.reset();
      location.hash = "welcome";
    } catch {
      logMsg.textContent = "Your browser blocked saving the login";
    }
  } else {
    logMsg.textContent = "Wrong email or password";
  }
});

// ---------- Log out ----------
document.querySelectorAll(".logout").forEach((button) => {
  button.addEventListener("click", () => {
    try {
      localStorage.removeItem("currentUser");
    } catch {}
    if (location.hash === "#login") route();
    else location.hash = "login";
  });
});

// ---------- Dark / Light theme ----------
const root = document.documentElement;
const toggle = document.querySelector("#themeToggle");

const setTheme = (name) => {
  root.dataset.theme = name;
  toggle.textContent = name === "dark" ? "Light" : "Dark";
};

const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
setTheme(load("theme") ?? (systemDark ? "dark" : "light"));

toggle.addEventListener("click", () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  try {
    save("theme", root.dataset.theme);
  } catch {}
});

// ---------- Sidebar menu (phones and tablets) ----------
const sidebar = document.querySelector("#sidebar");
const overlay = document.querySelector("#overlay");
const menuButton = document.querySelector("#menuButton");

const setMenu = (open) => {
  sidebar.classList.toggle("open", open);
  overlay.classList.toggle("hidden", !open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};

menuButton.addEventListener("click", () => {
  setMenu(!sidebar.classList.contains("open"));
});
overlay.addEventListener("click", () => setMenu(false));
sidebar.addEventListener("click", (e) => {
  if (e.target.closest("a, .logout")) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});
window.addEventListener("hashchange", () => setMenu(false));

// ---------- Notices: draw, search and filter ----------
const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const searchStatus = document.querySelector("#searchStatus");
const noticeList = document.querySelector("#noticeList");
const categoryFilters = document.querySelector("#categoryFilters");
const noNotices = document.querySelector("#noNotices");
const noDeadlines = document.querySelector("#noDeadlines");
const deadlineTable = document.querySelector("#deadlines table");

const filters = { query: "", category: "all" };

// Redraw the notice cards and the deadline rows for the current filters
const render = () => {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = filterNotices(notices, filters);
  noticeList.innerHTML = shown.map(renderNotice).join("");
  noNotices.classList.toggle("hidden", shown.length > 0);

  let deadlines = 0;
  document.querySelectorAll("#deadlines tbody tr").forEach((row) => {
    const text = row.textContent.toLowerCase();
    const ok = words.every((w) => text.includes(w));
    row.classList.toggle("hidden", !ok);
    if (ok) deadlines++;
  });
  noDeadlines.classList.toggle("hidden", deadlines > 0);
  deadlineTable.classList.toggle("hidden", deadlines === 0);

  const filtering = words.length > 0 || filters.category !== "all";
  const n = shown.length;
  searchStatus.textContent = filtering
    ? `${n} notice${n === 1 ? "" : "s"}, ${deadlines} deadline${deadlines === 1 ? "" : "s"} found`
    : "";

  return { notices: n, deadlines };
};

searchInput.addEventListener("input", () => {
  filters.query = searchInput.value;
  render();
});

categoryFilters.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  filters.category = chip.dataset.category;
  categoryFilters.querySelectorAll(".chip").forEach((c) => {
    c.setAttribute("aria-pressed", String(c === chip));
  });
  render();
});

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  filters.query = searchInput.value;
  const { notices: found, deadlines } = render();
  setMenu(false);

  // Go to the home screen and scroll to the first part with results
  const target = found === 0 && deadlines > 0 ? "deadlines" : "notices";
  if (document.querySelector("#view-home").classList.contains("hidden")) {
    location.hash = target;
  } else {
    document.getElementById(target).scrollIntoView();
  }
});

// ---------- Post a notice (saved in localStorage) ----------
const noticeForm = document.querySelector("#noticeForm");
const postMsg = document.querySelector("#postMsg");

const today = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

noticeForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = noticeForm.elements;
  const title = f.title.value.trim();
  const text = f.message.value.trim();
  postMsg.classList.remove("success");

  if (!title || !text) {
    postMsg.textContent = "Enter a title and a message";
    return;
  }

  notices.push({
    id: Date.now(),
    title,
    date: f.date.value || today(),
    category: f.category.value,
    text,
  });
  const saved = saveNotices(notices);

  noticeForm.reset();
  searchInput.value = "";
  filters.query = "";
  filters.category = "all";
  categoryFilters.querySelectorAll(".chip").forEach((c) => {
    c.setAttribute("aria-pressed", String(c.dataset.category === "all"));
  });
  render();

  postMsg.classList.add("success");
  postMsg.textContent = saved
    ? "Notice posted and saved in this browser."
    : "Notice posted, but your browser blocked saving. It will be gone after a refresh.";
});

document.querySelector("#resetNotices").addEventListener("click", () => {
  resetNotices(notices);
  render();
});

render();
route();

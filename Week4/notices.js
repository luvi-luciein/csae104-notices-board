// notices.js - notice data and the functions that draw and filter it.
// Loaded before app.js, so app.js can use everything defined here.

// The notices shown the first time (and after "Reset notices")
const defaultNotices = [
  {
    id: 1,
    title: "Library hours extended",
    date: "2026-10-12",
    category: "Academic",
    text: "The library stays open until 9 PM during midterm week.",
    image: "notice-library.svg",
    alt: "Library shelves, an open book and a reading lamp",
  },
  {
    id: 2,
    title: "Enrollment schedule announced",
    date: "2026-10-15",
    category: "Announcements",
    text: "Students are advised to check the official enrollment schedule for the upcoming semester.",
    image: "notice-enrollment.svg",
    alt: "A calendar with one date checked",
  },
  {
    id: 3,
    title: "Computer Laboratory Maintenance",
    date: "2026-10-18",
    category: "Facilities",
    text: "The computer laboratory will undergo scheduled maintenance. Students are advised to use the alternative laboratory facilities.",
    image: "notice-computer-lab.svg",
    alt: "Computers under maintenance",
  },
  // Sample notice: edit or delete it. It matches the programming contest deadline below.
  {
    id: 4,
    title: "Programming contest registration",
    date: "2026-10-20",
    category: "Student Activities",
    text: "Registration for the programming contest closes on 25 January.",
  },
];

// ---------- Saving in localStorage ----------
// localStorage stores only strings, so the list is turned into text with
// JSON.stringify when saving and back into an array with JSON.parse when loading.
const NOTICES_KEY = "notices";

const isNotice = (n) =>
  Boolean(n) &&
  typeof n.title === "string" &&
  typeof n.text === "string" &&
  typeof n.category === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(n.date);

const loadNotices = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(NOTICES_KEY));
    if (Array.isArray(saved) && saved.every(isNotice)) return saved;
  } catch {
    // Nothing saved yet, damaged text, or storage blocked: use the defaults
  }
  return defaultNotices.map((n) => ({ ...n }));
};

// Returns false when the browser blocks saving
const saveNotices = (list) => {
  try {
    localStorage.setItem(NOTICES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

const resetNotices = (list) => {
  try {
    localStorage.removeItem(NOTICES_KEY);
  } catch {
    // Storage blocked: nothing to remove
  }
  list.splice(0, list.length, ...defaultNotices.map((n) => ({ ...n })));
};

// The list the page uses: saved notices if there are any
const notices = loadNotices();

// "2026-10-12" -> "12 October 2026"
const formatNoticeDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

// One notice object -> the HTML for its card
const renderNotice = ({ title, date, category, text, image, alt }) => `
  <article class="notice ${category.toLowerCase().replace(/\s+/g, "-")}">
    ${image ? `<img src="${image}" alt="${escapeHtml(alt ?? "")}" width="640" height="360">` : ""}
    <h3>${escapeHtml(title)}</h3>
    <p class="meta">
      <time datetime="${date}">${formatNoticeDate(date)}</time>
      <span class="tag">${escapeHtml(category)}</span>
    </p>
    <p>${escapeHtml(text)}</p>
  </article>`;

// Keep the notices in the chosen category where every typed word appears
const filterNotices = (list, { query = "", category = "all" } = {}) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((notice) => {
    const haystack = [
      notice.title,
      notice.text,
      notice.category,
      formatNoticeDate(notice.date),
    ]
      .join(" ")
      .toLowerCase();
    return (
      (category === "all" || notice.category === category) &&
      words.every((word) => haystack.includes(word))
    );
  });
};

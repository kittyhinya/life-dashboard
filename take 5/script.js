// ============ Config ============
const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // matches r="96" in the SVG ring
const DEFAULT_USER_NAME = "User";
const USER_NAME_KEY = "lifeDashboard.userName";

// ============ Greeting + Clock ============
const greetingPrefixEl = document.getElementById("greeting-prefix");
const userNameEl = document.getElementById("user-name");
const editNameBtn = document.getElementById("edit-name-btn");
const clockTimeEl = document.getElementById("clock-time");
const clockDateEl = document.getElementById("clock-date");

function timeOfDayGreeting(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function loadUserName() {
  return localStorage.getItem(USER_NAME_KEY) || DEFAULT_USER_NAME;
}

function saveUserName(name) {
  localStorage.setItem(USER_NAME_KEY, name);
}

// Load the saved name once on startup
userNameEl.textContent = loadUserName();

function updateClock() {
  const now = new Date();

  // Only refresh the time-of-day part every tick so we never clobber
  // the name while the user is editing it.
  greetingPrefixEl.textContent = timeOfDayGreeting(now.getHours());

  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  clockTimeEl.textContent = `${String(hours).padStart(2, "0")}:${minutes} ${ampm}`;

  clockDateEl.textContent = now.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

updateClock();
setInterval(updateClock, 1000);

function placeCursorAtEndOfName(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

function startEditingName() {
  userNameEl.setAttribute("contenteditable", "true");
  userNameEl.focus();
  placeCursorAtEndOfName(userNameEl);
}

function finishEditingName() {
  userNameEl.setAttribute("contenteditable", "false");
  const newName = userNameEl.textContent.trim();
  const finalName = newName || DEFAULT_USER_NAME;
  userNameEl.textContent = finalName;
  saveUserName(finalName);
}

editNameBtn.addEventListener("click", () => {
  const isEditing = userNameEl.getAttribute("contenteditable") === "true";
  if (isEditing) {
    finishEditingName();
  } else {
    startEditingName();
  }
});

userNameEl.addEventListener("blur", finishEditingName);

userNameEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    userNameEl.blur();
  }
});

// ============ Dark Mode Toggle ============
const THEME_KEY = "lifeDashboard.theme";
const themeToggleBtn = document.getElementById("theme-toggle");
const themeToggleIcon = document.getElementById("theme-toggle-icon");
const THEME_TOGGLE_LIGHT_SRC = "theme-toggle-light.png";
const THEME_TOGGLE_DARK_SRC = "theme-toggle-dark.png";

function loadTheme() {
  return localStorage.getItem(THEME_KEY) || "light";
}

function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  themeToggleBtn.setAttribute("aria-pressed", String(isDark));
  themeToggleIcon.src = isDark ? THEME_TOGGLE_DARK_SRC : THEME_TOGGLE_LIGHT_SRC;
}

applyTheme(loadTheme());

themeToggleBtn.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark-mode") ? "light" : "dark";
  applyTheme(nextTheme);
  saveTheme(nextTheme);
});

// ============ Heart-click sprites (capybara for light mode, cat for dark mode) ============
function setupHeartClickSprite(buttonEl, imgEl, defaultSrc, heartSrc, displayMs = 900) {
  let animating = false;
  let revertTimeout = null;

  buttonEl.addEventListener("click", () => {
    if (animating) return;
    animating = true;

    imgEl.src = heartSrc;
    imgEl.classList.add("bump");

    clearTimeout(revertTimeout);
    revertTimeout = setTimeout(() => {
      imgEl.src = defaultSrc;
      imgEl.classList.remove("bump");
      animating = false;
    }, displayMs);
  });
}

setupHeartClickSprite(
  document.getElementById("heart-capybara"),
  document.getElementById("heart-capybara-img"),
  "capy-tub.png",
  "capy-tub-heart.png"
);

setupHeartClickSprite(
  document.getElementById("cat-heart"),
  document.getElementById("cat-heart-img"),
  "meow.png",
  "meow-heart.png"
);

// ============ Focus Timer ============
const timerDisplay = document.getElementById("timer-display");
const ringProgress = document.getElementById("ring-progress");
const startBtn = document.getElementById("start-timer");
const stopBtn = document.getElementById("stop-timer");
const resetBtn = document.getElementById("reset-timer");
const sunCapybara = document.getElementById("sun-capybara");
const yarnCat = document.getElementById("yarn-cat");
const durationInput = document.getElementById("duration-input");
const durationMinusBtn = document.getElementById("duration-minus");
const durationPlusBtn = document.getElementById("duration-plus");

const DURATION_KEY = "lifeDashboard.pomodoroMinutes";
const DEFAULT_MINUTES = 25;
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;

ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;

function loadDurationMinutes() {
  const stored = parseInt(localStorage.getItem(DURATION_KEY), 10);
  if (Number.isFinite(stored) && stored >= MIN_MINUTES && stored <= MAX_MINUTES) {
    return stored;
  }
  return DEFAULT_MINUTES;
}

function saveDurationMinutes(minutes) {
  localStorage.setItem(DURATION_KEY, String(minutes));
}

let pomodoroMinutes = loadDurationMinutes();
let pomodoroSeconds = pomodoroMinutes * 60;
let secondsLeft = pomodoroSeconds;
let timerInterval = null;

durationInput.value = pomodoroMinutes;

function formatTime(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(secondsLeft);
  const progress = secondsLeft / pomodoroSeconds;
  ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
}

function clampMinutes(minutes) {
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, minutes));
}

function applyDurationMinutes(minutes) {
  pomodoroMinutes = clampMinutes(minutes);
  pomodoroSeconds = pomodoroMinutes * 60;
  durationInput.value = pomodoroMinutes;
  saveDurationMinutes(pomodoroMinutes);

  // Only reflect the new length immediately if the timer isn't mid-countdown
  if (!timerInterval) {
    secondsLeft = pomodoroSeconds;
    updateTimerDisplay();
  }
}

durationInput.addEventListener("change", () => {
  const parsed = parseInt(durationInput.value, 10);
  applyDurationMinutes(Number.isFinite(parsed) ? parsed : DEFAULT_MINUTES);
});

durationMinusBtn.addEventListener("click", () => {
  applyDurationMinutes(pomodoroMinutes - 1);
});

durationPlusBtn.addEventListener("click", () => {
  applyDurationMinutes(pomodoroMinutes + 1);
});

function setDurationControlsDisabled(disabled) {
  durationInput.disabled = disabled;
  durationMinusBtn.disabled = disabled;
  durationPlusBtn.disabled = disabled;
}

function playMascotAnimation() {
  // Swapping the src restarts each GIF from its first frame and loops it.
  // Both mascots are kept in sync so whichever theme is active shows the
  // right animation without any extra bookkeeping.
  sunCapybara.src = "capys-sun.gif";
  yarnCat.src = "yarn-cat.gif";
}

function stopMascotAnimation() {
  sunCapybara.src = "capys-sun-static.png";
  yarnCat.src = "yarn-cat-static.png";
}

function startTimer() {
  if (timerInterval) return; // already running
  if (secondsLeft <= 0) secondsLeft = pomodoroSeconds;

  playMascotAnimation();
  startBtn.disabled = true;
  setDurationControlsDisabled(true);

  timerInterval = setInterval(() => {
    secondsLeft--;
    updateTimerDisplay();

    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      startBtn.disabled = false;
      setDurationControlsDisabled(false);
      stopMascotAnimation();
      timerDisplay.textContent = "Time's up!";
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  startBtn.disabled = false;
  setDurationControlsDisabled(false);
  stopMascotAnimation();
}

function resetTimer() {
  stopTimer();
  secondsLeft = pomodoroSeconds;
  updateTimerDisplay();
}

startBtn.addEventListener("click", startTimer);
stopBtn.addEventListener("click", stopTimer);
resetBtn.addEventListener("click", resetTimer);

updateTimerDisplay();

// ============ To-Do List ============
const taskInput = document.getElementById("task-input");
const addTaskBtn = document.getElementById("add-task");
const taskList = document.getElementById("task-list");
const taskEmpty = document.getElementById("task-empty");

const TASKS_KEY = "lifeDashboard.tasks";

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(TASKS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function iconTrash() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"></path><path d="M9 7V4h6v3"></path><path d="M6 7l1 13h10l1-13"></path></svg>`;
}

function iconPencil() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>`;
}

function renderTasks() {
  const tasks = loadTasks();
  taskList.innerHTML = "";

  tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = task.completed ? "completed" : "";
    li.dataset.id = task.id;

    li.innerHTML = `
      <input type="checkbox" class="task-checkbox" ${task.completed ? "checked" : ""}>
      <span class="task-text" contenteditable="false">${escapeHtml(task.text)}</span>
      <button class="icon-btn edit" aria-label="Edit task">${iconPencil()}</button>
      <button class="icon-btn delete" aria-label="Delete task">${iconTrash()}</button>
    `;

    taskList.appendChild(li);
  });

  taskEmpty.classList.toggle("hidden", tasks.length > 0);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const tasks = loadTasks();
  tasks.push({ id: Date.now().toString(), text, completed: false });
  saveTasks(tasks);
  taskInput.value = "";
  renderTasks();
}

addTaskBtn.addEventListener("click", addTask);
taskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addTask();
});

taskList.addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const id = li.dataset.id;
  const tasks = loadTasks();
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  if (e.target.classList.contains("task-checkbox")) {
    task.completed = e.target.checked;
    saveTasks(tasks);
    li.classList.toggle("completed", task.completed);
  }

  if (e.target.closest(".delete")) {
    saveTasks(tasks.filter((t) => t.id !== id));
    renderTasks();
  }

  if (e.target.closest(".edit")) {
    const span = li.querySelector(".task-text");
    const isEditing = span.getAttribute("contenteditable") === "true";

    if (!isEditing) {
      span.setAttribute("contenteditable", "true");
      span.focus();
      placeCursorAtEnd(span);
    } else {
      finishEditing(span, task, tasks);
    }
  }
});

taskList.addEventListener(
  "blur",
  (e) => {
    if (!e.target.classList || !e.target.classList.contains("task-text")) return;
    const li = e.target.closest("li");
    const id = li.dataset.id;
    const tasks = loadTasks();
    const task = tasks.find((t) => t.id === id);
    if (task) finishEditing(e.target, task, tasks);
  },
  true
);

function finishEditing(span, task, tasks) {
  span.setAttribute("contenteditable", "false");
  const newText = span.textContent.trim();
  task.text = newText || task.text;
  span.textContent = task.text;
  saveTasks(tasks);
}

function placeCursorAtEnd(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

renderTasks();

// ============ Quick Links ============
const linkInput = document.getElementById("link-input");
const linkNameInput = document.getElementById("link-name");
const addLinkBtn = document.getElementById("add-link");
const linkContainer = document.getElementById("link-container");

const LINKS_KEY = "lifeDashboard.links";

const DEFAULT_LINKS = [
  { name: "GitHub", url: "https://github.com" },
  { name: "TryHackMe", url: "https://tryhackme.com" },
  { name: "Hack The Box", url: "https://www.hackthebox.com" },
  { name: "Cambridge IGCSE", url: "https://www.cambridgeinternational.org" },
  { name: "Linux Journey", url: "https://linuxjourney.com" },
];

function loadLinks() {
  try {
    const stored = localStorage.getItem(LINKS_KEY);
    if (stored === null) {
      saveLinks(DEFAULT_LINKS);
      return DEFAULT_LINKS;
    }
    return JSON.parse(stored) || [];
  } catch {
    return [];
  }
}

function saveLinks(links) {
  localStorage.setItem(LINKS_KEY, JSON.stringify(links));
}

function normalizeUrl(url) {
  if (!/^https?:\/\//i.test(url)) return `https://${url}`;
  return url;
}

function faviconFor(url) {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;
  } catch {
    return "";
  }
}

function renderLinks() {
  const links = loadLinks();
  linkContainer.innerHTML = "";

  links.forEach((link, index) => {
    const row = document.createElement("div");
    row.className = "link-row";
    row.dataset.index = index;

    row.innerHTML = `
      <img class="link-favicon" src="${faviconFor(link.url)}" alt="" onerror="this.style.visibility='hidden'">
      <div class="link-info">
        <span class="link-name">${escapeHtml(link.name)}</span>
        <span class="link-url">${escapeHtml(link.url)}</span>
      </div>
      <button class="icon-btn delete" aria-label="Delete link">${iconTrash()}</button>
    `;

    linkContainer.appendChild(row);
  });
}

function addLink() {
  const rawUrl = linkInput.value.trim();
  const name = linkNameInput.value.trim();
  if (!rawUrl || !name) return;

  const url = normalizeUrl(rawUrl);
  const links = loadLinks();
  links.push({ name, url });
  saveLinks(links);

  linkInput.value = "";
  linkNameInput.value = "";
  renderLinks();
}

addLinkBtn.addEventListener("click", addLink);
[linkInput, linkNameInput].forEach((input) => {
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addLink();
  });
});

linkContainer.addEventListener("click", (e) => {
  const row = e.target.closest(".link-row");
  if (!row) return;
  const index = Number(row.dataset.index);
  const links = loadLinks();

  if (e.target.closest(".delete")) {
    links.splice(index, 1);
    saveLinks(links);
    renderLinks();
    return;
  }

  const link = links[index];
  if (link) window.open(link.url, "_blank", "noopener");
});

renderLinks();

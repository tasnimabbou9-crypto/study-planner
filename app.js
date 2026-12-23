const STORAGE_KEY = "study-planner.tasks";

const taskDialog = document.querySelector("#taskDialog");
const taskForm = document.querySelector("#taskForm");
const taskList = document.querySelector("#taskList");
const todayLabel = document.querySelector("#todayLabel");
const taskCount = document.querySelector("#taskCount");
const completedCount = document.querySelector("#completedCount");
const minutesCount = document.querySelector("#minutesCount");

let tasks = loadTasks();

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function renderTasks(filter = "today") {
  const visibleTasks = filter === "homework"
    ? tasks.filter((task) => task.subject)
    : tasks;

  taskCount.textContent = visibleTasks.length;
  completedCount.textContent = visibleTasks.filter((task) => task.completed).length;
  minutesCount.textContent = visibleTasks
    .filter((task) => task.completed)
    .reduce((total, task) => total + task.minutes, 0);

  if (!visibleTasks.length) {
    taskList.innerHTML = '<div class="empty-state">No tasks yet. Add your first task!</div>';
    return;
  }

  taskList.innerHTML = visibleTasks.map((task) => `
    <article class="task-item ${task.completed ? "completed" : ""}">
      <input class="task-check" type="checkbox" data-action="toggle" data-id="${task.id}" ${task.completed ? "checked" : ""} aria-label="Mark ${escapeHtml(task.name)} complete">
      <div class="task-copy">
        <span class="task-name">${escapeHtml(task.name)}</span>
        <span class="task-meta">${escapeHtml(task.subject || "General")} · ${task.minutes} min</span>
      </div>
      <button class="delete-button" type="button" data-action="delete" data-id="${task.id}" aria-label="Delete ${escapeHtml(task.name)}">×</button>
    </article>
  `).join("");
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#taskName").value.trim();
  const subject = document.querySelector("#taskSubject").value.trim();
  const minutes = Number(document.querySelector("#taskMinutes").value);

  if (!name) return;

  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name,
    subject,
    minutes,
    completed: false,
  });

  saveTasks();
  taskForm.reset();
  taskDialog.close();
  renderTasks(document.querySelector(".nav-item.active").dataset.view);
});

document.querySelector("#openTaskButton").addEventListener("click", () => taskDialog.showModal());
document.querySelector("#closeTaskButton").addEventListener("click", () => taskDialog.close());

taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest("[data-action='toggle']");
  if (!checkbox) return;

  const task = tasks.find((item) => item.id === checkbox.dataset.id);
  if (!task) return;

  task.completed = checkbox.checked;
  saveTasks();
  renderTasks(document.querySelector(".nav-item.active").dataset.view);
});

taskList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='delete']");
  if (!button) return;

  tasks = tasks.filter((item) => item.id !== button.dataset.id);
  saveTasks();
  renderTasks(document.querySelector(".nav-item.active").dataset.view);
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    renderTasks(button.dataset.view);
  });
});

const themeButton = document.querySelector("#themeButton");
const savedTheme = localStorage.getItem("study-planner.theme");
if (savedTheme === "dark") document.documentElement.classList.add("dark");
themeButton.textContent = document.documentElement.classList.contains("dark") ? "☀" : "☾";

themeButton.addEventListener("click", () => {
  document.documentElement.classList.toggle("dark");
  const isDark = document.documentElement.classList.contains("dark");
  localStorage.setItem("study-planner.theme", isDark ? "dark" : "light");
  themeButton.textContent = isDark ? "☀" : "☾";
});

todayLabel.textContent = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "short",
  day: "numeric",
}).format(new Date());

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}

renderTasks();

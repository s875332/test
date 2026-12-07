const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const message = document.querySelector("#form-message");
const list = document.querySelector("#task-list");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");
const emptyState = document.querySelector("#empty-state");

const tasks = [];
let nextTaskId = 1;

function updateSummary() {
  totalCount.textContent = String(tasks.length);
  remainingCount.textContent = String(tasks.filter((task) => !task.completed).length);
  emptyState.hidden = tasks.length > 0;
}

function renderTasks() {
  list.replaceChildren();

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.completed) {
      item.classList.add("is-complete");
    }

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const toggleButton = document.createElement("button");
    toggleButton.className = "task-action";
    toggleButton.type = "button";
    toggleButton.textContent = task.completed ? "恢復未完成" : "標記完成";
    toggleButton.setAttribute(
      "aria-label",
      `${task.completed ? "恢復未完成" : "標記完成"}：${task.text}`
    );
    toggleButton.addEventListener("click", () => {
      task.completed = !task.completed;
      renderTasks();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "task-action delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.addEventListener("click", () => {
      const taskIndex = tasks.findIndex((entry) => entry.id === task.id);
      if (taskIndex !== -1) {
        tasks.splice(taskIndex, 1);
        renderTasks();
      }
    });

    item.append(text, toggleButton, deleteButton);
    list.append(item);
  });

  updateSummary();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();

  if (!text) {
    message.textContent = "請輸入待辦事項內容。";
    input.focus();
    return;
  }

  tasks.push({
    id: nextTaskId,
    text,
    completed: false
  });
  nextTaskId += 1;
  input.value = "";
  message.textContent = "";
  renderTasks();
  input.focus();
});

input.addEventListener("input", () => {
  if (input.value.trim()) {
    message.textContent = "";
  }
});

renderTasks();

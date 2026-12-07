const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const message = document.querySelector("#form-message");
const list = document.querySelector("#task-list");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");
const emptyState = document.querySelector("#empty-state");
const focusTaskSelect = document.querySelector("#focus-task");
const testModeCheckbox = document.querySelector("#test-mode");
const focusTarget = document.querySelector("#focus-target");
const timerDisplay = document.querySelector("#timer-display");
const timerStatusText = document.querySelector("#timer-status");
const startButton = document.querySelector("#timer-start");
const pauseButton = document.querySelector("#timer-pause");
const resumeButton = document.querySelector("#timer-resume");
const resetButton = document.querySelector("#timer-reset");

const tasks = [];
let nextTaskId = 1;
const DEFAULT_DURATION_MS = 25 * 60 * 1000;
const TEST_DURATION_MS = 10 * 1000;
let testMode = false;
let selectedFocusTaskId = null;
let timerTaskId = null;
let timerStatus = "idle";
let remainingMs = DEFAULT_DURATION_MS;
let deadline = null;
let intervalId = null;

function isTimerLocked() {
  return timerStatus === "running" || timerStatus === "paused";
}

function isTaskLocked(taskId) {
  return isTimerLocked() && timerTaskId === taskId;
}

function selectedDurationMs() {
  return testMode ? TEST_DURATION_MS : DEFAULT_DURATION_MS;
}

function clearTimerInterval() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function formatTime(milliseconds) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderTimer() {
  timerDisplay.textContent = formatTime(remainingMs);
  focusTaskSelect.disabled = isTimerLocked();
  testModeCheckbox.checked = testMode;
  testModeCheckbox.disabled = isTimerLocked();

  const selectedTask = tasks.find((task) => task.id === selectedFocusTaskId);
  focusTarget.textContent = selectedTask
    ? `目前目標：${selectedTask.text}`
    : "尚未選擇專注目標";

  if (timerStatus === "running") {
    timerStatusText.textContent = "專注中，請保持節奏。";
  } else if (timerStatus === "paused") {
    timerStatusText.textContent = "已暫停，可繼續或重設。";
  } else if (timerStatus === "completed") {
    timerStatusText.textContent = "專注完成！本次番茄鐘已結束。";
  } else {
    timerStatusText.textContent = selectedTask
      ? "準備就緒，開始專注吧。"
      : "請先選擇一項未完成的待辦事項。";
  }

  startButton.hidden = timerStatus !== "idle";
  startButton.disabled =
    timerStatus !== "idle" ||
    !tasks.some((task) => task.id === selectedFocusTaskId && !task.completed);
  pauseButton.hidden = timerStatus !== "running";
  resumeButton.hidden = timerStatus !== "paused";
  resetButton.disabled = timerStatus === "idle" && remainingMs === selectedDurationMs();
}

function updateFocusTaskOptions() {
  const availableTasks = tasks.filter((task) => !task.completed);
  if (
    selectedFocusTaskId !== null &&
    !availableTasks.some((task) => task.id === selectedFocusTaskId)
  ) {
    selectedFocusTaskId = null;
  }

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "請選擇未完成事項";
  focusTaskSelect.replaceChildren(placeholder);

  availableTasks.forEach((task) => {
    const option = document.createElement("option");
    option.value = String(task.id);
    option.textContent = task.text;
    focusTaskSelect.append(option);
  });

  focusTaskSelect.value =
    selectedFocusTaskId === null ? "" : String(selectedFocusTaskId);
}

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
    toggleButton.disabled = isTaskLocked(task.id);
    toggleButton.addEventListener("click", () => {
      if (isTaskLocked(task.id)) {
        return;
      }
      task.completed = !task.completed;
      renderTasks();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "task-action delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.disabled = isTaskLocked(task.id);
    deleteButton.addEventListener("click", () => {
      if (isTaskLocked(task.id)) {
        return;
      }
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
  updateFocusTaskOptions();
  renderTimer();
}

function completeTimer() {
  clearTimerInterval();
  deadline = null;
  remainingMs = 0;
  timerStatus = "completed";
  timerTaskId = null;
  renderTasks();
}

function updateCountdown() {
  if (timerStatus !== "running" || deadline === null) {
    return;
  }

  remainingMs = Math.max(0, deadline - Date.now());
  if (remainingMs === 0) {
    completeTimer();
    return;
  }

  renderTimer();
}

function startCountdown() {
  if (intervalId !== null) {
    return;
  }

  deadline = Date.now() + remainingMs;
  intervalId = setInterval(updateCountdown, 200);
  updateCountdown();
}

function resetTimer() {
  clearTimerInterval();
  deadline = null;
  timerTaskId = null;
  timerStatus = "idle";
  remainingMs = selectedDurationMs();
  renderTasks();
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

focusTaskSelect.addEventListener("change", () => {
  if (isTimerLocked()) {
    focusTaskSelect.value =
      selectedFocusTaskId === null ? "" : String(selectedFocusTaskId);
    return;
  }

  selectedFocusTaskId = focusTaskSelect.value
    ? Number(focusTaskSelect.value)
    : null;
  resetTimer();
});

testModeCheckbox.addEventListener("change", () => {
  if (isTimerLocked()) {
    testModeCheckbox.checked = testMode;
    return;
  }

  testMode = testModeCheckbox.checked;
  resetTimer();
});

startButton.addEventListener("click", () => {
  if (
    timerStatus !== "idle" ||
    intervalId !== null ||
    !tasks.some((task) => task.id === selectedFocusTaskId && !task.completed)
  ) {
    return;
  }

  timerTaskId = selectedFocusTaskId;
  timerStatus = "running";
  renderTasks();
  startCountdown();
});

pauseButton.addEventListener("click", () => {
  if (timerStatus !== "running") {
    return;
  }

  updateCountdown();
  if (timerStatus !== "running") {
    return;
  }

  clearTimerInterval();
  deadline = null;
  timerStatus = "paused";
  renderTasks();
});

resumeButton.addEventListener("click", () => {
  if (timerStatus !== "paused" || intervalId !== null) {
    return;
  }

  timerStatus = "running";
  renderTasks();
  startCountdown();
});

resetButton.addEventListener("click", resetTimer);

input.addEventListener("input", () => {
  if (input.value.trim()) {
    message.textContent = "";
  }
});

renderTimer();
renderTasks();

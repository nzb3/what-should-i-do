(function () {
  "use strict";

  const taskInput = document.getElementById("taskInput");
  const priorityInput = document.getElementById("priorityInput");
  const addBtn = document.getElementById("addBtn");
  const taskList = document.getElementById("taskList");
  const wheel = document.getElementById("wheel");
  const spinBtn = document.getElementById("spinBtn");
  const resultBox = document.getElementById("resultBox");
  const resultText = document.getElementById("resultText");
  const wheelSection = document.getElementById("wheelSection");
  const showWheelBtn = document.getElementById("showWheelBtn");
  const backToTasksBtn = document.getElementById("backToTasksBtn");
  const spinLimitMsgLaunch = document.getElementById("spinLimitMsgLaunch");

  let tasks = [];
  const STORAGE_KEY = "what-should-i-do-tasks";
  const LAST_SPIN_DATE_KEY = "what-should-i-do-last-spin";
  const SPIN_SOUND_KEY = "what-should-i-do-spin-sound";

  const SEGMENT_COLORS = [
    "#e94560",
    "#0f3460",
    "#00ff88",
    "#ffd700",
    "#9b59b6",
    "#3498db",
    "#e74c3c",
    "#2ecc71",
  ];

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) tasks = JSON.parse(raw);
      else tasks = [];
    } catch (_) {
      tasks = [];
    }
    renderTaskList();
    updateSpinButton();
    drawWheel();
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function renderTaskList() {
    taskList.innerHTML = "";
    tasks.forEach(function (task, index) {
      const li = document.createElement("li");
      li.className = "task-item";
      li.innerHTML =
        '<div class="priority-control">' +
        '<button type="button" class="priority-btn" data-index="' +
        index +
        '" data-dir="-1">−</button>' +
        '<span class="priority">' +
        task.priority +
        "</span>" +
        '<button type="button" class="priority-btn" data-index="' +
        index +
        '" data-dir="1">+</button>' +
        "</div>" +
        '<span class="label">' +
        escapeHtml(task.label) +
        "</span>" +
        '<button type="button" class="del-btn" data-index="' +
        index +
        '">DEL</button>';
      taskList.appendChild(li);
    });
    taskList.querySelectorAll(".priority-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const i = parseInt(this.getAttribute("data-index"), 10);
        const dir = parseInt(this.getAttribute("data-dir"), 10);
        const task = tasks[i];
        if (!task) return;
        task.priority = Math.max(1, Math.min(5, task.priority + dir));
        saveTasks();
        loadTasks();
      });
    });
    taskList.querySelectorAll(".del-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const i = parseInt(this.getAttribute("data-index"), 10);
        tasks.splice(i, 1);
        saveTasks();
        loadTasks();
      });
    });
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function addTask() {
    const label = (taskInput.value || "").trim();
    if (!label) return;
    const priority = Math.max(1, Math.min(5, parseInt(priorityInput.value, 10) || 3));
    tasks.push({ label: label.slice(0, 24), priority: priority });
    taskInput.value = "";
    priorityInput.value = "3";
    saveTasks();
    loadTasks();
    taskInput.focus();
  }

  addBtn.addEventListener("click", addTask);
  taskInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") addTask();
  });

  function getTodayDateString() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function hasSpunToday() {
    const last = localStorage.getItem(LAST_SPIN_DATE_KEY);
    return last === getTodayDateString();
  }

  function saveLastSpinDate() {
    localStorage.setItem(LAST_SPIN_DATE_KEY, getTodayDateString());
  }

  function updateSpinButton() {
    const limitReached = hasSpunToday();
    const tooFewTasks = tasks.length < 2;
    spinBtn.disabled = limitReached || tooFewTasks;
    const spinLimitMsg = document.getElementById("spinLimitMsg");
    if (spinLimitMsg) {
      if (limitReached && !tooFewTasks) {
        spinLimitMsg.textContent = "1 spin per day. come back tomorrow!";
        spinLimitMsg.classList.remove("hidden");
      } else {
        spinLimitMsg.classList.add("hidden");
      }
    }
    if (showWheelBtn) {
      showWheelBtn.disabled = tooFewTasks;
    }
    if (spinLimitMsgLaunch) {
      if (limitReached && !tooFewTasks) {
        spinLimitMsgLaunch.textContent = "1 spin per day. come back tomorrow!";
        spinLimitMsgLaunch.classList.remove("hidden");
      } else {
        spinLimitMsgLaunch.classList.add("hidden");
      }
    }
  }

  function isMobileWheelOverlay() {
    return window.matchMedia("(max-width: 700px)").matches;
  }

  if (showWheelBtn) {
    showWheelBtn.addEventListener("click", function () {
      if (!isMobileWheelOverlay() || !wheelSection) return;
      wheelSection.classList.add("is-open");
    });
  }

  if (backToTasksBtn && wheelSection) {
    backToTasksBtn.addEventListener("click", function () {
      wheelSection.classList.remove("is-open");
    });
  }

  const ctx = wheel.getContext("2d");
  const WHEEL_SIZE = 440;
  const centerX = WHEEL_SIZE / 2;
  const centerY = WHEEL_SIZE / 2;
  const radius = WHEEL_SIZE / 2 - 8;
  const centerCircleR = 33;

  function drawWheel() {
    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);
    if (tasks.length === 0) {
      ctx.fillStyle = "#16213e";
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e94560";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = "#eaeaea";
      ctx.font = "10px 'Press Start 2P'";
      ctx.textAlign = "center";
      ctx.fillText("ADD TASKS", centerX, centerY - 6);
      ctx.fillText("BELOW", centerX, centerY + 12);
      return;
    }

    const totalWeight = tasks.reduce(function (sum, t) {
      return sum + t.priority;
    }, 0);
    let startAngle = -Math.PI / 2;

    tasks.forEach(function (task, i) {
      const sliceAngle = (2 * Math.PI * task.priority) / totalWeight;
      const endAngle = startAngle + sliceAngle;
      const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1a1a2e";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((startAngle + endAngle) / 2);
      ctx.fillStyle = "#1a1a2e";
      ctx.font = "8px 'Press Start 2P'";
      ctx.textAlign = "center";
      const text = task.label.length > 12 ? task.label.slice(0, 10) + ".." : task.label;
      ctx.fillText(text.toUpperCase(), radius * 0.6, 4);
      ctx.restore();
      startAngle = endAngle;
    });

    ctx.fillStyle = "#16213e";
    ctx.beginPath();
    ctx.arc(centerX, centerY, centerCircleR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  let currentRotation = 0;
  let isSpinning = false;

  function playTick(pitch) {
    try {
      const audioContext = window.__wheelAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      window.__wheelAudioContext = audioContext;
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.type = "square";
      osc.frequency.setValueAtTime(pitch, audioContext.currentTime);
      gain.gain.setValueAtTime(0.08, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.06);
      osc.start(audioContext.currentTime);
      osc.stop(audioContext.currentTime + 0.06);
    } catch (_) {}
  }

  const SPIN_SOUND_PATH = "sounds/lets-go-gambling.mp3";
  const GAMBLING_VOLUME = 0.4;

  function getSpinSoundPref() {
    const v = localStorage.getItem(SPIN_SOUND_KEY);
    return v === "gambling" ? "gambling" : "clicks";
  }

  function setSpinSoundPref(value) {
    localStorage.setItem(SPIN_SOUND_KEY, value === "gambling" ? "gambling" : "clicks");
  }

  function playSpinSound() {
    try {
      const audio = new Audio(SPIN_SOUND_PATH);
      audio.volume = GAMBLING_VOLUME;
      audio.play().catch(function () {});
      return audio;
    } catch (_) {
      return null;
    }
  }

  function stopSpinSound(audio) {
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (_) {}
  }

  const WIN_SOUND_PATH = "sounds/win-sound.mp3";

  function playWinSound() {
    try {
      const audio = new Audio(WIN_SOUND_PATH);
      audio.volume = 0.6;
      audio.play().catch(function () {});
    } catch (_) {}
  }

  function spinWheel() {
    if (tasks.length < 2 || isSpinning || hasSpunToday()) return;
    const useGambling = getSpinSoundPref() === "gambling";
    const spinAudio = useGambling ? playSpinSound() : null;
    isSpinning = true;
    spinBtn.disabled = true;
    resultBox.classList.add("hidden");

    const totalWeight = tasks.reduce(function (s, t) {
      return s + t.priority;
    }, 0);
    let startAngle = -Math.PI / 2;
    const segments = tasks.map(function (t) {
      const sliceAngle = (2 * Math.PI * t.priority) / totalWeight;
      const seg = { start: startAngle, end: startAngle + sliceAngle, label: t.label };
      startAngle += sliceAngle;
      return seg;
    });

    const fullSpins = 5 + Math.random() * 3;
    const randomSegmentIndex = Math.floor(Math.random() * segments.length);
    const seg = segments[randomSegmentIndex];
    const midAngle = (seg.start + seg.end) / 2;
    const targetRotation = fullSpins * 2 * Math.PI + (2 * Math.PI - midAngle - Math.PI / 2);

    const duration = 5000;
    const startTime = performance.now();
    const startRotation = currentRotation;
    let lastTickAngle = currentRotation;
    const tickEvery = (2 * Math.PI) / tasks.length;

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function tick(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = easeOutCubic(t);
      currentRotation = startRotation + targetRotation * eased;

      const angleDiff = currentRotation - lastTickAngle;
      if (angleDiff >= tickEvery || angleDiff <= -tickEvery) {
        if (!useGambling) {
          const progress = 1 - t;
          const pitch = 200 + progress * 600;
          playTick(pitch);
        }
        lastTickAngle = currentRotation;
      }

      drawWheelRotated(currentRotation);

      if (t < 1) {
        requestAnimationFrame(tick);
        return;
      }

      stopSpinSound(spinAudio);
      playWinSound();
      resultText.textContent = seg.label.toUpperCase();
      resultBox.classList.remove("hidden");
      saveLastSpinDate();
      isSpinning = false;
      updateSpinButton();
    }

    requestAnimationFrame(tick);
  }

  function drawWheelRotated(rotation) {
    ctx.save();
    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    ctx.translate(-centerX, -centerY);

    if (tasks.length === 0) {
      ctx.restore();
      return;
    }

    const totalWeight = tasks.reduce(function (sum, t) {
      return sum + t.priority;
    }, 0);
    let startAngle = -Math.PI / 2;

    tasks.forEach(function (task, i) {
      const sliceAngle = (2 * Math.PI * task.priority) / totalWeight;
      const endAngle = startAngle + sliceAngle;
      const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1a1a2e";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((startAngle + endAngle) / 2);
      ctx.fillStyle = "#1a1a2e";
      ctx.font = "8px 'Press Start 2P'";
      ctx.textAlign = "center";
      const text = task.label.length > 12 ? task.label.slice(0, 10) + ".." : task.label;
      ctx.fillText(text.toUpperCase(), radius * 0.6, 4);
      ctx.restore();
      startAngle = endAngle;
    });

    ctx.fillStyle = "#16213e";
    ctx.beginPath();
    ctx.arc(centerX, centerY, centerCircleR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  spinBtn.addEventListener("click", spinWheel);

  (function initSoundChoice() {
    const radios = document.querySelectorAll('input[name="spinSound"]');
    const saved = getSpinSoundPref();
    radios.forEach(function (r) {
      if (r.value === saved) r.checked = true;
      r.addEventListener("change", function () {
        setSpinSoundPref(this.value);
      });
    });
  })();

  loadTasks();
})();

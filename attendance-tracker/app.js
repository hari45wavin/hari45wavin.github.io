(() => {
  const root = document.documentElement;
  const THEME_KEY = "attendance-tracker-theme";
  const REPO = "hari45wavin/attendance-tracker";

  /* 1. Dark / Light Material 3 Theme Toggle (persisted) */
  function applyTheme(mode) {
    const isLight = mode === "light";
    if (isLight) root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.textContent = isLight ? "Dark mode" : "Light mode";
      btn.setAttribute("aria-pressed", String(isLight));
    });
    try { localStorage.setItem(THEME_KEY, isLight ? "light" : "dark"); } catch {}
  }

  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "dark"; } catch {}
  applyTheme(savedTheme);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  });

  /* 2. Local clock (Intl formatting — no zero-pad string noise) */
  const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  function updateClock() {
    const now = timeFmt.format(new Date());
    document.querySelectorAll("[data-live-clock]").forEach((el) => { el.textContent = now; });
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* 3. Exact integer port of AttendanceCalculator.kt */
  function computeStatus(attendedTotal, conductedTotal, targetPct) {
    if (conductedTotal <= 0) return { kind: "no_classes", count: 0, text: "No classes yet", warn: false };
    const safeTarget = Math.min(100, Math.max(1, Math.round(targetPct)));
    const a = BigInt(Math.max(0, Math.floor(attendedTotal)));
    const c = BigInt(Math.max(0, Math.floor(conductedTotal)));

    if (safeTarget === 100) {
      if (a >= c) return { kind: "safe", count: 0, text: "On target, 0 skips left", warn: false };
      return { kind: "unreachable", count: 0, text: "Target unreachable (100%)", warn: true };
    }

    const t = BigInt(safeTarget);
    if (100n * a >= t * c) {
      const safeSkips = (100n * a - t * c) / t;
      const n = Number(safeSkips);
      return {
        kind: "safe",
        count: n,
        text: n === 0 ? "On target, 0 skips left" : `Can skip ${n} ${n === 1 ? "class" : "classes"}`,
        warn: false
      };
    }
    const num = t * c - 100n * a;
    const den = 100n - t;
    const needed = (num + den - 1n) / den;
    const n = Number(needed);
    return {
      kind: "need",
      count: n,
      text: `Attend next ${n} ${n === 1 ? "class" : "classes"}`,
      warn: true
    };
  }

  /* 4. Live Synced Dashboard Queue + Glance Widget + Notification Tray */
  const INITIAL_BASE_ATTENDED = 17;
  const INITIAL_BASE_CONDUCTED = 22;
  const INITIAL_TARGET = 75;

  const defaultQueue = [
    { id: "la", subject: "Linear Algebra", time: "09:00 - 10:00", status: "PRESENT" },
    { id: "ds", subject: "Data Structures", time: "11:00 - 12:00", status: "PENDING" },
    { id: "ss", subject: "Signals & Systems", time: "14:00 - 15:00", status: "PENDING" }
  ];

  let queueState = defaultQueue.map((item) => ({ ...item }));

  function statusLabel(s) {
    if (s === "PRESENT") return "Present";
    if (s === "ABSENT") return "Absent";
    if (s === "CANCELLED") return "Cancelled";
    return "Pending";
  }

  function renderSyncedDemos() {
    const queueRoot = document.getElementById("demo-queue");
    if (!queueRoot) return;

    let loggedPresent = 0;
    let loggedAbsent = 0;
    for (const item of queueState) {
      if (item.status === "PRESENT") loggedPresent += 1;
      else if (item.status === "ABSENT") loggedAbsent += 1;
    }

    const attended = INITIAL_BASE_ATTENDED + loggedPresent;
    const conducted = INITIAL_BASE_CONDUCTED + loggedPresent + loggedAbsent;
    const pct = conducted > 0 ? (attended / conducted) * 100 : 0;
    const standing = computeStatus(attended, conducted, INITIAL_TARGET);

    const pctEl = document.getElementById("demo-overall-pct");
    const subEl = document.getElementById("demo-overall-sub");
    const fillEl = document.getElementById("demo-overall-fill");
    const standingEl = document.getElementById("demo-overall-status");

    if (pctEl) pctEl.textContent = `${pct.toFixed(1)}%`;
    if (subEl) subEl.textContent = `${attended} / ${conducted} attended`;
    if (fillEl) fillEl.style.width = `${Math.min(100, Math.max(0, pct)).toFixed(1)}%`;
    if (standingEl) {
      standingEl.textContent = `${standing.text} · Target ${INITIAL_TARGET}%`;
      standingEl.classList.toggle("is-warn", standing.warn);
    }

    /* Dashboard queue */
    queueRoot.innerHTML = "";
    queueState.forEach((item) => {
      const card = document.createElement("div");
      card.className = "class-card";

      const top = document.createElement("div");
      top.className = "class-top";
      const meta = document.createElement("div");
      const name = document.createElement("div");
      name.className = "class-name";
      name.textContent = item.subject;
      const time = document.createElement("div");
      time.className = "class-time";
      time.textContent = item.time;
      meta.append(name, time);

      const chip = document.createElement("span");
      chip.className = "status-chip";
      if (item.status === "PRESENT") chip.classList.add("is-present");
      else if (item.status === "ABSENT") chip.classList.add("is-absent");
      else if (item.status === "CANCELLED") chip.classList.add("is-cancelled");
      chip.textContent = statusLabel(item.status);

      top.append(meta, chip);

      const row = document.createElement("div");
      row.className = "action-row";
      [
        { act: "PRESENT", label: "Yes" },
        { act: "ABSENT", label: "No" },
        { act: "CANCELLED", label: "Cancelled" }
      ].forEach(({ act, label }) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "act-btn";
        btn.dataset.action = act;
        btn.setAttribute("aria-pressed", String(item.status === act));
        if (item.status === act) btn.classList.add("is-active");
        btn.textContent = label;
        btn.addEventListener("click", () => {
          item.status = item.status === act ? "PENDING" : act;
          renderSyncedDemos();
        });
        row.appendChild(btn);
      });

      card.append(top, row);
      queueRoot.appendChild(card);
    });

    /* Glance Widget sync */
    const widgetRoot = document.getElementById("demo-widget-list");
    const widgetCount = document.getElementById("demo-widget-count");
    const pendingItems = queueState.filter((item) => item.status === "PENDING");
    if (widgetCount) {
      widgetCount.textContent = pendingItems.length === 0
        ? "Caught up"
        : `${pendingItems.length} pending`;
    }
    if (widgetRoot) {
      widgetRoot.innerHTML = "";
      if (pendingItems.length === 0) {
        const done = document.createElement("div");
        done.className = "widget-empty";
        done.textContent = "All classes logged for today.";
        widgetRoot.appendChild(done);
      } else {
        pendingItems.forEach((item) => {
          const row = document.createElement("div");
          row.className = "widget-row";
          const meta = document.createElement("div");
          meta.className = "widget-meta";
          const sub = document.createElement("span");
          sub.className = "widget-sub";
          sub.textContent = item.subject;
          const time = document.createElement("span");
          time.className = "widget-time";
          time.textContent = item.time;
          meta.append(sub, time);

          const acts = document.createElement("div");
          acts.className = "widget-actions";
          [
            { act: "PRESENT", label: "Yes", cls: "is-yes" },
            { act: "ABSENT", label: "No", cls: "is-no" },
            { act: "CANCELLED", label: "Cancel", cls: "is-cancel" }
          ].forEach(({ act, label, cls }) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `pill-act ${cls}`;
            btn.textContent = label;
            btn.addEventListener("click", () => {
              item.status = act;
              renderSyncedDemos();
            });
            acts.appendChild(btn);
          });

          row.append(meta, acts);
          widgetRoot.appendChild(row);
        });
      }
    }

    /* Notification Shade sync */
    const notifRoot = document.getElementById("demo-notif-stack");
    if (notifRoot) {
      notifRoot.innerHTML = "";
      if (pendingItems.length === 0) {
        const empty = document.createElement("div");
        empty.className = "widget-empty";
        empty.textContent = "Tray cleared automatically after logging.";
        notifRoot.appendChild(empty);
      } else {
        pendingItems.forEach((item) => {
          const card = document.createElement("div");
          card.className = "notif-card";
          const head = document.createElement("div");
          head.className = "notif-head";
          const img = document.createElement("img");
          img.src = "assets/logo.png";
          img.alt = "";
          img.width = 16;
          img.height = 16;
          const meta = document.createElement("span");
          meta.textContent = `Attendance Tracker · ${item.time}`;
          head.append(img, meta);

          const body = document.createElement("div");
          body.className = "notif-body";
          body.textContent = `Did you attend ${item.subject}?`;

          const acts = document.createElement("div");
          acts.className = "notif-actions";
          [
            { act: "PRESENT", label: "Yes", cls: "" },
            { act: "ABSENT", label: "No", cls: "is-no" },
            { act: "CANCELLED", label: "Cancelled", cls: "is-neutral" }
          ].forEach(({ act, label, cls }) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `notif-btn ${cls}`;
            btn.textContent = label;
            btn.addEventListener("click", () => {
              item.status = act;
              renderSyncedDemos();
            });
            acts.appendChild(btn);
          });

          card.append(head, body, acts);
          notifRoot.appendChild(card);
        });
      }
    }
  }

  document.querySelectorAll("[data-reset-queue]").forEach((btn) => {
    btn.addEventListener("click", () => {
      queueState = defaultQueue.map((item) => ({ ...item }));
      renderSyncedDemos();
    });
  });

  renderSyncedDemos();

  /* 5. Interactive Bunk & Recovery Calculator */
  const cAtt = document.getElementById("calc-attended");
  const cTot = document.getElementById("calc-conducted");
  const cCan = document.getElementById("calc-cancelled");
  const cTgt = document.getElementById("calc-target");

  function updateCalculator() {
    if (!cAtt || !cTot || !cCan || !cTgt) return;
    let conducted = Number(cTot.value);
    let attended = Math.min(Number(cAtt.value), conducted);
    cAtt.max = String(Math.max(0, conducted));
    cAtt.value = String(attended);
    const cancelled = Number(cCan.value);
    const target = Number(cTgt.value);

    document.getElementById("val-attended").textContent = String(attended);
    document.getElementById("val-conducted").textContent = String(conducted);
    document.getElementById("val-cancelled").textContent = String(cancelled);
    document.getElementById("val-target").textContent = `${target}%`;

    const pctEl = document.getElementById("calc-pct");
    const standEl = document.getElementById("calc-standing");
    const breakEl = document.getElementById("calc-breakdown");
    const status = computeStatus(attended, conducted, target);

    if (conducted === 0) {
      pctEl.textContent = "—";
      standEl.textContent = "No classes yet";
      standEl.classList.remove("is-behind");
      breakEl.textContent = `0 conducted (${cancelled} cancelled excluded from percentage).`;
    } else {
      const pct = (attended / conducted) * 100;
      pctEl.textContent = `${pct.toFixed(1)}%`;
      standEl.textContent = status.text;
      standEl.classList.toggle("is-behind", status.warn);
      breakEl.textContent = `${attended} attended of ${conducted} conducted (${cancelled} cancelled ignored). Target: ${target}%.`;
    }

    document.querySelectorAll("[data-target-preset]").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.targetPreset) === target);
    });
  }

  if (cAtt && cTot && cCan && cTgt) {
    [cAtt, cTot, cCan, cTgt].forEach((input) => input.addEventListener("input", updateCalculator));
    document.querySelectorAll("[data-target-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cTgt.value = btn.dataset.targetPreset;
        updateCalculator();
      });
    });
    updateCalculator();
  }

  /* 6. Interactive AI Timetable Import Flow Switcher */
  const importStates = {
    scan: {
      note: "Sharp screenshots under 2.5 MB upload without lossy compression. PDFs render cleanly via PdfRenderer.",
      rows: [
        ["Input", "timetable-sem5.png · 1.1 MB"],
        ["Primary", "Groq · qwen/qwen3.8-27b"],
        ["Fallback", "OpenRouter · nemotron-3.5-super-vl:free"]
      ]
    },
    review: {
      note: "Extracted slots wait in Review & Edit staging. Fix any subject name or time before touching Room.",
      rows: [
        ["Linear Algebra", "Mon · 09:00 - 10:00"],
        ["Data Structures Lab", "Tue · 14:00 - 16:00"],
        ["Signals & Systems", "Wed · 11:00 - 12:00"]
      ]
    },
    saved: {
      note: "Approved slots write transactionally to Room and register exact AlarmManager triggers immediately.",
      rows: [
        ["Subjects created", "3 courses saved locally"],
        ["End-of-class alarms", "Scheduled with reboot recovery"],
        ["Database state", "100% on-device SQLite"]
      ]
    }
  };

  const importTabs = Array.from(document.querySelectorAll("[data-import-tab]"));
  const importStage = document.getElementById("import-stage-rows");
  const importNote = document.getElementById("import-stage-note");

  function setImportTab(key) {
    const data = importStates[key];
    if (!data || !importStage || !importNote) return;
    importTabs.forEach((t) => {
      const active = t.dataset.importTab === key;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    importStage.innerHTML = "";
    data.rows.forEach(([k, v]) => {
      const row = document.createElement("div");
      row.className = "import-row";
      const left = document.createElement("strong");
      left.textContent = k;
      const right = document.createElement("span");
      right.textContent = v;
      row.append(left, right);
      importStage.appendChild(row);
    });
    importNote.textContent = data.note;
  }

  importTabs.forEach((tab) => {
    tab.addEventListener("click", () => setImportTab(tab.dataset.importTab));
  });
  setImportTab("scan");

  /* 7. Interactive FAQ index */
  const faqData = [
    {
      q: "Why emerald instead of purple?",
      a: "The Android screenshots show Material You dynamic color tinted by the test device wallpaper. The app's own brand theme in Theme.kt is emerald green and mint, which this site uses directly across both dark and light modes."
    },
    {
      q: "How are Safe to Skip and Attend Next calculated?",
      a: "AttendanceCalculator uses exact integer arithmetic instead of floating-point guesses. Cancelled and pending logs are ignored from conducted totals, so you get accurate skip and recovery counts for any target from 1% to 100%."
    },
    {
      q: "Do I need an AI API key to use Attendance Tracker?",
      a: "No. Manual subjects, weekly schedules, notifications, the home screen widget, and backups work completely offline. API keys (Groq, OpenRouter fallback, or Gemini) are only needed if you want automatic photo or PDF timetable scanning."
    },
    {
      q: "Where are my attendance records and API keys stored?",
      a: "All attendance data stays in local Room SQLite on your phone with zero cloud accounts or analytics SDKs. Optional API keys are encrypted on-device with Android Keystore AES/GCM and excluded from JSON backups."
    },
    {
      q: "Can I fork or resell this app under MIT?",
      a: "No. Attendance Tracker is source-available, not MIT. Personal, educational, and non-commercial use is completely free. Public forks, derivative apps, redistribution, or any commercial use require written permission and a paid license from Hariom Joshi."
    }
  ];

  const faqIndex = document.getElementById("faq-index");
  const faqTitle = document.getElementById("faq-answer-title");
  const faqBody = document.getElementById("faq-answer-body");

  if (faqIndex && faqTitle && faqBody) {
    faqData.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "faq-q";
      if (idx === 0) btn.classList.add("is-active");
      btn.textContent = item.q;
      btn.setAttribute("aria-pressed", String(idx === 0));
      btn.addEventListener("click", () => {
        faqIndex.querySelectorAll(".faq-q").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        faqTitle.textContent = item.q;
        faqBody.textContent = item.a;
      });
      faqIndex.appendChild(btn);
    });
    faqTitle.textContent = faqData[0].q;
    faqBody.textContent = faqData[0].a;
  }

  /* 8. Copy SHA-256 button on /download/ */
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = prev; }, 1600);
      } catch {}
    });
  });

  /* 9. Live GitHub Releases metadata loader */
  async function loadLatestRelease() {
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!res.ok) return;
      const data = await res.json();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const releaseApk = assets.find((a) => a.name && a.name.includes("release") && a.name.endsWith(".apk"))
        || assets.find((a) => a.name && a.name.endsWith(".apk"));

      if (data.tag_name) {
        document.querySelectorAll("[data-release-version]").forEach((el) => {
          el.textContent = data.tag_name;
        });
      }
      if (releaseApk) {
        const mb = (releaseApk.size / (1024 * 1024)).toFixed(1);
        document.querySelectorAll("[data-release-size]").forEach((el) => {
          el.textContent = `${mb} MB`;
        });
        document.querySelectorAll("[data-download-apk]").forEach((el) => {
          el.href = releaseApk.browser_download_url;
        });
        if (releaseApk.digest && releaseApk.digest.startsWith("sha256:")) {
          const hash = releaseApk.digest.replace("sha256:", "");
          document.querySelectorAll("[data-release-sha]").forEach((el) => {
            el.textContent = hash;
          });
        }
        if (typeof releaseApk.download_count === "number") {
          document.querySelectorAll("[data-release-downloads]").forEach((el) => {
            el.textContent = String(releaseApk.download_count);
          });
        }
      }
      if (data.body) {
        const notesEl = document.getElementById("release-notes-text");
        if (notesEl) {
          notesEl.textContent = data.body
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .trim();
        }
      }
    } catch {
      /* Offline or rate-limited — verified static v1.3.2 values stay intact */
    }
  }
  loadLatestRelease();

  /* 10. Scroll-reveal entrance animation */
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }
})();

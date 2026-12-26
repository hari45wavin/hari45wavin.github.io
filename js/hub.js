(() => {
  const root = document.documentElement;
  const THEME_KEY = "hari45wavin-hub-theme";

  /* 1. Newsprint <-> Ink toggle */
  function applyTheme(mode) {
    const isInk = mode === "ink";
    if (isInk) root.setAttribute("data-theme", "ink");
    else root.removeAttribute("data-theme");
    document.querySelectorAll("[data-hub-theme-toggle]").forEach((btn) => {
      btn.textContent = isInk ? "Newsprint" : "Ink dark";
      btn.setAttribute("aria-pressed", String(isInk));
    });
    try { localStorage.setItem(THEME_KEY, isInk ? "ink" : "paper"); } catch {}
  }

  let saved = "paper";
  try { saved = localStorage.getItem(THEME_KEY) || "paper"; } catch {}
  applyTheme(saved);

  document.querySelectorAll("[data-hub-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(root.getAttribute("data-theme") === "ink" ? "paper" : "ink");
    });
  });

  /* 2. Local clock (Intl formatting) */
  const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  const dateFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
  function updateClock() {
    const now = new Date();
    document.querySelectorAll("[data-live-clock]").forEach((el) => { el.textContent = timeFmt.format(now); });
    document.querySelectorAll("[data-live-date]").forEach((el) => { el.textContent = dateFmt.format(now); });
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* 3. Slow crossfade on sticky stage photos */
  const photos = Array.from(document.querySelectorAll(".stage-photos img"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (photos.length > 1 && !reduceMotion) {
    let idx = 0;
    setInterval(() => {
      if (document.hidden) return;
      photos[idx].classList.remove("is-active");
      idx = (idx + 1) % photos.length;
      photos[idx].classList.add("is-active");
    }, 6000);
  }

  /* 4. Interactive Flagship Sheet + Full Catalog (ArchiveTune FIRST) */
  const sheetTabs = Array.from(document.querySelectorAll("[data-sheet-app]"));
  const filterBtns = Array.from(document.querySelectorAll("[data-filter]"));
  const dirList = document.getElementById("dir-list");
  const expList = document.getElementById("exp-list");

  let apps = [];
  let activeFilter = "All";

  function showSheet(id) {
    const app = apps.find((a) => a.id === id);
    if (!app) return;
    sheetTabs.forEach((b) => {
      const on = b.dataset.sheetApp === id;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    const set = (elId, val) => {
      const el = document.getElementById(elId);
      if (el) el.textContent = val;
    };
    set("sh-name", app.name);
    set("sh-tag", `${app.platform} · ${app.version}`);
    set("sh-desc", app.summary);
    set("sh-f1-k", app.downloads ? "Downloads" : "License");
    set("sh-f1-v", app.downloads ? app.downloads.toLocaleString() : (app.license === "Personal Use (Source-Available)" ? "Personal Use" : app.license));
    set("sh-f2-k", "Stars");
    set("sh-f2-v", String(app.stars ?? 0));
    set("sh-f3-k", "Stack");
    set("sh-f3-v", app.language.split("&")[0].trim());

    const pBtn = document.getElementById("sh-explore");
    const dBtn = document.getElementById("sh-download");
    if (pBtn) pBtn.href = app.pageUrl;
    if (dBtn) dBtn.href = app.downloadUrl;
  }

  function renderDirectory() {
    if (!dirList) return;
    const main = apps.filter((a) => a.tier !== "experiment");
    const exps = apps.filter((a) => a.tier === "experiment");

    const shown = activeFilter === "All"
      ? main
      : main.filter((a) => a.platform === activeFilter);

    dirList.innerHTML = "";
    shown.forEach((app, i) => {
      const row = document.createElement("article");
      row.className = "dir-row reveal is-in";
      if (app.id === "archivetune-desktop" && i === 0) row.classList.add("is-top");

      const top = document.createElement("div");
      top.className = "dir-top";
      const h = document.createElement("h3");
      h.className = "dir-name";
      h.textContent = app.name;
      const meta = document.createElement("span");
      meta.className = "dir-meta";
      const badge = app.downloads
        ? `${app.downloads.toLocaleString()} dl · ${app.stars} stars`
        : (app.stars ? `${app.version} · ${app.stars} star${app.stars === 1 ? "" : "s"}` : app.version);
      meta.textContent = `${app.platform} · ${badge}`;
      top.append(h, meta);

      const desc = document.createElement("p");
      desc.className = "dir-desc";
      desc.textContent = `${app.summary} (${app.language} · ${app.license})`;

      const acts = document.createElement("div");
      acts.className = "dir-actions";
      if (app.pageUrl.startsWith("/")) {
        const ex = document.createElement("a");
        ex.href = app.pageUrl;
        ex.className = "btn btn-ink";
        ex.textContent = "Explore";
        const dl = document.createElement("a");
        dl.href = app.downloadUrl;
        dl.className = "btn btn-accent";
        dl.textContent = "Download";
        acts.append(ex, dl);
      } else {
        const repo = document.createElement("a");
        repo.href = app.repoUrl;
        repo.className = "btn btn-soft";
        repo.target = "_blank";
        repo.rel = "noopener";
        repo.textContent = "View repository →";
        acts.append(repo);
      }

      row.append(top, desc, acts);
      dirList.appendChild(row);
    });

    if (expList) {
      expList.innerHTML = "";
      exps.forEach((app) => {
        const item = document.createElement("div");
        item.className = "exp-item";
        const left = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = `${app.name} · ${app.language}`;
        const desc = document.createElement("span");
        desc.textContent = app.summary;
        left.append(name, desc);

        const link = document.createElement("a");
        link.href = app.repoUrl;
        link.className = "quiet-link";
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "View repo";
        item.append(left, link);
        expList.appendChild(item);
      });
    }
  }

  sheetTabs.forEach((tab) => {
    tab.addEventListener("click", () => showSheet(tab.dataset.sheetApp));
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter || "All";
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      renderDirectory();
    });
  });

  fetch("data/apps.json")
    .then((r) => r.json())
    .then((data) => {
      apps = data.apps || [];
      showSheet("archivetune-desktop");
      renderDirectory();
    })
    .catch(() => {});

  /* 5. Scroll Reveals */
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }
})();

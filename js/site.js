(() => {
  const root = document.documentElement;
  const THEME_KEY = "stillness-hub-theme";

  /* 1. Theme toggle: OLED Black <-> Warm Paper (persisted) */
  function applyTheme(theme) {
    const isPaper = theme === "paper";
    if (isPaper) root.setAttribute("data-theme", "paper");
    else root.removeAttribute("data-theme");
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.textContent = isPaper ? "OLED Black" : "Warm Paper";
      btn.setAttribute("aria-pressed", String(isPaper));
    });
    const phone = document.getElementById("live-phone");
    if (phone) phone.classList.toggle("is-paper", isPaper);
    try { localStorage.setItem(THEME_KEY, isPaper ? "paper" : "oled"); } catch {}
  }

  let savedTheme = "oled";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "oled"; } catch {}
  applyTheme(savedTheme);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(root.getAttribute("data-theme") === "paper" ? "oled" : "paper");
    });
  });

  /* 2. Local clock inside the live phone fragment & footer */
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const dayStr = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    document.querySelectorAll("[data-live-clock]").forEach((el) => { el.textContent = `${hh}:${mm}`; });
    document.querySelectorAll("[data-live-date]").forEach((el) => { el.textContent = dayStr; });
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* 3. Slow crossfade atmosphere inside hero stage (pauses when hidden) */
  const atmoImgs = Array.from(document.querySelectorAll(".hero-atmosphere img"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (atmoImgs.length > 1 && !reduceMotion) {
    let idx = 0;
    setInterval(() => {
      if (document.hidden) return;
      atmoImgs[idx].classList.remove("is-active");
      idx = (idx + 1) % atmoImgs.length;
      atmoImgs[idx].classList.add("is-active");
    }, 5600);
  }

  /* 4. Live Stillness phone demo: font switcher + mindful delay -> 1/5/10/15m commit picker */
  const phone = document.getElementById("live-phone");
  if (phone) {
    const homeView = phone.querySelector("[data-phone-view='home']");
    const delayView = phone.querySelector("[data-phone-view='delay']");
    const commitView = phone.querySelector("[data-phone-view='commit']");
    const appNameSlots = phone.querySelectorAll("[data-delay-app]");
    const countEl = phone.querySelector("[data-delay-count]");
    const arcEl = phone.querySelector("[data-delay-arc]");
    const phoneStatus = phone.querySelector("[data-phone-status]");
    let timerId = null;

    function showPhoneView(name) {
      if (homeView) homeView.hidden = name !== "home";
      if (delayView) delayView.hidden = name !== "delay";
      if (commitView) commitView.hidden = name !== "commit";
    }

    function stopTimer() {
      if (timerId) { clearInterval(timerId); timerId = null; }
    }

    phone.querySelectorAll("[data-font-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        phone.classList.remove("font-serif");
        if (btn.dataset.fontBtn === "serif") phone.classList.add("font-serif");
        phone.querySelectorAll("[data-font-btn]").forEach((b) => b.classList.toggle("is-on", b === btn));
      });
    });

    phone.querySelectorAll("[data-demo-app]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer();
        const name = btn.dataset.demoApp;
        appNameSlots.forEach((s) => { s.textContent = name; });
        let left = 3;
        const total = 3;
        const circumference = 2 * Math.PI * 42;
        if (countEl) countEl.textContent = String(left);
        if (arcEl) arcEl.style.strokeDashoffset = String(circumference);
        showPhoneView("delay");
        timerId = setInterval(() => {
          left -= 1;
          if (countEl) countEl.textContent = String(Math.max(0, left));
          if (arcEl) arcEl.style.strokeDashoffset = String(circumference * (left / total));
          if (left <= 0) {
            stopTimer();
            showPhoneView("commit");
          }
        }, 850);
      });
    });

    phone.querySelectorAll("[data-commit-min]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer();
        if (phoneStatus) {
          phoneStatus.textContent = `Timer set · ${btn.dataset.commitMin} min`;
        }
        showPhoneView("home");
      });
    });

    phone.querySelectorAll("[data-cancel-delay]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer();
        if (phoneStatus) phoneStatus.textContent = "Stayed focused";
        showPhoneView("home");
      });
    });
  }

  /* 5. Interactive dotted slider + Slide to block demo */
  document.querySelectorAll("[data-block-demo]").forEach((card) => {
    const stops = ["15m", "1h", "4h", "8h", "24h", "3d", "7d", "14d", "30d"];
    const titleEl = card.querySelector("[data-block-title]");
    const dotBtns = Array.from(card.querySelectorAll(".dot-stop"));
    const track = card.querySelector(".slide-track");
    const thumb = card.querySelector(".slide-thumb");
    const label = card.querySelector(".slide-label");
    let selected = 2; // 4h
    let blocked = false;

    function updateDots() {
      dotBtns.forEach((b, i) => {
        b.classList.toggle("is-active", i === selected);
        b.classList.toggle("is-past", i < selected);
      });
      if (titleEl) {
        const extra = stops[selected] === "30d" ? " · strict detox" : "";
        titleEl.textContent = `Block Social for ${stops[selected]}${extra}`;
      }
    }

    dotBtns.forEach((btn, i) => {
      btn.addEventListener("click", () => {
        if (blocked) {
          blocked = false;
          track.classList.remove("is-blocked");
          thumb.style.transform = "translateX(0px)";
          thumb.textContent = "→";
          label.textContent = "Slide to block";
        }
        selected = i;
        updateDots();
      });
    });

    if (track && thumb && label) {
      let dragging = false;
      let startX = 0;
      let currentX = 0;

      function maxDrag() {
        return Math.max(1, track.clientWidth - thumb.offsetWidth - 8);
      }

      function confirmBlock() {
        blocked = true;
        thumb.style.transform = `translateX(${maxDrag()}px)`;
        thumb.textContent = "OK";
        label.textContent = `Blocked for ${stops[selected]}`;
        track.classList.add("is-blocked");
      }

      thumb.addEventListener("pointerdown", (e) => {
        if (blocked) {
          blocked = false;
          track.classList.remove("is-blocked");
          thumb.style.transform = "translateX(0px)";
          thumb.textContent = "→";
          label.textContent = "Slide to block";
          return;
        }
        dragging = true;
        startX = e.clientX - currentX;
        thumb.setPointerCapture(e.pointerId);
      });

      thumb.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const clamped = Math.max(0, Math.min(maxDrag(), e.clientX - startX));
        currentX = clamped;
        thumb.style.transform = `translateX(${clamped}px)`;
      });

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        if (currentX >= maxDrag() * 0.72) {
          currentX = 0;
          confirmBlock();
        } else {
          currentX = 0;
          thumb.style.transform = "translateX(0px)";
        }
      };

      thumb.addEventListener("pointerup", endDrag);
      thumb.addEventListener("pointercancel", endDrag);
      thumb.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (blocked) {
            blocked = false;
            track.classList.remove("is-blocked");
            thumb.style.transform = "translateX(0px)";
            thumb.textContent = "→";
            label.textContent = "Slide to block";
          } else {
            confirmBlock();
          }
        }
      });
    }

    updateDots();
  });

  /* 6. Quiet Notification Filter interactive mini-demo */
  const notifToggle = document.getElementById("demo-notif-toggle");
  if (notifToggle) {
    notifToggle.addEventListener("click", () => {
      const on = notifToggle.getAttribute("aria-pressed") === "true";
      const next = !on;
      notifToggle.setAttribute("aria-pressed", String(next));
      notifToggle.textContent = next ? "Filter on" : "Filter off";
      document.querySelectorAll("[data-notif-noisy]").forEach((row) => {
        const badge = row.querySelector("[data-notif-badge]");
        if (badge) {
          badge.textContent = next ? "In Inbox" : "Banner";
          badge.className = next ? "ok-val" : "muted-val";
        }
      });
    });
  }

  /* 7. Pinned How-It-Works step synchronization */
  const howSteps = Array.from(document.querySelectorAll(".how-step"));
  const statePanels = Array.from(document.querySelectorAll(".state-panel"));
  function activateStep(idx) {
    howSteps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
    statePanels.forEach((p, i) => p.classList.toggle("is-active", i === idx));
  }
  howSteps.forEach((step, idx) => {
    step.addEventListener("click", () => activateStep(idx));
    step.addEventListener("mouseenter", () => activateStep(idx));
  });
  if (howSteps.length && "IntersectionObserver" in window) {
    const stepObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const i = howSteps.indexOf(entry.target);
          if (i >= 0) activateStep(i);
        }
      });
    }, { rootMargin: "-35% 0px -45% 0px" });
    howSteps.forEach((s) => stepObs.observe(s));
  }

  /* 8. FAQ index: desktop sticky pane + mobile inline expand */
  const faqBtns = Array.from(document.querySelectorAll(".faq-q"));
  const faqPaneText = document.getElementById("faq-pane-text");
  function selectFaq(btn) {
    faqBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-expanded", String(active));
      const inline = b.nextElementSibling;
      if (inline && inline.classList.contains("faq-inline-answer")) {
        inline.classList.toggle("is-open", active);
      }
    });
    if (faqPaneText) {
      faqPaneText.style.opacity = "0";
      setTimeout(() => {
        faqPaneText.textContent = btn.dataset.answer || "";
        faqPaneText.style.opacity = "1";
      }, 120);
    }
  }
  faqBtns.forEach((btn) => {
    btn.addEventListener("click", () => selectFaq(btn));
    btn.addEventListener("mouseenter", () => {
      if (window.innerWidth > 680) selectFaq(btn);
    });
    btn.addEventListener("focus", () => selectFaq(btn));
  });

  /* 9. Copyable ADB command buttons */
  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copyText;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "Copied";
      } catch {
        btn.textContent = "Select & copy";
      }
      setTimeout(() => { btn.textContent = original; }, 1600);
    });
  });

  /* 10. Dynamic App Hub Catalog from data/apps.json */
  const catalogList = document.getElementById("app-catalog-list");
  const experimentsList = document.getElementById("experiments-list");
  const switcherTabs = Array.from(document.querySelectorAll("[data-switch-app]"));

  function setupSwitcher(allApps) {
    if (!switcherTabs.length) return;
    const nameEl = document.getElementById("sw-name");
    const badgeEl = document.getElementById("sw-badge");
    const descEl = document.getElementById("sw-desc");
    const stat1k = document.getElementById("sw-stat-1-k");
    const stat1v = document.getElementById("sw-stat-1-v");
    const stat2k = document.getElementById("sw-stat-2-k");
    const stat2v = document.getElementById("sw-stat-2-v");
    const stat3k = document.getElementById("sw-stat-3-k");
    const stat3v = document.getElementById("sw-stat-3-v");
    const primaryBtn = document.getElementById("sw-primary");
    const secondaryBtn = document.getElementById("sw-secondary");

    function showApp(id) {
      const app = allApps.find((a) => a.id === id);
      if (!app) return;
      switcherTabs.forEach((t) => {
        const active = t.dataset.switchApp === id;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      if (nameEl) nameEl.textContent = app.name;
      if (badgeEl) badgeEl.textContent = app.platform;
      if (descEl) descEl.textContent = app.summary;
      if (stat1k) stat1k.textContent = "Version";
      if (stat1v) stat1v.textContent = app.version;
      if (stat2k) stat2k.textContent = app.downloads ? "Downloads" : "License";
      if (stat2v) stat2v.textContent = app.downloads ? app.downloads.toLocaleString() : (app.license === "Personal Use (Source-Available)" ? "Personal Use" : app.license);
      if (stat3k) stat3k.textContent = app.stars ? "Stars" : "Size";
      if (stat3v) stat3v.textContent = app.stars ? String(app.stars) : app.size;
      if (primaryBtn) {
        primaryBtn.href = app.pageUrl;
        primaryBtn.textContent = `Explore ${app.name.split(" ")[0]}`;
      }
      if (secondaryBtn) {
        secondaryBtn.href = app.downloadUrl;
        secondaryBtn.textContent = "Download";
      }
    }

    switcherTabs.forEach((tab) => {
      tab.addEventListener("click", () => showApp(tab.dataset.switchApp));
    });
  }

  if (catalogList) {
    const tabs = Array.from(document.querySelectorAll(".platform-tab"));
    let allApps = [];
    let currentFilter = "All";

    function renderRow(app) {
      const band = document.createElement("article");
      band.className = "app-band";
      const meta = document.createElement("div");
      meta.className = "app-band-meta";
      const extra = app.downloads
        ? `${app.downloads.toLocaleString()} dl`
        : app.version;
      meta.textContent = `${app.platform} · ${extra}`;

      const body = document.createElement("div");
      const title = document.createElement("h3");
      title.className = "app-band-title";
      title.textContent = app.name;
      const desc = document.createElement("p");
      desc.className = "app-band-desc";
      desc.textContent = `${app.summary} (${app.language} · ${app.license})`;
      body.append(title, desc);

      const actions = document.createElement("div");
      actions.className = "app-band-actions";
      if (app.pageUrl && app.pageUrl.startsWith("/")) {
        const dl = document.createElement("a");
        dl.href = app.downloadUrl;
        dl.className = "btn btn-primary";
        dl.textContent = "Download";
        const details = document.createElement("a");
        details.href = app.pageUrl;
        details.className = "btn btn-ghost";
        details.textContent = "Explore";
        actions.append(details, dl);
      } else {
        const open = document.createElement("a");
        open.href = app.pageUrl;
        open.className = "btn btn-ghost";
        open.target = "_blank";
        open.rel = "noopener";
        open.textContent = app.version !== "Source" ? "Get release" : "View repo";
        actions.append(open);
      }

      band.append(meta, body, actions);
      return band;
    }

    function renderCatalog() {
      const mainApps = allApps.filter((a) => a.tier !== "experiment");
      const expApps = allApps.filter((a) => a.tier === "experiment");

      const visible = currentFilter === "All"
        ? mainApps
        : mainApps.filter((a) => a.platform === currentFilter);

      catalogList.innerHTML = "";
      if (visible.length === 0) {
        const empty = document.createElement("p");
        empty.className = "f-small";
        empty.textContent = "No apps in this category yet.";
        catalogList.appendChild(empty);
      } else {
        visible.forEach((app) => catalogList.appendChild(renderRow(app)));
      }

      if (experimentsList) {
        experimentsList.innerHTML = "";
        expApps.forEach((app) => {
          const row = document.createElement("article");
          row.className = "exp-row";
          const copy = document.createElement("div");
          const h = document.createElement("h3");
          h.className = "exp-name";
          h.textContent = `${app.name} · ${app.language}`;
          const p = document.createElement("p");
          p.className = "exp-desc";
          p.textContent = app.summary;
          copy.append(h, p);

          const link = document.createElement("a");
          link.href = app.repoUrl;
          link.className = "text-link";
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "View repo →";
          row.append(copy, link);
          experimentsList.appendChild(row);
        });
      }
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        currentFilter = tab.dataset.platform || "All";
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderCatalog();
      });
    });

    fetch("data/apps.json")
      .then((r) => r.json())
      .then((data) => {
        allApps = data.apps || [];
        setupSwitcher(allApps);
        renderCatalog();
      })
      .catch(() => {
        catalogList.innerHTML = "<p class=\"f-small\">Catalog could not load. Visit <a href=\"https://github.com/hari45wavin\">github.com/hari45wavin</a>.</p>";
      });
  }

  /* 11. Live GitHub Releases enrichment (latest tag + download count, non-blocking) */
  fetch("https://api.github.com/repos/hari45wavin/stillness-launcher/releases/latest")
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !rel.tag_name) return;
      document.querySelectorAll("[data-release-version]").forEach((el) => {
        el.textContent = rel.tag_name;
      });
      const apk = (rel.assets || []).find((a) => a.name.endsWith(".apk"));
      if (apk) {
        document.querySelectorAll("[data-download-stillness]").forEach((a) => {
          a.setAttribute("href", apk.browser_download_url);
        });
        const mb = (apk.size / (1024 * 1024)).toFixed(1);
        document.querySelectorAll("[data-release-size]").forEach((el) => {
          el.textContent = `${mb} MB`;
        });
        if (typeof apk.download_count === "number") {
          document.querySelectorAll("[data-release-downloads]").forEach((el) => {
            el.textContent = `${apk.download_count} downloads`;
          });
        }
      }
      const notes = document.getElementById("live-release-notes");
      if (notes && rel.body) {
        notes.textContent = rel.body.slice(0, 600);
      }
    })
    .catch(() => {});

  /* 12. Scroll entrance reveals */
  const reveals = document.querySelectorAll(".reveal");
  if (!reduceMotion && "IntersectionObserver" in window) {
    const revObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => revObs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }
})();

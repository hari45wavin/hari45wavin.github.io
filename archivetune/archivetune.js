(() => {
  /* 1. Interactive 5-Band Equalizer Demo */
  const presets = {
    flat: [0, 0, 0, 0, 0],
    bass: [6, 4, 0, -1, 1],
    vocal: [-2, 1, 5, 4, 0],
    night: [3, 1, 2, -2, -4]
  };

  const sliders = Array.from(document.querySelectorAll("[data-eq-idx]"));
  const presetBtns = Array.from(document.querySelectorAll("[data-eq-preset]"));

  function updateEqVisual(idx, val) {
    const num = Number(val);
    const valEl = document.getElementById(`eq-val-${idx}`);
    const barEl = document.getElementById(`eq-bar-${idx}`);
    if (valEl) valEl.textContent = `${num > 0 ? "+" : ""}${num} dB`;
    if (barEl) {
      const pct = Math.round(((num + 8) / 16) * 100);
      barEl.style.height = `${Math.max(10, Math.min(100, pct))}%`;
    }
  }

  sliders.forEach((slider) => {
    updateEqVisual(slider.dataset.eqIdx, slider.value);
    slider.addEventListener("input", () => {
      updateEqVisual(slider.dataset.eqIdx, slider.value);
      presetBtns.forEach((b) => b.classList.remove("is-active"));
    });
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const vals = presets[btn.dataset.eqPreset];
      if (!vals) return;
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      sliders.forEach((s, i) => {
        s.value = String(vals[i]);
        updateEqVisual(i, vals[i]);
      });
    });
  });

  /* 2. Synced Waterfall Lyrics click-to-seek preview */
  const lyricBtns = Array.from(document.querySelectorAll("[data-lyric]"));
  const lyricStatus = document.getElementById("lyric-status");
  lyricBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      lyricBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (lyricStatus) lyricStatus.textContent = `Seeking to ${btn.dataset.time} · LRCLib synced`;
    });
  });

  /* 3. Live GitHub Release download total enrichment */
  fetch("https://api.github.com/repos/hari45wavin/archivetune-desktop/releases/latest")
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !Array.isArray(rel.assets)) return;
      const total = rel.assets.reduce((acc, a) => acc + (a.download_count || 0), 0);
      if (total > 0) {
        document.querySelectorAll("[data-at-downloads]").forEach((el) => {
          el.textContent = total.toLocaleString();
        });
      }
      if (rel.tag_name) {
        document.querySelectorAll("[data-at-version]").forEach((el) => {
          el.textContent = rel.tag_name;
        });
      }
    })
    .catch(() => {});

  /* 4. Scroll reveals */
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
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

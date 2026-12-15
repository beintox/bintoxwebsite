/* Services page: loop the UI motion scenes while they are on screen.
   CSS does the choreography off `.is-on`; this file restarts it, types text and counts numbers. */
(() => {
  const scenes = [...document.querySelectorAll("[data-svc-anim]")];
  if (!scenes.length) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ON_MS = 7600;   // how long a cycle stays on
  const OFF_MS = 700;   // fade-out gap before the next cycle
  const fmt = new Intl.NumberFormat("en-US");

  const setCount = (el, value) => {
    const pad = Number(el.dataset.pad || 0);
    el.textContent = pad ? String(value).padStart(pad, "0") : fmt.format(value);
  };

  function reset(scene) {
    scene.classList.remove("is-on");
    scene.querySelectorAll("[data-type]").forEach((el) => { el.textContent = ""; });
    scene.querySelectorAll("[data-count]").forEach((el) => setCount(el, Number(el.dataset.count)));
  }

  function showFinal(scene) {
    scene.classList.add("is-on");
    scene.querySelectorAll("[data-type]").forEach((el) => { el.textContent = el.dataset.type; });
    scene.querySelectorAll("[data-count]").forEach((el) => setCount(el, Number(el.dataset.to)));
  }

  function play(scene, timers, frames) {
    scene.classList.add("is-on");

    scene.querySelectorAll("[data-type]").forEach((el) => {
      const text = el.dataset.type;
      const start = Number(el.dataset.d || 0) * 1000;
      [...text].forEach((_, i) => {
        timers.push(setTimeout(() => { el.textContent = text.slice(0, i + 1); }, start + i * 70));
      });
    });

    scene.querySelectorAll("[data-count]").forEach((el) => {
      const from = Number(el.dataset.count), to = Number(el.dataset.to);
      const delay = Number(el.dataset.d || 0) * 1000, dur = Number(el.dataset.ms || 1500);
      timers.push(setTimeout(() => {
        const t0 = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = el.dataset.ms ? p : 1 - Math.pow(1 - p, 3);
          setCount(el, Math.round(from + (to - from) * eased));
          if (p < 1) frames.push(requestAnimationFrame(tick));
        };
        frames.push(requestAnimationFrame(tick));
      }, delay));
    });
  }

  scenes.forEach((scene) => {
    if (reduced) { showFinal(scene); return; }
    let timers = [], frames = [], running = false;

    const stop = () => {
      running = false;
      timers.forEach(clearTimeout); frames.forEach(cancelAnimationFrame);
      timers = []; frames = [];
      reset(scene);
    };

    const cycle = () => {
      if (!running) return;
      timers.forEach(clearTimeout); frames.forEach(cancelAnimationFrame);
      timers = []; frames = [];
      reset(scene);
      void scene.offsetWidth; // let the reset state paint before replaying
      timers.push(setTimeout(() => {
        play(scene, timers, frames);
        timers.push(setTimeout(() => {
          scene.classList.remove("is-on");
          timers.push(setTimeout(cycle, OFF_MS));
        }, ON_MS));
      }, 60));
    };

    reset(scene);
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) { running = true; cycle(); }
      else if (!entry.isIntersecting && running) stop();
    }, { threshold: 0.3 }).observe(scene);
  });
})();

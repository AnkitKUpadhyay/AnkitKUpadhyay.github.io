// Install before first paint so a document-to-document transition can start at the tapped bubble.
(() => {
  if (["/about", "/about/", "/about/index.html"].includes(location.pathname)) {
    location.replace("/contact/" + location.search + location.hash);
    return;
  }
  const barePage = ["/news", "/publications", "/contact"].includes(location.pathname);
  if (barePage) {
    location.replace(location.pathname + "/" + location.search + location.hash);
    return;
  }
  const root = document.documentElement;
  const motionKey = "habitat-motion";
  const portalKey = "portfolio-entry-bubble";
  root.classList.add("with-js");
  function syncMotion() {
    let saved;
    try {
      saved = localStorage.getItem(motionKey);
    } catch {
      /* Private browsing. */
    }
    root.dataset.motion =
      saved === "paused" ||
      (saved !== "running" && matchMedia("(prefers-reduced-motion: reduce)").matches)
        ? "paused"
        : "running";
  }
  syncMotion();

  function legacyLink() {
    if (location.pathname !== "/" && location.pathname !== "/index.html") return;
    const aliases = {
      "#news": "/news/",
      "#background": "/news/",
      "#publications": "/publications/",
      "#research": "/publications/",
      "#about": "/contact/",
      "#contact": "/contact/",
    };
    const paper = location.hash.startsWith("#paper-");
    const target = paper ? "/publications/" : aliases[location.hash];
    if (target)
      location.replace(
        target + location.search + (paper || location.hash === "#contact" ? location.hash : ""),
      );
  }
  legacyLink();
  window.addEventListener("hashchange", legacyLink);

  function bubbleBounds(bubble) {
    const rect = (bubble.querySelector(".portal-glass") || bubble).getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      r: rect.width / 2,
    };
  }

  document.addEventListener("click", (event) => {
    const bubble = event.target.closest?.("a[data-bubble]");
    if (
      !bubble ||
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const origin = {
      path: bubble.pathname,
      ...bubbleBounds(bubble),
      time: Date.now(),
    };
    try {
      sessionStorage.setItem(portalKey, JSON.stringify(origin));
    } catch {
      /* Use the standard dissolve. */
    }
  });

  window.addEventListener("pagereveal", (event) => {
    syncMotion();
    const transition = event.viewTransition;
    if (!transition) return;
    // A redirect, rapid second navigation or reduced motion can skip the animation.
    transition.ready.catch(() => {});
    if (root.dataset.motion === "paused") {
      transition.skipTransition();
      return;
    }
    try {
      let origin = JSON.parse(sessionStorage.getItem(portalKey));
      sessionStorage.removeItem(portalKey);
      // On a return trip use the badge's current size, including after a phone rotation.
      const previous = window.navigation?.activation?.from?.url;
      const target =
        previous &&
        [...document.querySelectorAll("a[data-bubble]")].find(
          (link) => link.pathname === new URL(previous).pathname,
        );
      if (target) {
        origin = bubbleBounds(target);
        if (origin.y < 0 || origin.y > innerHeight) return;
      } else if (!origin || origin.path !== location.pathname || Date.now() - origin.time > 10000)
        return;
      root.style.setProperty("--portal-origin", origin.x + "px " + origin.y + "px");
      root.style.setProperty("--portal-radius", origin.r + "px");
      const direction = target ? "return-to-bubble" : "through-bubble";
      root.classList.add(direction);
      const clearOrigin = () => root.classList.remove(direction);
      transition.finished.then(clearOrigin, clearOrigin);
    } catch {
      /* Storage is optional for navigation. */
    }
  });
})();

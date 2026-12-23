(function () {
  var appScriptElement = document.currentScript;
  var toggle = document.querySelector(".nav-toggle");
  var searchToggle = document.querySelector("[data-mobile-search-open]");
  var navReturnFocus = toggle;
  var drawer = document.querySelector(".mobile-drawer");
  var backdrop = document.querySelector(".mobile-drawer-backdrop");
  var siteHeader = document.querySelector(".site-header");
  var navLinkSelector = ".site-nav a[data-nav-section], .mobile-drawer-links a[data-nav-section]";
  var desktopNavQuery = window.matchMedia ? window.matchMedia("(min-width: 1181px)") : null;
  var mobileHeaderQuery = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
  var compactHeaderEnterY = 132;
  var compactHeaderExitY = 48;
  var themeStorageKey = "pingfang_theme";
  var themeFoundationStylesheet = document.querySelector("[data-theme-foundation-stylesheet]");
  var themeStylesheet = document.querySelector("[data-theme-stylesheet]");
  var inkThemeStylesheet = document.querySelector("[data-ink-theme-stylesheet]");
  var validThemes = {
    "blue-pink-purple": true,
    "poster-magazine": true,
    "dunhuang-caisson": true,
    "digital-particles": true,
    "pixel-frog": true,
    "ink-wash": true,
    "immersive-dark": true
  };
  var themeSwitcherDocumentReady = false;
  var themeTransitionTimer = null;
  var activeThemeTransition = null;
  var themeApplySequence = 0;
  var themeSelectionSequence = 0;
  var pixelConfettiSource = appScriptElement ? appScriptElement.getAttribute("data-pixel-confetti-src") || "" : "";
  var pixelConfettiLoadPromise = null;
  var pixelThemeConfetti = null;
  var pixelParticleCanvas = null;
  var dunhuangTwoSource = appScriptElement ? appScriptElement.getAttribute("data-dunhuang-two-src") || "" : "";
  var liquidCinemaSource = appScriptElement ? appScriptElement.getAttribute("data-liquid-cinema-src") || "" : "";
  var liquidCinemaQueued = false;
  var liquidCinemaScript = null;
  var dunhuangTwoScript = null;
  var dunhuangCaisson = null;
  var backdropHideTimer = null;
  var drawerMotionTimer = null;
  var pageInertState = [];
  var modalSequence = 0;

  function authCookie(name) {
    if (window.MAC && window.MAC.Cookie && typeof window.MAC.Cookie.Get === "function") {
      return window.MAC.Cookie.Get(name);
    }

    var prefix = encodeURIComponent(name) + "=";
    var parts = document.cookie ? document.cookie.split(";") : [];
    for (var index = 0; index < parts.length; index += 1) {
      var part = parts[index].trim();
      if (part.indexOf(prefix) === 0) return decodeURIComponent(part.slice(prefix.length));
    }
    return "";
  }

  function hasMemberSession() {
    var userId = authCookie("user_id");
    return userId !== undefined && userId !== null && String(userId) !== "" && String(userId) !== "0";
  }

  function loadAuthScripts() {
    var markers = Array.prototype.slice.call(document.querySelectorAll("[data-auth-script]"));
    return markers
      .reduce(function (chain, marker) {
        return chain.then(function () {
          var source = marker.getAttribute("data-auth-script");
          if (!source || marker.dataset.authScriptLoaded === "true") return undefined;

          marker.dataset.authScriptLoaded = "true";
          return new Promise(function (resolve, reject) {
            var script = document.createElement("script");
            script.src = source;
            script.async = false;
            script.addEventListener("load", resolve, { once: true });
            script.addEventListener(
              "error",
              function () {
                reject(new Error("Failed to load member game script: " + source));
              },
              { once: true }
            );
            document.body.appendChild(script);
          });
        });
      }, Promise.resolve())
      .catch(function (error) {
        console.error(error);
      });
  }

  function syncAuthState() {
    var isMember = hasMemberSession();
    document.querySelectorAll("[data-auth-member]").forEach(function (element) {
      element.hidden = !isMember;
    });
    document.querySelectorAll("[data-auth-guest]").forEach(function (element) {
      element.hidden = isMember;
    });
    document.documentElement.setAttribute("data-auth-state", isMember ? "member" : "guest");
    if (isMember) loadAuthScripts();
  }

  syncAuthState();

  function setPageInert(isInert) {
    if (isInert) {
      if (pageInertState.length > 0) return;
      pageInertState = Array.prototype.slice
        .call(document.body.children)
        .filter(function (element) {
          return element !== drawer && element !== backdrop && element.tagName !== "SCRIPT" && element.tagName !== "STYLE";
        })
        .map(function (element) {
          var state = { element: element, wasInert: element.inert };
          element.inert = true;
          return state;
        });
      return;
    }

    pageInertState.forEach(function (state) {
      state.element.inert = state.wasInert;
    });
    pageInertState = [];
  }

  function trapDrawerFocus(event) {
    if (!drawer || !drawer.classList.contains("is-open")) return;
    trapResponsiveDialogFocus(drawer, event);
  }

  function clearBackdropHideTimer() {
    if (!backdropHideTimer) return;
    window.clearTimeout(backdropHideTimer);
    backdropHideTimer = null;
  }

  function finishBackdropClose(event) {
    if (!backdrop || (event && (event.target !== backdrop || event.propertyName !== "opacity"))) return;
    if (backdrop.classList.contains("is-visible")) return;
    clearBackdropHideTimer();
    backdrop.hidden = true;
  }

  function finishDrawerMotion(event) {
    if (!drawer || (event && (event.target !== drawer || event.propertyName !== "transform"))) return;
    if (drawerMotionTimer) {
      window.clearTimeout(drawerMotionTimer);
      drawerMotionTimer = null;
    }
    drawer.classList.remove("is-animating");
  }

  function scheduleDrawerMotion() {
    if (!drawer) return;
    if (drawerMotionTimer) {
      window.clearTimeout(drawerMotionTimer);
    }
    drawer.classList.add("is-animating");
    if (prefersReducedMotion()) {
      finishDrawerMotion();
      return;
    }
    drawerMotionTimer = window.setTimeout(finishDrawerMotion, 280);
  }

  function setNavOpen(isOpen, shouldRestoreFocus) {
    if (!toggle || !drawer) return;
    var wasOpen = drawer.classList.contains("is-open");
    if (wasOpen !== isOpen) {
      scheduleDrawerMotion();
      setPageInert(isOpen);
    }
    drawer.classList.toggle("is-open", isOpen);
    drawer.inert = !isOpen;
    drawer.setAttribute("aria-hidden", isOpen ? "false" : "true");
    toggle.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (searchToggle) searchToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    document.body.classList.toggle("mobile-nav-open", isOpen);
    if (backdrop) {
      clearBackdropHideTimer();
      if (isOpen) {
        backdrop.hidden = false;
        void backdrop.offsetWidth;
        backdrop.classList.add("is-visible");
      } else {
        backdrop.classList.remove("is-visible");
        if (backdrop.hidden || prefersReducedMotion()) {
          finishBackdropClose();
        } else {
          backdropHideTimer = window.setTimeout(finishBackdropClose, 260);
        }
      }
    }
    if (!isOpen && shouldRestoreFocus) {
      navReturnFocus.focus();
    }
  }

  function syncCompactMobileHeader() {
    if (!siteHeader || !mobileHeaderQuery) return;
    if (!mobileHeaderQuery.matches) {
      siteHeader.classList.remove("is-compact");
      return;
    }
    if (siteHeader.classList.contains("is-compact")) {
      if (window.scrollY < compactHeaderExitY) {
        siteHeader.classList.remove("is-compact");
      }
    } else if (window.scrollY > compactHeaderEnterY) {
      siteHeader.classList.add("is-compact");
    }
  }

  if (siteHeader && mobileHeaderQuery) {
    window.addEventListener("scroll", syncCompactMobileHeader, { passive: true });
    mobileHeaderQuery.addEventListener("change", syncCompactMobileHeader);
    syncCompactMobileHeader();
  }

  function normalizePath(path) {
    if (!path) return "/";
    return ("".concat(path).replace(/\/+$/, "") || "/").toLowerCase();
  }

  function currentNavSection() {
    if (window.maccms && window.maccms.mid === "3") return "topics";
    var currentPath = normalizePath(window.location.pathname);

    try {
      var currentUrl = new URL(window.location.href);
      var route = String(currentUrl.searchParams.get("route") || "").toLowerCase();
      if (route === "home") return "home";
      if (route === "topics" || route === "topic") return "topics";
      if (
        {
          categories: true,
          category: true,
          videos: true,
          search: true,
          detail: true,
          play: true,
          player: true,
          history: true,
          down: true,
          copyright: true,
          report: true
        }[route]
      ) {
        return "videos";
      }
      if (
        route === "games" ||
        route === "game-2048" ||
        route === "game-blockrain" ||
        route === "game-bamboo-cicada" ||
        route === "game-gomoku" ||
        route === "game-drawguess"
      ) {
        return "games";
      }
      if (route) return "";

      var moduleName = String(currentUrl.searchParams.get("m") || "").toLowerCase();
      var actionName = String(currentUrl.searchParams.get("ac") || "").toLowerCase();
      if (moduleName.indexOf("vod") !== -1 || actionName.indexOf("vod") !== -1) {
        return "videos";
      }
    } catch (error) {}

    if (currentPath.indexOf("/vod") !== -1 || /\/label\/(categories|videos|hot|history)(?:\/|$)/.test(currentPath)) {
      return "videos";
    }
    if (/\/label\/(games|game-2048|game-blockrain|game-bamboo-cicada|game-gomoku|game-drawguess)(?:\.html)?(?:\/|$)/.test(currentPath)) {
      return "games";
    }
    var homeLink = document.querySelector('.site-nav a[data-nav-section="home"], .mobile-drawer-links a[data-nav-section="home"]');
    if (homeLink) {
      try {
        if (normalizePath(new URL(homeLink.href, window.location.origin).pathname) === currentPath) {
          return "home";
        }
      } catch (error) {}
    }

    return currentPath === "/" || /\/index(?:\.php|\.html)?$/.test(currentPath) ? "home" : "";
  }

  function markCurrentNav() {
    var links = document.querySelectorAll(navLinkSelector);
    var section = currentNavSection();

    if (!links.length) return;

    links.forEach(function (link) {
      if (section && link.getAttribute("data-nav-section") === section) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function normalizeTheme(theme) {
    theme = String(theme || "").trim();
    return validThemes[theme] ? theme : "";
  }

  function themeFromOption(option) {
    var value = option.getAttribute("data-theme-option");
    if (value === "default") return "";
    return normalizeTheme(value);
  }

  function getStoredTheme() {
    try {
      return normalizeTheme(window.localStorage.getItem(themeStorageKey));
    } catch (error) {
      return "";
    }
  }

  function loadThemeStylesheet(stylesheet) {
    if (!stylesheet) return Promise.resolve();
    if (stylesheet.sheet) return Promise.resolve();
    if (stylesheet.pingfangLoadPromise) return stylesheet.pingfangLoadPromise;

    var href = stylesheet.getAttribute("data-href");
    if (!href) return Promise.resolve();

    stylesheet.pingfangLoadPromise = new Promise(function (resolve) {
      var timer = window.setTimeout(resolve, 5000);
      var finish = function () {
        window.clearTimeout(timer);
        resolve();
      };

      stylesheet.addEventListener("load", finish, { once: true });
      stylesheet.addEventListener("error", finish, { once: true });
      stylesheet.setAttribute("rel", "stylesheet");
      stylesheet.setAttribute("href", href);
    });

    return stylesheet.pingfangLoadPromise;
  }

  function ensureThemeStyles(theme) {
    theme = normalizeTheme(theme);
    if (!theme) return Promise.resolve();

    if (theme === "ink-wash") return loadThemeStylesheet(inkThemeStylesheet);

    var stylesheets = [loadThemeStylesheet(themeStylesheet)];
    if (theme === "blue-pink-purple" || theme === "poster-magazine") {
      stylesheets.push(loadThemeStylesheet(themeFoundationStylesheet));
    }
    return Promise.all(stylesheets);
  }

  function syncThemeControls(theme) {
    document.querySelectorAll("[data-theme-option]").forEach(function (option) {
      var isActive = themeFromOption(option) === theme;
      option.classList.toggle("is-active", isActive);
      option.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  function clearThemeTransition() {
    if (themeTransitionTimer) {
      window.clearTimeout(themeTransitionTimer);
      themeTransitionTimer = null;
    }
    document.documentElement.classList.remove("theme-transitioning");
  }

  function scheduleThemeTransition() {
    clearThemeTransition();
    document.documentElement.offsetWidth;
    document.documentElement.classList.add("theme-transitioning");
    themeTransitionTimer = window.setTimeout(clearThemeTransition, 240);
  }

  function resetPixelThemeParticles() {
    if (pixelThemeConfetti && typeof pixelThemeConfetti.reset === "function") {
      pixelThemeConfetti.reset();
    }
  }

  function loadPixelThemeConfetti() {
    if (window.confetti && typeof window.confetti.create === "function") {
      return Promise.resolve(true);
    }
    if (!pixelConfettiSource) return Promise.resolve(false);
    if (pixelConfettiLoadPromise) return pixelConfettiLoadPromise;

    pixelConfettiLoadPromise = new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src = pixelConfettiSource;
      script.async = true;
      script.dataset.pixelConfettiRuntime = "true";
      script.addEventListener(
        "load",
        function () {
          resolve(Boolean(window.confetti && typeof window.confetti.create === "function"));
        },
        { once: true }
      );
      script.addEventListener(
        "error",
        function () {
          pixelConfettiLoadPromise = null;
          script.remove();
          resolve(false);
        },
        { once: true }
      );
      document.body.appendChild(script);
    });

    return pixelConfettiLoadPromise;
  }

  function getPixelThemeConfetti() {
    if (pixelThemeConfetti) return pixelThemeConfetti;
    if (!document.body || !window.confetti || typeof window.confetti.create !== "function") return null;

    pixelParticleCanvas = document.createElement("canvas");
    pixelParticleCanvas.className = "pixel-edge-particles";
    pixelParticleCanvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(pixelParticleCanvas);

    try {
      pixelThemeConfetti = window.confetti.create(pixelParticleCanvas, {
        resize: true,
        useWorker: true,
        disableForReducedMotion: true
      });
    } catch (error) {
      pixelParticleCanvas.parentNode.removeChild(pixelParticleCanvas);
      pixelParticleCanvas = null;
    }

    return pixelThemeConfetti;
  }

  function firePixelEdgeBurst(emitter, origin, angle, index, particleCount) {
    emitter({
      particleCount: particleCount,
      angle: angle,
      spread: 18,
      startVelocity: particleCount === 2 ? 14 : 20,
      decay: 0.91,
      gravity: 0,
      ticks: 48,
      colors: ["#b9e84a", "#fff0c6", "#6f8128", "#ff8a78"],
      shapes: ["square"],
      scalar: index % 2 === 0 ? 0.64 : 0.48,
      flat: true,
      origin: origin
    });
  }

  function launchPixelThemeParticles() {
    if (prefersReducedMotion() || document.visibilityState === "hidden") return;
    loadPixelThemeConfetti().then(function (isReady) {
      if (!isReady || prefersReducedMotion() || document.visibilityState === "hidden" || document.documentElement.getAttribute("data-theme") !== "pixel-frog") {
        return;
      }

      var emitter = getPixelThemeConfetti();
      if (!emitter) return;

      emitter.reset();
      var isCompact = window.innerWidth <= 760;
      var positions = isCompact ? [0.2, 0.5, 0.8] : [0.12, 0.31, 0.5, 0.69, 0.88];
      var particleCount = isCompact ? 2 : 3;

      positions.forEach(function (position, index) {
        firePixelEdgeBurst(emitter, { x: 0.005, y: position }, 0, index, particleCount);
        firePixelEdgeBurst(emitter, { x: 0.995, y: position }, 180, index, particleCount);
        firePixelEdgeBurst(emitter, { x: position, y: 0.005 }, 270, index, particleCount);
        firePixelEdgeBurst(emitter, { x: position, y: 0.995 }, 90, index, particleCount);
      });
    });
  }

  function createDunhuangCaisson() {
    var element = document.createElement("div");
    element.className = "dunhuang-caisson-motion";
    element.setAttribute("aria-hidden", "true");
    var two = new window.Two({ type: window.Two.Types.svg, width: 240, height: 240 }).appendTo(element);
    two.renderer.domElement.setAttribute("viewBox", "0 0 240 240");
    two.renderer.domElement.setAttribute("focusable", "false");
    var outer = two.makeGroup();
    var petals = two.makeGroup();
    outer.className = "caisson-outer";
    petals.className = "caisson-petals";

    [108, 100].forEach(function (radius) {
      var ring = two.makeCircle(0, 0, radius);
      ring.noFill();
      ring.stroke = "#c89b4a";
      ring.linewidth = radius === 108 ? 1.4 : 0.6;
      outer.add(ring);
    });
    for (var index = 0; index < 16; index += 1) {
      var angle = (index * Math.PI) / 8;
      var bead = two.makeCircle(Math.sin(angle) * 104, Math.cos(angle) * 104, 2);
      bead.fill = "#e8d9b7";
      bead.noStroke();
      outer.add(bead);
    }
    for (var petalIndex = 0; petalIndex < 8; petalIndex += 1) {
      var petalAngle = (petalIndex * Math.PI) / 4;
      var petal = two.makeEllipse(Math.sin(petalAngle) * 57, -Math.cos(petalAngle) * 57, 17, 36);
      petal.rotation = petalAngle;
      petal.fill = petalIndex % 2 === 0 ? "#2f6174" : "#4a644d";
      petal.stroke = "#c89b4a";
      petal.linewidth = 1.2;
      petals.add(petal);
    }
    var star = two.makeStar(0, 0, 27, 45, 8);
    star.fill = "#a33f2c";
    star.stroke = "#e8d9b7";
    star.linewidth = 1;
    var center = two.makeCircle(0, 0, 16);
    center.fill = "#17120d";
    center.stroke = "#c89b4a";
    center.linewidth = 2;
    var jewel = two.makePolygon(0, 0, 8, 4);
    jewel.fill = "#c89b4a";
    jewel.noStroke();
    var ornament = two.makeGroup(outer, petals, star, center, jewel);
    ornament.translation.set(120, 120);
    two.update();
    return element;
  }

  function syncDunhuangCaisson() {
    var carousel = document.querySelector(".hero-carousel");
    var isActive = carousel && document.documentElement.getAttribute("data-theme") === "dunhuang-caisson" && !prefersReducedMotion();
    if (dunhuangCaisson) dunhuangCaisson.hidden = !isActive;
    if (!isActive || document.hidden || !dunhuangTwoSource) return;

    if (!window.Two) {
      if (dunhuangTwoScript) return;
      dunhuangTwoScript = document.createElement("script");
      dunhuangTwoScript.src = dunhuangTwoSource;
      dunhuangTwoScript.async = true;
      dunhuangTwoScript.addEventListener("load", syncDunhuangCaisson, { once: true });
      dunhuangTwoScript.addEventListener(
        "error",
        function () {
          dunhuangTwoScript.remove();
          dunhuangTwoScript = null;
        },
        { once: true }
      );
      document.body.appendChild(dunhuangTwoScript);
      return;
    }

    if (!dunhuangCaisson) dunhuangCaisson = createDunhuangCaisson();
    if (dunhuangCaisson.parentNode !== carousel) carousel.appendChild(dunhuangCaisson);
  }

  function queueLiquidCinema() {
    if (!liquidCinemaSource || liquidCinemaScript || liquidCinemaQueued || !window.WebGL2RenderingContext) return;
    liquidCinemaQueued = true;

    function load() {
      liquidCinemaQueued = false;
      if (document.documentElement.getAttribute("data-theme") || prefersReducedMotion()) return;
      liquidCinemaScript = document.createElement("script");
      liquidCinemaScript.src = liquidCinemaSource;
      liquidCinemaScript.async = true;
      liquidCinemaScript.addEventListener(
        "error",
        function () {
          liquidCinemaScript.remove();
          liquidCinemaScript = null;
        },
        { once: true }
      );
      document.head.appendChild(liquidCinemaScript);
    }

    if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 1500 });
    else window.setTimeout(load, 0);
  }

  function applyTheme(theme, shouldPersist) {
    theme = normalizeTheme(theme);
    var applySequence = ++themeApplySequence;
    var selectionSequence = themeSelectionSequence;
    var currentTheme = document.documentElement.getAttribute("data-theme") || "";
    if (activeThemeTransition) {
      activeThemeTransition.skipTransition();
      activeThemeTransition = null;
    }
    clearThemeTransition();
    if (shouldPersist) {
      resetPixelThemeParticles();
    }

    function updateTheme() {
      if (applySequence !== themeApplySequence || selectionSequence !== themeSelectionSequence) return;
      if (theme) {
        document.documentElement.setAttribute("data-theme", theme);
      } else {
        document.documentElement.removeAttribute("data-theme");
      }

      if (shouldPersist) {
        try {
          if (theme) {
            window.localStorage.setItem(themeStorageKey, theme);
          } else {
            window.localStorage.removeItem(themeStorageKey);
          }
        } catch (error) {}
      }

      syncThemeControls(theme);
      syncDunhuangCaisson();
      if (!theme) queueLiquidCinema();

      if (shouldPersist && theme === "pixel-frog" && !prefersReducedMotion()) {
        window.requestAnimationFrame(function () {
          if (
            applySequence === themeApplySequence &&
            selectionSequence === themeSelectionSequence &&
            document.documentElement.getAttribute("data-theme") === "pixel-frog"
          ) {
            launchPixelThemeParticles();
          }
        });
      }
    }

    if (!shouldPersist || prefersReducedMotion() || currentTheme === theme) {
      updateTheme();
      return;
    }

    // Keep the live stacking order when content can sit under navigation.
    if (window.scrollY === 0 && !document.body.classList.contains("mobile-nav-open") && typeof document.startViewTransition === "function") {
      try {
        var transition = document.startViewTransition(updateTheme);
        activeThemeTransition = transition;
        transition.ready.catch(function () {});
        transition.updateCallbackDone.catch(function () {});
        transition.finished
          .catch(function () {})
          .then(function () {
            if (activeThemeTransition === transition) activeThemeTransition = null;
          });
        return;
      } catch (error) {}
    }

    scheduleThemeTransition();
    updateTheme();
  }

  function setThemeSwitcherOpen(switcher, isOpen, shouldRestoreFocus) {
    var trigger = switcher.querySelector("[data-theme-switcher-trigger]");
    var menu = switcher.querySelector("[data-theme-switcher-menu]");
    if (!trigger || !menu) return;

    trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    menu.hidden = !isOpen;
    switcher.classList.toggle("is-open", isOpen);
    if (!isOpen && shouldRestoreFocus) {
      trigger.focus();
    }
  }

  function closeThemeSwitchers() {
    document.querySelectorAll("[data-theme-switcher]").forEach(function (switcher) {
      setThemeSwitcherOpen(switcher, false);
    });
  }

  function initThemeSwitchers(root) {
    var scope = root || document;
    var storedTheme = getStoredTheme();
    ensureThemeStyles(storedTheme);
    applyTheme(storedTheme, false);

    scope.querySelectorAll("[data-theme-switcher]").forEach(function (switcher) {
      if (switcher.dataset.themeSwitcherReady === "true") return;
      switcher.dataset.themeSwitcherReady = "true";

      var trigger = switcher.querySelector("[data-theme-switcher-trigger]");
      if (trigger) {
        trigger.addEventListener("click", function () {
          var isOpen = trigger.getAttribute("aria-expanded") !== "true";
          closeThemeSwitchers();
          setThemeSwitcherOpen(switcher, isOpen);
        });
      }
    });

    scope.querySelectorAll("[data-theme-option]").forEach(function (option) {
      if (option.dataset.themeOptionReady === "true") return;
      option.dataset.themeOptionReady = "true";

      option.addEventListener("click", function () {
        var theme = themeFromOption(option);
        var selectionSequence = ++themeSelectionSequence;
        var switcher = option.closest("[data-theme-switcher]");
        if (switcher) {
          setThemeSwitcherOpen(switcher, false, true);
        } else {
          closeThemeSwitchers();
        }
        ensureThemeStyles(theme).then(function () {
          if (selectionSequence !== themeSelectionSequence) return;
          applyTheme(theme, true);
        });
      });
    });

    if (!themeSwitcherDocumentReady) {
      themeSwitcherDocumentReady = true;
      document.addEventListener("click", function (event) {
        if (!event.target.closest("[data-theme-switcher]")) {
          closeThemeSwitchers();
        }
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          var switcher = document.querySelector("[data-theme-switcher].is-open");
          if (switcher) {
            event.preventDefault();
            setThemeSwitcherOpen(switcher, false, true);
          }
        }
      });
    }
  }

  if (toggle && drawer) {
    if (!toggle.getAttribute("aria-controls")) {
      toggle.setAttribute("aria-controls", "mobileDrawer");
    }
    if (!toggle.hasAttribute("aria-expanded")) {
      toggle.setAttribute("aria-expanded", "false");
    }
    drawer.addEventListener("transitionend", finishDrawerMotion);
    if (backdrop) {
      backdrop.addEventListener("transitionend", finishBackdropClose);
    }

    toggle.addEventListener("click", function () {
      navReturnFocus = toggle;
      var isOpen = !toggle.classList.contains("is-open");
      setNavOpen(isOpen);
      if (isOpen) {
        var firstLink = drawer.querySelector("a, button");
        if (firstLink) firstLink.focus();
      }
    });

    if (searchToggle) {
      searchToggle.addEventListener("click", function () {
        setNavOpen(true);
        navReturnFocus = searchToggle;
        var searchInput = drawer.querySelector('input[name="wd"]');
        if (searchInput) searchInput.focus();
      });
    }

    document.querySelectorAll("[data-mobile-nav-close]").forEach(function (control) {
      control.addEventListener("click", function () {
        setNavOpen(false, true);
      });
    });

    drawer.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (link) {
        setNavOpen(false);
      }
    });
  }

  if (toggle && drawer) {
    document.addEventListener("keydown", function (event) {
      trapDrawerFocus(event);
      if (event.key === "Escape" && drawer.classList.contains("is-open")) {
        setNavOpen(false, true);
      }
    });

    if (desktopNavQuery) {
      // Hiding a focused input can blur it before the media-query listener runs.
      siteHeader.addEventListener("focusout", function (event) {
        if (event.relatedTarget) return;
        var focusedControl = event.target;
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            if (desktopNavQuery.matches || focusedControl.getClientRects().length) return;
            var nextControl = focusedControl.closest(".header-search") && mobileHeaderQuery.matches ? searchToggle : toggle;
            nextControl.focus({ preventScroll: true });
          });
        });
      });
      desktopNavQuery.addEventListener("change", function (event) {
        if (event.matches) {
          var wasOpen = drawer.classList.contains("is-open");
          setNavOpen(false);
          if (wasOpen) siteHeader.querySelector(".brand").focus({ preventScroll: true });
        } else {
          closeThemeSwitchers();
        }
      });
    }
  }

  markCurrentNav();

  function initSearchForms(root) {
    var scope = root || document;
    scope.querySelectorAll("form").forEach(function (form) {
      if (form.dataset.searchReady === "true" || form.hasAttribute("data-page-jump")) return;

      var input = form.querySelector('input[name="wd"]');
      if (!input) return;

      form.dataset.searchReady = "true";
      input.addEventListener("input", function () {
        input.setCustomValidity("");
        input.removeAttribute("aria-invalid");
      });
      form.addEventListener("submit", function (event) {
        if (input.value.trim().length === 0) {
          event.preventDefault();
          input.setCustomValidity("请输入搜索内容");
          input.setAttribute("aria-invalid", "true");
          input.focus();
          input.reportValidity();
        } else {
          input.setCustomValidity("");
          input.removeAttribute("aria-invalid");
          if (form.closest(".mobile-drawer")) {
            setNavOpen(false);
          }
        }
      });
    });
  }

  var siteNoticeTimer = null;

  function showSiteNotice(message, status) {
    var container = document.querySelector(".login-page .login-heading") || document.body;
    var notice = document.querySelector("[data-site-notice]");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "site-notice";
      notice.setAttribute("data-site-notice", "");
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
    }
    if (notice.parentNode !== container) container.appendChild(notice);

    notice.textContent = message || "操作成功";
    notice.classList.toggle("is-error", status === "error");
    notice.classList.remove("is-visible");

    window.clearTimeout(siteNoticeTimer);
    window.requestAnimationFrame(function () {
      notice.classList.add("is-visible");
    });
    siteNoticeTimer = window.setTimeout(function () {
      notice.classList.remove("is-visible");
    }, 2400);
  }

  function normalizeHomeUrl(url) {
    var target = (url || "").trim();
    if (target) return target;
    if (window.maccms && window.maccms.path) return window.maccms.path;
    return "/";
  }

  function queueSiteNotice(message, status) {
    try {
      window.sessionStorage.setItem(
        "pingfang_site_notice",
        JSON.stringify({
          message: message,
          status: status
        })
      );
    } catch (error) {
      showSiteNotice(message, status);
    }
  }

  function removeQueuedSiteNotice() {
    try {
      window.sessionStorage.removeItem("pingfang_site_notice");
    } catch (error) {}
  }

  function showQueuedSiteNotice() {
    var raw;
    try {
      raw = window.sessionStorage.getItem("pingfang_site_notice");
    } catch (error) {
      return;
    }
    if (!raw) return;

    removeQueuedSiteNotice();
    try {
      var data = JSON.parse(raw);
      showSiteNotice(data.message, data.status);
    } catch (error) {
      removeQueuedSiteNotice();
    }
  }

  function setLoginSubmitting(form, isSubmitting) {
    var button = form.querySelector('[type="submit"]');
    form.dataset.loginSubmitting = isSubmitting ? "true" : "false";
    if (!button) return;
    if (isSubmitting) {
      button.setAttribute("data-label", button.textContent);
      button.textContent = "登录中";
      button.disabled = true;
    } else {
      button.textContent = button.getAttribute("data-label") || "登录";
      button.disabled = false;
    }
  }

  function loginReturnUrl(form) {
    var fallback = normalizeHomeUrl(form.getAttribute("data-success-redirect"));
    var current = new URL(window.location.href);
    var returnUrl = current.searchParams.get("redirect") || document.referrer;
    if (!returnUrl) return fallback;

    try {
      var target = new URL(returnUrl, current);
      current.searchParams.delete("redirect");
      current.hash = "";
      var destination = new URL(target.href);
      destination.searchParams.delete("redirect");
      destination.hash = "";
      if (target.origin === current.origin && destination.href !== current.href && !/\/(?:login|logout)(?:\.|\/|$)/i.test(target.pathname)) return target.href;
    } catch (error) {}
    return fallback;
  }

  function refreshLoginVerify(scope) {
    var image = scope.querySelector(".mac_verify_img");
    var preview = scope.querySelector(".login-captcha-preview");
    var input = scope.querySelector('input[name="verify"]:not([type="hidden"])');
    if (input) input.value = "";
    if (image) {
      var url = new URL(image.src, window.location.href);
      url.searchParams.set("_", String(Date.now()));
      image.src = url.href;
    }
    if (preview) {
      var codes = ["6B8Y", "K4M9", "P7X2", "R5N8"];
      var currentIndex = codes.indexOf(preview.textContent.trim());
      preview.textContent = codes[(currentIndex + 1) % codes.length];
      preview.setAttribute("aria-label", "验证码 " + preview.textContent.split("").join(" "));
    }
    return input;
  }

  function initLoginForms(root, signal) {
    var scope = root || document;
    scope.querySelectorAll("[data-login-form]").forEach(function (form) {
      if (form.dataset.loginReady === "true") return;
      form.dataset.loginReady = "true";
      var error = form.querySelector("[data-login-error]");
      var requestController;

      function fail(message) {
        setLoginSubmitting(form, false);
        error.textContent = message;
        error.hidden = false;
        var verify = refreshLoginVerify(form);
        error.scrollIntoView({ block: "nearest" });
        (verify || error).focus({ preventScroll: true });
      }

      if (signal) {
        signal.addEventListener(
          "abort",
          function () {
            if (requestController) requestController.abort();
          },
          { once: true }
        );
      }

      form.addEventListener(
        "submit",
        function (event) {
          event.preventDefault();
          if (form.dataset.loginSubmitting === "true") return;

          if (!window.fetch || !window.FormData) {
            fail("当前浏览器不支持快捷登录，请更换浏览器后重试");
            return;
          }

          error.hidden = true;
          error.textContent = "";
          setLoginSubmitting(form, true);
          var controller = new AbortController();
          requestController = controller;
          var timer = window.setTimeout(function () {
            controller.abort();
          }, 10000);
          Promise.resolve()
            .then(function () {
              return window.fetch(form.action, {
                method: (form.method || "post").toUpperCase(),
                body: new FormData(form),
                credentials: "same-origin",
                signal: controller.signal,
                headers: {
                  "X-Requested-With": "XMLHttpRequest",
                  Accept: "application/json"
                }
              });
            })
            .then(function (response) {
              return response.json();
            })
            .then(function (data) {
              if (controller.signal.aborted) return;
              var isSuccess = String(data.code) === "1";
              var message = data.msg || (isSuccess ? "登录成功" : "登录失败");

              if (isSuccess) {
                queueSiteNotice(message, "success");
                window.location.href = loginReturnUrl(form);
                return;
              }

              fail(message);
            })
            .catch(function () {
              if (signal && signal.aborted) return;
              fail(controller.signal.aborted ? "登录请求超时，请重试" : "登录请求失败，请稍后重试");
            })
            .finally(function () {
              window.clearTimeout(timer);
            });
        },
        { signal: signal }
      );
    });
  }

  function initLoginControls(root) {
    var scope = root || document;

    scope.querySelectorAll("[data-password-toggle]").forEach(function (button) {
      if (button.dataset.loginControlReady === "true") return;
      var input = document.getElementById(button.getAttribute("aria-controls") || "");
      if (!input) return;
      button.dataset.loginControlReady = "true";

      button.addEventListener("click", function () {
        var shouldShow = input.type === "password";
        input.type = shouldShow ? "text" : "password";
        button.setAttribute("aria-pressed", shouldShow ? "true" : "false");
        button.setAttribute("aria-label", shouldShow ? "隐藏密码" : "显示密码");
        input.focus({ preventScroll: true });
      });
    });

    scope.querySelectorAll("[data-verify-refresh]").forEach(function (button) {
      if (button.dataset.loginControlReady === "true") return;
      button.dataset.loginControlReady = "true";

      button.addEventListener("click", function () {
        refreshLoginVerify(button.closest(".login-field"));
      });
    });
  }

  function initLoginGlass(root) {
    var scope = root || document;

    scope.querySelectorAll("[data-login-glass]").forEach(function (panel) {
      if (panel.dataset.loginGlassReady === "true") return;
      panel.dataset.loginGlassReady = "true";

      var page = panel.closest(".login-page");
      var setMotionState = function (isRunning) {
        var state = isRunning ? "running" : "paused";
        panel.dataset.loginMotion = state;
        if (page) page.dataset.loginMotion = state;
      };

      if ("IntersectionObserver" in window) {
        var observer = new IntersectionObserver(
          function (entries) {
            setMotionState(Boolean(entries[0] && entries[0].isIntersecting));
            if (!panel.isConnected) observer.disconnect();
          },
          { threshold: 0.08 }
        );
        observer.observe(panel);
      }

      var highlight = panel.querySelector(".login-glass-highlight");
      var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!highlight || !finePointer || reduceMotion) return;

      var pointerFrame = 0;
      var pointerPosition = null;
      var highlightSize = highlight.offsetWidth || 340;
      var renderHighlight = function () {
        pointerFrame = 0;
        if (!pointerPosition || !panel.isConnected) return;
        var bounds = panel.getBoundingClientRect();
        var x = pointerPosition.x - bounds.left - panel.clientLeft - highlightSize / 2;
        var y = pointerPosition.y - bounds.top - panel.clientTop - highlightSize / 2;
        highlight.style.transform = "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0)";
      };
      var requestHighlightRender = function () {
        if (!pointerPosition || pointerFrame) return;
        pointerFrame = window.requestAnimationFrame(renderHighlight);
      };
      var trackPointer = function (event) {
        if (!panel.isConnected || (event.pointerType && event.pointerType !== "mouse")) return;
        pointerPosition = { x: event.clientX, y: event.clientY };
        panel.dataset.loginPointer = "active";
        requestHighlightRender();
      };
      var hideHighlight = function () {
        delete panel.dataset.loginPointer;
      };

      window.addEventListener("pointermove", trackPointer, { passive: true });
      window.addEventListener("scroll", requestHighlightRender, { passive: true });
      window.addEventListener("resize", requestHighlightRender);
      window.addEventListener("blur", hideHighlight);
      document.documentElement.addEventListener("pointerleave", hideHighlight);
    });
  }

  function logoutRedirect(link) {
    return link.getAttribute("data-logout-redirect") || normalizeHomeUrl("");
  }

  function completeLogout(link) {
    queueSiteNotice("已退出登录", "success");
    window.location.href = logoutRedirect(link);
  }

  function initLogoutLinks(root) {
    var scope = root || document;
    scope.querySelectorAll("[data-logout-link]").forEach(function (link) {
      if (link.dataset.logoutReady === "true") return;
      link.dataset.logoutReady = "true";

      link.addEventListener("click", function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();

        var logoutUrl = link.getAttribute("href");
        if (!logoutUrl || !window.fetch) {
          showSiteNotice("当前浏览器不支持安全退出，请更换浏览器后重试", "error");
          return;
        }

        fetch(logoutUrl, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "X-Requested-With": "XMLHttpRequest",
            Accept: "application/json"
          }
        })
          .then(function (response) {
            return response.json();
          })
          .then(function (data) {
            if (data && String(data.code) === "1") {
              completeLogout(link);
              return;
            }
            showSiteNotice((data && data.msg) || "退出失败，请稍后重试", "error");
          })
          .catch(function () {
            showSiteNotice("退出请求失败，请稍后重试", "error");
          });
      });
    });
  }

  var favoritePrefix = "pingfang_favorite_";
  var pendingFavoriteButton = null;
  var pendingFavoriteTimer = null;
  var favoriteAjaxReady = false;

  function getFavoriteLabel(button) {
    return button.querySelector("[data-favorite-label]") || button;
  }

  function favoriteKey(button) {
    return (
      favoritePrefix +
      (button.getAttribute("data-mid") || "0") +
      "_" +
      (button.getAttribute("data-type") || "2") +
      "_" +
      (button.getAttribute("data-id") || "0")
    );
  }

  function setFavoriteCache(button) {
    try {
      window.localStorage.setItem(favoriteKey(button), "1");
    } catch (error) {}
  }

  function hasFavoriteCache(button) {
    try {
      return window.localStorage.getItem(favoriteKey(button)) === "1";
    } catch (error) {
      return false;
    }
  }

  function setFavoriteButtonState(button, isFavorited) {
    var label = getFavoriteLabel(button);
    var defaultLabel = button.getAttribute("data-favorite-label") || "收藏";
    var savedLabel = button.getAttribute("data-favorite-saved-label") || "已收藏";

    button.classList.toggle("is-favorited", isFavorited);
    button.classList.remove("is-loading");
    button.dataset.favoriteState = isFavorited ? "saved" : "";
    button.dataset.favoriteLoading = "false";
    button.setAttribute("aria-pressed", isFavorited ? "true" : "false");
    label.textContent = isFavorited ? savedLabel : defaultLabel;
  }

  function completeFavorite(button, message) {
    if (!button) return;
    window.clearTimeout(pendingFavoriteTimer);
    pendingFavoriteButton = null;
    setFavoriteCache(button);
    setFavoriteButtonState(button, true);
    showSiteNotice(message || "收藏成功，已加入收藏页", "success");
  }

  function failFavorite(button, message) {
    if (!button) return;
    window.clearTimeout(pendingFavoriteTimer);
    pendingFavoriteButton = null;
    setFavoriteButtonState(button, false);
    showSiteNotice(message || "收藏失败，请稍后重试", "error");
  }

  function parseAjaxResponse(xhr, data) {
    if (data && typeof data === "object") return data;
    if (xhr && xhr.responseJSON) return xhr.responseJSON;
    try {
      return JSON.parse((xhr && xhr.responseText) || data || "{}");
    } catch (error) {
      return {};
    }
  }

  function isFavoriteAjax(settings) {
    var url = settings && settings.url ? String(settings.url) : "";
    var data = settings && settings.data;
    var type = typeof data === "string" ? new URLSearchParams(data).get("type") : data && data.type;
    return url.indexOf("ajax_ulog") !== -1 && (String(type) === "2" || url.indexOf("type=2") !== -1 || url.indexOf("type%3D2") !== -1);
  }

  function attachFavoriteAjaxFeedback() {
    if (favoriteAjaxReady || !window.jQuery) return;
    favoriteAjaxReady = true;

    window.jQuery(document).ajaxSuccess(function (event, xhr, settings, data) {
      if (!pendingFavoriteButton || !isFavoriteAjax(settings)) return;
      var response = parseAjaxResponse(xhr, data);
      if (String(response.code) === "1") {
        completeFavorite(pendingFavoriteButton, response.msg || "收藏成功，已加入收藏页");
      } else {
        failFavorite(pendingFavoriteButton, response.msg || "收藏失败，请稍后重试");
      }
    });

    window.jQuery(document).ajaxError(function (event, xhr, settings) {
      if (!pendingFavoriteButton || !isFavoriteAjax(settings)) return;
      failFavorite(pendingFavoriteButton, "收藏失败，请稍后重试");
    });
  }

  function clearFavoriteCache() {
    try {
      for (var index = window.localStorage.length - 1; index >= 0; index -= 1) {
        var key = window.localStorage.key(index);
        if (key && key.indexOf(favoritePrefix) === 0) {
          window.localStorage.removeItem(key);
        }
      }
    } catch (error) {}

    document.querySelectorAll("[data-favorite-action]").forEach(function (button) {
      setFavoriteButtonState(button, false);
    });
  }

  function initFavoriteButtons(root) {
    var scope = root || document;
    attachFavoriteAjaxFeedback();

    scope.querySelectorAll("[data-favorite-action]").forEach(function (button) {
      if (button.dataset.favoriteReady === "true") return;
      button.dataset.favoriteReady = "true";
      if (hasFavoriteCache(button)) {
        setFavoriteButtonState(button, true);
      }

      button.addEventListener("click", function (event) {
        if (button.dataset.favoriteState === "saved") {
          event.preventDefault();
          event.stopImmediatePropagation();
          showSiteNotice("已收藏，可在收藏页查看", "success");
          return;
        }

        if (button.dataset.favoriteLoading === "true") {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }

        pendingFavoriteButton = button;
        button.dataset.favoriteLoading = "true";
        button.classList.add("is-loading");
        getFavoriteLabel(button).textContent = "收藏中…";
        window.clearTimeout(pendingFavoriteTimer);
        pendingFavoriteTimer = window.setTimeout(function () {
          failFavorite(button, "收藏请求超时，请稍后重试");
        }, 10000);
      });
    });
  }

  var pageJumpFormsReady = false;

  function pageJumpTarget(form, page) {
    var template = form.getAttribute("data-page-template") || "";
    if (template.indexOf("__PAGE__") !== -1) {
      return template.replace(/__PAGE__/g, String(page));
    }

    try {
      var targetUrl = new URL(window.location.href);
      targetUrl.searchParams.set("page", String(page));
      return targetUrl.toString();
    } catch (error) {
      return window.location.href;
    }
  }

  function initPageJumpForms() {
    if (pageJumpFormsReady) return;
    pageJumpFormsReady = true;

    document.addEventListener("submit", function (event) {
      var form = event.target;
      if (form && form.closest && (!form.hasAttribute || !form.hasAttribute("data-page-jump"))) {
        form = form.closest("[data-page-jump]");
      }
      if (!form || !form.hasAttribute || !form.hasAttribute("data-page-jump")) return;

      event.preventDefault();
      var input = form.querySelector(".page-jump-input");
      if (!input) return;

      var max = parseInt(input.getAttribute("max"), 10) || 1;
      var value = parseInt(input.value, 10) || 1;
      var page = Math.min(Math.max(value, 1), max);
      input.value = String(page);

      var target = pageJumpTarget(form, page);
      window.location.href = target;
    });
  }

  function initHomeEmptyStates(root) {
    var scope = root || document;
    scope.querySelectorAll("[data-home-empty-container], [data-empty-container]").forEach(function (container) {
      var itemSelector = container.getAttribute("data-empty-item");
      var emptyState = container.querySelector("[data-home-empty-state], [data-empty-state]");
      if (!itemSelector || !emptyState) return;

      var isEmpty = !container.querySelector(itemSelector);
      emptyState.hidden = !isEmpty;
      container.classList.toggle("is-empty", isEmpty);
    });
  }

  function syncActiveSelectionSemantics(root) {
    var scope = root || document;
    scope.querySelectorAll(".filter-options a").forEach(function (link) {
      if (link.classList.contains("is-active")) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function initHomeLatestTabs() {
    var shelf = document.querySelector(".home-shelf-latest");
    if (!shelf) return;

    var tabNav = shelf.querySelector(".home-shelf-tabs");
    if (!tabNav) return;

    var tabControls = Array.prototype.slice.call(tabNav.querySelectorAll("button[data-home-tab]"));
    var panels = Array.prototype.slice.call(shelf.querySelectorAll(".home-shelf-rail[data-home-tab]"));
    if (!tabControls.length || !panels.length) return;

    initHomeEmptyStates(shelf);

    var valid = {};
    var panelMap = {};
    var controlMap = {};
    var tabAnimations = [];
    var tabMotionSequence = 0;

    panels.forEach(function (panel) {
      var key = panel.getAttribute("data-home-tab");
      if (key) {
        panelMap[key] = panel;
      }
    });

    tabControls = tabControls.filter(function (control, tabIndex) {
      var key = control.getAttribute("data-home-tab");
      var panel = key ? panelMap[key] : null;
      var keepEmptyPanel = tabIndex === 0 || key === "all";
      var isAvailable = Boolean(panel && (keepEmptyPanel || panel.querySelector(".home-shelf-card")));
      control.hidden = !isAvailable;
      if (!isAvailable) {
        if (panel) {
          panel.hidden = true;
          panel.setAttribute("aria-hidden", "true");
        }
        return false;
      }

      control.id = control.id || "latest-tab-" + tabIndex;
      valid[key] = true;
      controlMap[key] = control;
      panel.setAttribute("aria-labelledby", control.id);
      return true;
    });
    if (!tabControls.length) return;

    function tabFromUrl() {
      try {
        return new URL(window.location.href).searchParams.get("latest") || "";
      } catch (error) {
        return "";
      }
    }

    function getInitialTab() {
      var requested = tabFromUrl();
      if (valid[requested]) return requested;
      var active = tabNav.querySelector("button[data-home-tab].is-active");
      return active ? active.getAttribute("data-home-tab") : "";
    }

    function updateTabUrl(target, replace) {
      if (!window.history || !window.history.pushState) return;
      try {
        var nextUrl = new URL(window.location.href);
        var defaultKey = tabControls[0].getAttribute("data-home-tab") || "all";
        if (target === defaultKey) {
          nextUrl.searchParams.delete("latest");
        } else {
          nextUrl.searchParams.set("latest", target);
        }
        var nextLocation = nextUrl.pathname + nextUrl.search + nextUrl.hash;
        window.history[replace ? "replaceState" : "pushState"]({}, "", nextLocation);
      } catch (error) {}
    }

    function clearTabMotion() {
      tabMotionSequence += 1;
      tabAnimations.forEach(function (animation) {
        animation.cancel();
      });
      tabAnimations = [];
      shelf.style.removeProperty("height");
      shelf.style.removeProperty("overflow");
    }

    function applyTab(tabKey, writeUrl, replaceUrl, shouldAnimate) {
      var target = valid[tabKey] ? tabKey : tabControls[0] ? tabControls[0].getAttribute("data-home-tab") : "";
      if (!target) return;
      var previousPanel = panels.find(function (panel) {
        return !panel.hidden;
      });
      var activePanel = panelMap[target];
      var animate =
        shouldAnimate &&
        previousPanel !== activePanel &&
        !prefersReducedMotion() &&
        typeof activePanel.animate === "function" &&
        typeof shelf.animate === "function";
      var previousHeight = animate ? shelf.getBoundingClientRect().height : 0;
      clearTabMotion();

      tabControls.forEach(function (control) {
        var isActive = control.getAttribute("data-home-tab") === target;
        control.classList.toggle("is-active", isActive);
        control.setAttribute("aria-selected", isActive ? "true" : "false");
        control.tabIndex = isActive ? 0 : -1;
      });

      Object.keys(panelMap).forEach(function (key) {
        var panel = panelMap[key];
        var isActive = key === target;
        panel.hidden = !isActive;
        panel.setAttribute("aria-hidden", isActive ? "false" : "true");
      });
      if (writeUrl) updateTabUrl(target, replaceUrl);

      if (animate) {
        var previousControl = controlMap[previousPanel.getAttribute("data-home-tab")];
        var offset = tabControls.indexOf(controlMap[target]) > tabControls.indexOf(previousControl) ? 12 : -12;
        var nextHeight = shelf.getBoundingClientRect().height;
        var motionSequence = tabMotionSequence;
        var timing = { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
        tabAnimations.push(
          activePanel.animate(
            [
              { opacity: 0.35, transform: "translateX(" + offset + "px)" },
              { opacity: 1, transform: "translateX(0)" }
            ],
            timing
          )
        );
        if (Math.abs(previousHeight - nextHeight) > 1) {
          shelf.style.height = nextHeight + "px";
          shelf.style.overflow = "clip";
          tabAnimations.push(shelf.animate([{ height: previousHeight + "px" }, { height: nextHeight + "px" }], timing));
        }
        Promise.all(
          tabAnimations.map(function (animation) {
            return animation.finished.catch(function () {});
          })
        ).then(function () {
          if (motionSequence !== tabMotionSequence) return;
          tabAnimations = [];
          shelf.style.removeProperty("height");
          shelf.style.removeProperty("overflow");
        });
      }
    }

    shelf._pingfangApplyHomeTab = function (tabKey) {
      applyTab(tabKey || tabFromUrl(), false, true);
    };
    applyTab(getInitialTab(), Boolean(tabFromUrl() && !valid[tabFromUrl()]), true);

    tabNav.addEventListener("click", function (event) {
      var control = event.target.closest("button[data-home-tab]");
      if (!control || !tabNav.contains(control) || control.classList.contains("is-active")) return;
      applyTab(control.getAttribute("data-home-tab") || "", true, false, event.detail > 0);
    });

    tabNav.addEventListener("keydown", function (event) {
      var control = event.target.closest("button[data-home-tab]");
      if (!control || !tabNav.contains(control)) return;

      var currentIndex = tabControls.indexOf(control);
      var nextIndex;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIndex = (currentIndex + 1) % tabControls.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIndex = (currentIndex - 1 + tabControls.length) % tabControls.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabControls.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      var nextControl = tabControls[nextIndex];
      applyTab(nextControl.getAttribute("data-home-tab") || "", true, true);
      nextControl.focus();
    });

    if (!window._pingfangHomeTabPopstateReady) {
      window._pingfangHomeTabPopstateReady = true;
      window.addEventListener("popstate", function () {
        var currentShelf = document.querySelector(".home-shelf-latest");
        if (currentShelf && typeof currentShelf._pingfangApplyHomeTab === "function") {
          currentShelf._pingfangApplyHomeTab();
        }
      });
    }
  }

  var autoNextNavigating = false;
  var alternatePlaybackResumeKey = "pingfang_alternate_playback_resume_v1";
  var alternatePlaybackResumeMaxAge = 30 * 60 * 1000;
  var alternatePlaybackMinimumTime = 5;
  var sourceQualityPreferencePrefix = "pingfang_source_quality_preference_v1_";
  var sourceQualityPreferenceMaxAge = 60 * 1000;
  var automaticLineSwitchKey = "pingfang_automatic_line_switch_v1";
  var automaticLineSwitchMaxAge = 30 * 60 * 1000;
  var playbackQoePrefix = "pingfang_playback_qoe_v1_";
  var playbackQoeMaxAge = 30 * 60 * 1000;
  var pendingPlaybackSwitchKey = "pingfang_pending_playback_switch_v1";

  function normalizePlaybackUrl(value) {
    var raw = String(value || "").trim();
    if (!raw || /javascript:/i.test(raw)) return "";

    try {
      var url = new URL(raw, window.location.href);
      url.hash = "";
      return url.href;
    } catch (error) {
      return "";
    }
  }

  function currentPlaybackUrl() {
    try {
      var currentUrl = new URL(window.location.href);
      currentUrl.hash = "";
      return currentUrl.href;
    } catch (error) {
      return window.location.href.split("#")[0];
    }
  }

  function normalizeEpisodeLabel(value) {
    var label = String(value || "").trim();
    if (!label) return "";

    try {
      label = label.normalize("NFKC");
    } catch (error) {}

    label = label.replace(/\s+/g, " ").toLowerCase();
    if (label === "备用正片") return "正片";
    var number = label.match(/^(?:第\s*(\d+)\s*集|(?:ep(?:isode)?\.?\s*)?(\d+))$/);
    return number ? "ep" + Number(number[1] || number[2]) : label;
  }

  function playbackEpisodesNamed(source, label) {
    return Array.from(source.querySelectorAll(".episode-grid a")).filter(function (link) {
      return normalizeEpisodeLabel(link.textContent) === label;
    });
  }

  function positiveIntegerString(value) {
    var number = Number(value);
    return Number.isInteger(number) && number > 0 ? String(number) : "";
  }

  function sourceQualityPreferenceKey(vodId, nid) {
    vodId = positiveIntegerString(vodId);
    nid = positiveIntegerString(nid);
    return vodId && nid ? sourceQualityPreferencePrefix + vodId + "_" + nid : "";
  }

  function playbackQoeKey(vodId, nid, sid) {
    vodId = positiveIntegerString(vodId);
    nid = positiveIntegerString(nid);
    sid = positiveIntegerString(sid);
    return vodId && nid && sid ? playbackQoePrefix + vodId + "_" + nid + "_" + sid : "";
  }

  function readPlaybackQoe(vodId, nid, sid) {
    var key = playbackQoeKey(vodId, nid, sid);
    if (!key) return null;

    var record;
    try {
      var stored = window.sessionStorage.getItem(key);
      if (stored === null) return null;
      record = JSON.parse(stored);
    } catch (error) {
      record = null;
    }
    if (
      !record ||
      record.version !== 1 ||
      record.vodId !== positiveIntegerString(vodId) ||
      record.nid !== positiveIntegerString(nid) ||
      record.sid !== positiveIntegerString(sid) ||
      Number(record.expiresAt) <= Date.now()
    ) {
      try {
        window.sessionStorage.removeItem(key);
      } catch (error) {}
      return null;
    }
    return record;
  }

  function boundedPlaybackMetric(value, minimum, maximum, integer) {
    var number = Number(value);
    if (!Number.isFinite(number)) return null;
    number = Math.min(maximum, Math.max(minimum, number));
    return integer ? Math.round(number) : Math.round(number * 10) / 10;
  }

  function playbackSessionId(value) {
    return String(value || "")
      .replace(/[^a-z0-9_-]/gi, "")
      .slice(0, 64);
  }

  function playbackErrorType(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 64);
  }

  function writePlaybackQoe(record) {
    var key = playbackQoeKey(record && record.vodId, record && record.nid, record && record.sid);
    if (!key) return null;
    try {
      window.sessionStorage.setItem(key, JSON.stringify(record));
    } catch (error) {}
    return record;
  }

  function readPendingPlaybackSwitch() {
    var record;
    try {
      record = JSON.parse(window.sessionStorage.getItem(pendingPlaybackSwitchKey) || "null");
    } catch (error) {
      record = null;
    }
    if (!record || record.version !== 1 || Number(record.expiresAt) <= Date.now()) {
      try {
        window.sessionStorage.removeItem(pendingPlaybackSwitchKey);
      } catch (error) {}
      return null;
    }
    return record;
  }

  function completePendingPlaybackSwitch(context, record) {
    var pending = readPendingPlaybackSwitch();
    if (!pending || pending.vodId !== context.vodId || pending.nid !== context.nid || pending.targetSid !== context.sid) return record;

    record.switchSuccesses = Math.min(1000, Number(record.switchSuccesses || 0) + 1);
    try {
      window.sessionStorage.removeItem(pendingPlaybackSwitchKey);
    } catch (error) {}
    return record;
  }

  function reportPlaybackQoe(payload) {
    var context = playbackQualityContext();
    if (!context || !payload || typeof payload !== "object") return null;

    var previous = readPlaybackQoe(context.vodId, context.nid, context.sid);
    var sessionId = playbackSessionId(payload.sessionId);
    var record = previous || {
      version: 1,
      vodId: context.vodId,
      nid: context.nid,
      sid: context.sid,
      switchAttempts: 0,
      switchSuccesses: 0
    };
    if (sessionId && record.sessionId && record.sessionId !== sessionId) {
      var previousErrorType = record.errorType;
      var previousFailureAt = Number(record.lastFailureAt || 0);
      record = {
        version: 1,
        vodId: context.vodId,
        nid: context.nid,
        sid: context.sid,
        switchAttempts: Number(record.switchAttempts || 0),
        switchSuccesses: Number(record.switchSuccesses || 0)
      };
      if (previousErrorType) record.errorType = previousErrorType;
      if (previousFailureAt > 0) record.lastFailureAt = previousFailureAt;
    }
    if (sessionId) record.sessionId = sessionId;

    [
      ["firstFrameMs", 0, 120000, true],
      ["bufferingCount", 0, 1000, true],
      ["bufferingMs", 0, 86400000, true],
      ["playedMs", 0, 86400000, true],
      ["bandwidthEstimate", 0, 100000000000, true],
      ["currentLevel", -1, 1000, true],
      ["currentWidth", 0, 16384, true],
      ["currentHeight", 0, 16384, true]
    ].forEach(function (definition) {
      if (!Object.prototype.hasOwnProperty.call(payload, definition[0])) return;
      var metric = boundedPlaybackMetric(payload[definition[0]], definition[1], definition[2], definition[3]);
      if (metric !== null) record[definition[0]] = metric;
    });

    var status = String(payload.status || "");
    if (/^(?:starting|playing|buffering|recovering|failed)$/.test(status)) record.status = status;
    var errorType = playbackErrorType(payload.errorType);
    var now = Date.now();
    if (errorType) {
      record.errorType = errorType;
      record.errorAt = now;
    }
    if (record.status === "failed") record.lastFailureAt = now;
    record.updatedAt = now;
    record.expiresAt = record.updatedAt + playbackQoeMaxAge;
    if (record.status === "playing" && Number(record.firstFrameMs) > 0) {
      record = completePendingPlaybackSwitch(context, record);
    }
    return writePlaybackQoe(record);
  }

  function serverSourceQualityDifference(left, right) {
    var leftRank = Number(left && left.quality_rank);
    var rightRank = Number(right && right.quality_rank);
    if (Number.isFinite(leftRank) && leftRank > 0 && Number.isFinite(rightRank) && rightRank > 0 && leftRank !== rightRank) {
      return leftRank - rightRank;
    }
    var speedDifference = Number((right && right.speed_kbps) || 0) - Number((left && left.speed_kbps) || 0);
    if (speedDifference) return speedDifference;
    return Number((left && left.latency_ms) || Number.MAX_SAFE_INTEGER) - Number((right && right.latency_ms) || Number.MAX_SAFE_INTEGER);
  }

  function comparePlaybackQoe(left, right) {
    if (!left && !right) return 0;

    var leftPlayable = left && (left.status === "playing" || left.status === "buffering" || Number(left.firstFrameMs) > 0) ? 1 : 0;
    var rightPlayable = right && (right.status === "playing" || right.status === "buffering" || Number(right.firstFrameMs) > 0) ? 1 : 0;
    var leftFailed = left && (left.status === "failed" || (!leftPlayable && Number(left.lastFailureAt) > 0)) ? 1 : 0;
    var rightFailed = right && (right.status === "failed" || (!rightPlayable && Number(right.lastFailureAt) > 0)) ? 1 : 0;
    if (leftFailed !== rightFailed) return leftFailed - rightFailed;
    if (leftPlayable !== rightPlayable) return rightPlayable - leftPlayable;

    var leftAttempts = Number((left && left.switchAttempts) || 0);
    var rightAttempts = Number((right && right.switchAttempts) || 0);
    if (leftAttempts || rightAttempts) {
      var leftSuccessRate = leftAttempts ? Number(left.switchSuccesses || 0) / leftAttempts : 0.5;
      var rightSuccessRate = rightAttempts ? Number(right.switchSuccesses || 0) / rightAttempts : 0.5;
      if (leftSuccessRate !== rightSuccessRate) return rightSuccessRate - leftSuccessRate;
    }

    if (leftPlayable && rightPlayable) {
      var leftBufferingMs = Number(left.bufferingMs || 0);
      var rightBufferingMs = Number(right.bufferingMs || 0);
      var leftRebufferRatio = leftBufferingMs / Math.max(1, Number(left.playedMs || 0) + leftBufferingMs);
      var rightRebufferRatio = rightBufferingMs / Math.max(1, Number(right.playedMs || 0) + rightBufferingMs);
      if (leftRebufferRatio !== rightRebufferRatio) return leftRebufferRatio - rightRebufferRatio;

      var leftFirstFrame = Number(left.firstFrameMs) > 0 ? Number(left.firstFrameMs) : Number.MAX_SAFE_INTEGER;
      var rightFirstFrame = Number(right.firstFrameMs) > 0 ? Number(right.firstFrameMs) : Number.MAX_SAFE_INTEGER;
      if (leftFirstFrame !== rightFirstFrame) return leftFirstFrame - rightFirstFrame;

      var heightDifference = Number(right.currentHeight || 0) - Number(left.currentHeight || 0);
      if (heightDifference) return heightDifference;
      var bandwidthDifference = Number(right.bandwidthEstimate || 0) - Number(left.bandwidthEstimate || 0);
      if (bandwidthDifference) return bandwidthDifference;
    }
    return 0;
  }

  function sortPlaybackSources(sources, vodId, nid, compareFallback) {
    if (sources.length < 2 || !vodId || !nid) return sources.sort(compareFallback);
    var records = new Map();
    sources.forEach(function (source) {
      var sid = Number(source.sid);
      if (!records.has(sid)) records.set(sid, readPlaybackQoe(vodId, nid, sid));
    });
    return sources.sort(function (left, right) {
      return comparePlaybackQoe(records.get(Number(left.sid)), records.get(Number(right.sid))) || compareFallback(left, right);
    });
  }

  function rankPlaybackSourcesByQoe(vodId, nid, sourceList) {
    var sources = Array.isArray(sourceList)
      ? sourceList.filter(function (source) {
          return source && source.available && positiveIntegerString(source.sid);
        })
      : [];
    return sortPlaybackSources(sources, vodId, nid, serverSourceQualityDifference);
  }

  function readSourceQualityPreference(vodId, nid) {
    var key = sourceQualityPreferenceKey(vodId, nid);
    if (!key) return null;

    var record;
    try {
      record = JSON.parse(window.sessionStorage.getItem(key) || "null");
    } catch (error) {
      record = null;
    }
    if (!record || record.version !== 1 || Number(record.expiresAt) <= Date.now() || !Array.isArray(record.rankedSids)) {
      try {
        window.sessionStorage.removeItem(key);
      } catch (error) {}
      return null;
    }
    return record;
  }

  function storeSourceQualityPreference(vodId, nid, payload) {
    var key = sourceQualityPreferenceKey(vodId, nid);
    if (!key) return null;

    var sources = rankPlaybackSourcesByQoe(vodId, nid, payload && payload.sources);

    if (!sources.length) {
      try {
        window.sessionStorage.removeItem(key);
      } catch (error) {}
      return null;
    }

    var rankedSids = sources.map(function (source) {
      return positiveIntegerString(source.sid);
    });
    var recommendedSid = rankedSids[0];
    var record = {
      version: 1,
      vodId: positiveIntegerString(vodId),
      nid: positiveIntegerString(nid),
      recommendedSid: recommendedSid,
      rankedSids: rankedSids,
      expiresAt: Date.now() + sourceQualityPreferenceMaxAge
    };
    try {
      window.sessionStorage.setItem(key, JSON.stringify(record));
      window.sessionStorage.removeItem(automaticLineSwitchKey);
    } catch (error) {}
    return record;
  }

  function playbackQualityContext() {
    var page = document.querySelector(".player-page[data-source-quality-vod-id]");
    if (!page) return null;

    var context = {
      vodId: positiveIntegerString(page.getAttribute("data-source-quality-vod-id")),
      sid: positiveIntegerString(page.getAttribute("data-source-quality-sid")),
      nid: positiveIntegerString(page.getAttribute("data-source-quality-nid"))
    };
    return context.vodId && context.sid && context.nid ? context : null;
  }

  function alternatePlaybackLinks(healthyOnly) {
    var active = document.querySelector('#episodeList .episode-grid a.is-active[aria-current="page"], #episodeList .episode-grid a.is-active');
    if (!active) return [];

    var currentBox = active.closest(".episode-box");
    var episodeLabel = normalizeEpisodeLabel(active.textContent);
    var episodeNid = positiveIntegerString(active.getAttribute("data-source-quality-nid"));
    var boxes = Array.prototype.slice.call(document.querySelectorAll("#episodeList .episode-box"));
    var currentIndex = boxes.indexOf(currentBox);
    if (!currentBox || !episodeLabel || currentIndex === -1 || boxes.length < 2) return [];
    if (playbackEpisodesNamed(currentBox, episodeLabel).length !== 1) return [];

    var context = playbackQualityContext();
    var preference = context ? readSourceQualityPreference(context.vodId, context.nid) : null;
    var ranks = new Map();
    if (preference) {
      preference.rankedSids.forEach(function (sid, index) {
        ranks.set(String(sid), index);
      });
    }
    var links = [];
    for (var offset = 1; offset < boxes.length; offset += 1) {
      var box = boxes[(currentIndex + offset) % boxes.length];
      var matches = playbackEpisodesNamed(box, episodeLabel);
      if (matches.length !== 1) continue;
      var candidateNid = positiveIntegerString(matches[0].getAttribute("data-source-quality-nid"));
      var target = normalizePlaybackUrl(matches[0].href);
      try {
        if (!target || new URL(target).origin !== window.location.origin || target === currentPlaybackUrl()) continue;
      } catch (error) {
        continue;
      }
      var sid = positiveIntegerString(box.getAttribute("data-source-quality-sid"));
      // A probe at the old index may describe a trailer on this source.
      if (!sid || !candidateNid) continue;
      var sameIndex = candidateNid === episodeNid;
      var rank = sameIndex ? ranks.get(sid) : undefined;
      if (healthyOnly && sameIndex && preference && rank === undefined) continue;
      var observation = context && readPlaybackQoe(context.vodId, candidateNid, sid);
      if (healthyOnly && observation && observation.status === "failed") continue;
      links.push({
        link: matches[0],
        target: target,
        sid: sid,
        nid: candidateNid,
        episodeLabel: episodeLabel,
        observation: observation,
        rank: rank === undefined ? Number.MAX_SAFE_INTEGER : rank
      });
    }
    return links.sort(function (left, right) {
      return comparePlaybackQoe(left.observation, right.observation) || left.rank - right.rank;
    });
  }

  function hasAlternatePlaybackLine() {
    return alternatePlaybackLinks().length > 0;
  }

  function clearAlternatePlaybackResume() {
    try {
      window.sessionStorage.removeItem(alternatePlaybackResumeKey);
    } catch (error) {}
  }

  function readAlternatePlaybackResume() {
    var record;
    try {
      record = JSON.parse(window.sessionStorage.getItem(alternatePlaybackResumeKey) || "null");
    } catch (error) {
      clearAlternatePlaybackResume();
      return null;
    }

    if (!record || record.version !== 1) return null;
    var target = normalizePlaybackUrl(record.target);
    var time = Number(record.time);
    var expiresAt = Number(record.expiresAt);
    try {
      if (
        !target ||
        new URL(target).origin !== window.location.origin ||
        !Number.isFinite(time) ||
        time < alternatePlaybackMinimumTime ||
        !Number.isFinite(expiresAt) ||
        expiresAt <= Date.now()
      ) {
        clearAlternatePlaybackResume();
        return null;
      }
    } catch (error) {
      clearAlternatePlaybackResume();
      return null;
    }

    return {
      target: target,
      time: time,
      expiresAt: expiresAt
    };
  }

  function storeAlternatePlaybackResume(target, time) {
    if (!Number.isFinite(time) || time < alternatePlaybackMinimumTime) {
      clearAlternatePlaybackResume();
      return;
    }

    try {
      window.sessionStorage.setItem(
        alternatePlaybackResumeKey,
        JSON.stringify({
          version: 1,
          target: target,
          time: Math.round(time * 10) / 10,
          expiresAt: Date.now() + alternatePlaybackResumeMaxAge
        })
      );
    } catch (error) {}
  }

  function markPlaybackLineSwitch(candidate, mode) {
    var context = playbackQualityContext();
    if (!context || candidate.sid === context.sid) return;

    var record = candidate.observation || {
      version: 1,
      vodId: context.vodId,
      nid: candidate.nid,
      sid: candidate.sid,
      switchAttempts: 0,
      switchSuccesses: 0
    };
    record.switchAttempts = Math.min(1000, Number(record.switchAttempts || 0) + 1);
    record.updatedAt = Date.now();
    record.expiresAt = record.updatedAt + playbackQoeMaxAge;
    writePlaybackQoe(record);
    try {
      window.sessionStorage.setItem(
        pendingPlaybackSwitchKey,
        JSON.stringify({
          version: 1,
          vodId: context.vodId,
          nid: candidate.nid,
          targetSid: candidate.sid,
          mode: mode === "automatic" ? "automatic" : "manual",
          expiresAt: Date.now() + playbackQoeMaxAge
        })
      );
    } catch (error) {}
  }

  function preparePlaybackLineSwitch(candidate, currentTime, mode) {
    var time = Number(currentTime);
    var previous = readAlternatePlaybackResume();
    if (previous && previous.target === currentPlaybackUrl() && previous.time > time) {
      time = previous.time;
    }
    storeAlternatePlaybackResume(candidate.target, time);
    markPlaybackLineSwitch(candidate, mode);
  }

  function navigateToPlaybackLine(candidate, currentTime, mode) {
    preparePlaybackLineSwitch(candidate, currentTime, mode);
    window.location.href = candidate.target;
    return true;
  }

  function initManualLineResume() {
    var list = document.getElementById("episodeList");
    if (!list || !playbackQualityContext()) return;
    list.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      var link = event.target.closest(".episode-grid a");
      if (!link || link.target === "_blank") return;
      var candidate = alternatePlaybackLinks().find(function (item) {
        return item.link === link;
      });
      if (!candidate) return;
      var video = document.querySelector(".player-shell video");
      if (!video) {
        var frame = document.querySelector(".player-shell iframe");
        var doc = frame && frame.contentDocument;
        video = doc && doc.querySelector("video");
      }
      preparePlaybackLineSwitch(candidate, video && video.currentTime, "manual");
    });
  }

  function switchToAlternatePlaybackLine(currentTime) {
    var candidate = alternatePlaybackLinks()[0];
    return candidate ? navigateToPlaybackLine(candidate, currentTime, "manual") : false;
  }

  function readAutomaticLineSwitchState(context, episodeLabel) {
    var record;
    try {
      record = JSON.parse(window.sessionStorage.getItem(automaticLineSwitchKey) || "null");
    } catch (error) {
      record = null;
    }
    if (
      !record ||
      record.version !== 1 ||
      record.vodId !== context.vodId ||
      record.episodeLabel !== episodeLabel ||
      Number(record.expiresAt) <= Date.now() ||
      !Array.isArray(record.visitedSids)
    ) {
      return {
        version: 1,
        vodId: context.vodId,
        episodeLabel: episodeLabel,
        visitedSids: [],
        expiresAt: Date.now() + automaticLineSwitchMaxAge
      };
    }
    return record;
  }

  function autoSwitchToAlternatePlaybackLine(currentTime) {
    var context = playbackQualityContext();
    var candidates = alternatePlaybackLinks(true);
    if (!context || !candidates.length) return false;

    var state = readAutomaticLineSwitchState(context, candidates[0].episodeLabel);
    var visited = new Set(state.visitedSids).add(context.sid);
    var candidate = candidates.find(function (item) {
      return !visited.has(item.sid);
    });
    if (!candidate) return false;

    state.visitedSids = Array.from(visited.add(candidate.sid));
    state.expiresAt = Date.now() + automaticLineSwitchMaxAge;
    try {
      window.sessionStorage.setItem(automaticLineSwitchKey, JSON.stringify(state));
    } catch (error) {}
    return navigateToPlaybackLine(candidate, currentTime, "automatic");
  }

  function consumeAlternatePlaybackResume() {
    var record = readAlternatePlaybackResume();
    if (!record || record.target !== currentPlaybackUrl()) return 0;

    clearAlternatePlaybackResume();
    return record.time;
  }

  function getNextPlaybackUrl() {
    var holder = document.querySelector("[data-next-play-url]");
    if (!holder) return null;

    var nextUrl = normalizePlaybackUrl(holder.getAttribute("data-next-play-url"));
    if (!nextUrl || nextUrl === currentPlaybackUrl()) return "";
    return nextUrl;
  }

  function syncMacPlayerNextUrl(nextUrl) {
    if (window.MacPlayer) {
      window.MacPlayer.PlayLinkNext = nextUrl;
    }

    if (window.player_data) {
      window.player_data.link_next = nextUrl;
    }
  }

  function goToNextPlayback() {
    var nextUrl = getNextPlaybackUrl();
    if (!nextUrl || autoNextNavigating) return;

    autoNextNavigating = true;
    if (window.top && window.top !== window) {
      window.top.location.href = nextUrl;
      return;
    }
    window.location.href = nextUrl;
  }

  function bindAutoNextDocument(targetDocument) {
    if (!targetDocument || targetDocument._pingfangAutoNextReady) return;
    targetDocument._pingfangAutoNextReady = true;

    targetDocument.addEventListener(
      "ended",
      function (event) {
        var media = event.target;
        if (!media || !media.matches || !media.matches("video,audio")) return;
        goToNextPlayback();
      },
      true
    );
  }

  function bindAutoNextFrame(frame) {
    if (!frame || frame.dataset.autoNextReady === "true") return;
    frame.dataset.autoNextReady = "true";

    function bindFrameDocument() {
      try {
        bindAutoNextDocument(frame.contentDocument);
      } catch (error) {}
    }

    frame.addEventListener("load", bindFrameDocument);
    bindFrameDocument();
  }

  function bindAutoNextFrames(root) {
    var scope = root || document;
    scope.querySelectorAll("iframe").forEach(bindAutoNextFrame);
  }

  function initAutoNextPlayback() {
    var nextUrl = getNextPlaybackUrl();
    if (nextUrl === null) return;
    syncMacPlayerNextUrl(nextUrl);
    if (!nextUrl) return;
    bindAutoNextDocument(document);
    bindAutoNextFrames(document);

    var shell = document.querySelector(".player-shell");
    if (shell && window.MutationObserver && !shell._pingfangAutoNextObserver) {
      shell._pingfangAutoNextObserver = new MutationObserver(function () {
        bindAutoNextFrames(shell);
      });
      shell._pingfangAutoNextObserver.observe(shell, { childList: true, subtree: true });
    }
  }

  var dynamicVodFilterRequests = {};

  function dynamicFilterRequestUrl(panel, globalScope) {
    var endpoint = panel.getAttribute("data-filter-endpoint");
    if (!endpoint || !window.URL) return "";

    try {
      var url = new URL(endpoint, window.location.origin);
      if (!globalScope) {
        var params = {
          type_id: panel.getAttribute("data-filter-type-id") || "",
          area: panel.getAttribute("data-current-area") || "",
          year: panel.getAttribute("data-current-year") || "",
          lang: panel.getAttribute("data-current-lang") || "",
          class: panel.getAttribute("data-current-class") || "",
          letter: panel.getAttribute("data-current-letter") || ""
        };
        Object.keys(params).forEach(function (key) {
          if (params[key] !== "") url.searchParams.set(key, params[key]);
        });
      }
      url.searchParams.set("limit", "1000");
      url.hash = "";
      return url.toString();
    } catch (error) {
      return "";
    }
  }

  function loadDynamicVodFilterOptions(requestUrl, globalRequestUrl) {
    var cacheKeys = ["pingfang_vod_filters_v2:global:" + (globalRequestUrl || requestUrl), "pingfang_vod_filters_v2:request:" + requestUrl];
    for (var index = 0; index < cacheKeys.length; index += 1) {
      try {
        var cached = JSON.parse(window.sessionStorage.getItem(cacheKeys[index]) || "null");
        if (cached && cached.expires > Date.now() && cached.filters && typeof cached.filters === "object" && !Array.isArray(cached.filters)) {
          return Promise.resolve(cached.filters);
        }
      } catch (error) {}
    }

    if (dynamicVodFilterRequests[requestUrl]) return dynamicVodFilterRequests[requestUrl];
    dynamicVodFilterRequests[requestUrl] = fetch(requestUrl, {
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest"
      }
    })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (data) {
        var filters = data && String(data.code) === "1" && data.data && data.data.filters;
        if (!filters || typeof filters !== "object" || Array.isArray(filters)) return null;
        try {
          var cacheKey = cacheKeys[data.data.filters_scope === "global" ? 0 : 1];
          window.sessionStorage.setItem(cacheKey, JSON.stringify({ expires: Date.now() + 120000, filters: filters }));
        } catch (error) {}
        return filters;
      })
      .catch(function () {
        return null;
      })
      .then(function (filters) {
        delete dynamicVodFilterRequests[requestUrl];
        return filters;
      });
    return dynamicVodFilterRequests[requestUrl];
  }

  function normalizeFilterOptions(list) {
    var values = [];
    var seen = {};
    if (!Array.isArray(list)) return values;

    list.forEach(function (item) {
      var value = typeof item === "string" ? item : item && item.value;
      value = String(value || "").trim();
      if (!value || seen[value]) return;
      seen[value] = true;
      values.push({
        value: value,
        label: String((item && item.label) || value).trim() || value,
        query: String((item && item.query) || value).trim() || value,
        total: typeof item === "object" && item ? Number(item.total) || 0 : 0
      });
    });
    return values;
  }

  function dynamicFilterHref(row, value) {
    var placeholder = "__PINGFANG_FILTER_VALUE__";
    var template = row.getAttribute("data-filter-href-template") || "";
    if (!template || template.indexOf(placeholder) === -1) return "";
    return template.split(placeholder).join(encodeURIComponent(value));
  }

  function filterOptionIsActive(option, currentValue) {
    if (!currentValue) return false;
    if (currentValue === option.value || currentValue === option.query) return true;
    return option.query.split(",").some(function (alias) {
      return alias.trim() === currentValue;
    });
  }

  function createDynamicFilterLink(row, option, isActive) {
    var href = dynamicFilterHref(row, option.query);
    if (!href) return null;

    var link = document.createElement("a");
    link.setAttribute("data-filter-value", option.value);
    link.setAttribute("href", href);
    link.textContent = option.label;
    if (isActive) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
    return link;
  }

  function applyDynamicVodFilters(panel, filters) {
    if (!filters || typeof filters !== "object") return;

    panel.querySelectorAll("[data-filter-kind]").forEach(function (row) {
      var kind = row.getAttribute("data-filter-kind");
      if (!Object.prototype.hasOwnProperty.call(filters, kind)) return;

      var options = normalizeFilterOptions(filters[kind]);
      var values = {};
      var links = {};
      var container = row.querySelector(".filter-options");
      var currentValue = panel.getAttribute("data-current-" + kind) || "";
      if (!container) return;

      row.querySelectorAll("[data-filter-value]").forEach(function (link) {
        var value = String(link.getAttribute("data-filter-value") || "").trim();
        if (value && !links[value]) links[value] = link;
      });

      options.forEach(function (option) {
        var value = option.value;
        var link = links[value];
        var isActive = filterOptionIsActive(option, currentValue);
        values[value] = true;
        if (!link) {
          link = createDynamicFilterLink(row, option, isActive);
          if (!link) return;
          links[value] = link;
        } else {
          link.setAttribute("href", dynamicFilterHref(row, option.query));
          link.textContent = option.label;
        }
        link.setAttribute("data-filter-value", value);
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
        link.hidden = false;
        link.classList.remove("is-unavailable");
        link.setAttribute("data-filter-total", String(option.total));
        container.appendChild(link);
      });

      Object.keys(links).forEach(function (value) {
        var link = links[value];
        var isActive = link.classList.contains("is-active") || link.getAttribute("aria-current") === "page";
        var isAvailable = !!values[value];
        link.hidden = !isAvailable && !isActive;
        link.classList.toggle("is-unavailable", !isAvailable && !isActive);
      });
    });
  }

  function initDynamicVodFilters(root) {
    if (!window.fetch) return;
    var scope = root || document;
    scope.querySelectorAll("[data-dynamic-vod-filters]").forEach(function (panel) {
      if (panel.dataset.pingfangFilterReady === "true") return;
      panel.dataset.pingfangFilterReady = "true";

      var requestUrl = dynamicFilterRequestUrl(panel);
      if (!requestUrl) return;

      loadDynamicVodFilterOptions(requestUrl, dynamicFilterRequestUrl(panel, true)).then(function (filters) {
        if (filters && panel.isConnected) applyDynamicVodFilters(panel, filters);
      });
    });
  }

  function responsiveDialogFocusableElements(container) {
    return Array.prototype.slice
      .call(
        container.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (element) {
        return !element.hidden && element.getAttribute("aria-hidden") !== "true";
      });
  }

  function trapResponsiveDialogFocus(container, event) {
    if (event.key !== "Tab") return;
    var focusable = responsiveDialogFocusableElements(container);
    if (focusable.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }

    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  function setResponsiveDialogContextInert(dialog, exceptions, isInert, state) {
    if (!isInert) {
      state.splice(0).forEach(function (item) {
        item.element.inert = item.wasInert;
      });
      return;
    }
    if (state.length > 0) return;

    var current = dialog;
    while (current && current.parentElement && current.parentElement !== document.documentElement) {
      Array.prototype.slice.call(current.parentElement.children).forEach(function (element) {
        if (element === current || element.tagName === "SCRIPT" || element.tagName === "STYLE") return;
        var isException = exceptions.some(function (exception) {
          return element === exception || element.contains(exception);
        });
        if (isException) return;
        state.push({ element: element, wasInert: element.inert });
        element.inert = true;
      });
      current = current.parentElement;
    }
  }

  function bindResponsiveDialogQuery(query, listener) {
    if (!query) return;
    if (typeof query.addEventListener === "function") query.addEventListener("change", listener);
    else if (typeof query.addListener === "function") query.addListener(listener);
  }

  function initFilterDrawers(root) {
    var scope = root || document;
    var mobileQuery = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
    scope.querySelectorAll("[data-filter-drawer]").forEach(function (panel) {
      if (panel.dataset.filterDrawerReady === "true") return;
      panel.dataset.filterDrawerReady = "true";
      modalSequence += 1;

      var drawerId = "filterDrawer" + modalSequence;
      var titleId = drawerId + "Title";
      var originalChildren = Array.prototype.slice.call(panel.children);
      var toolbar = document.createElement("div");
      var backdropElement = document.createElement("button");
      var sheet = document.createElement("div");
      var heading = document.createElement("div");
      var body = document.createElement("div");
      var contextState = [];

      toolbar.className = "filter-mobile-toolbar";
      toolbar.innerHTML =
        '<button class="filter-mobile-trigger" type="button" data-filter-drawer-toggle aria-controls="' +
        drawerId +
        '" aria-expanded="false"><span>筛选</span><em data-filter-count hidden>0</em></button><span class="filter-mobile-summary" data-filter-summary>全部内容</span>';
      backdropElement.className = "filter-drawer-backdrop";
      backdropElement.type = "button";
      backdropElement.tabIndex = -1;
      backdropElement.setAttribute("aria-label", "关闭筛选");
      backdropElement.setAttribute("aria-hidden", "true");
      sheet.className = "filter-drawer-sheet";
      sheet.id = drawerId;
      sheet.setAttribute("data-filter-drawer-sheet", "");
      sheet.tabIndex = -1;
      heading.className = "filter-drawer-head";
      heading.innerHTML =
        '<div><span>快速查找</span><h2 id="' + titleId + '">筛选内容</h2></div><button type="button" data-filter-drawer-close aria-label="关闭筛选">×</button>';
      body.className = "filter-drawer-body";
      originalChildren.forEach(function (child) {
        body.appendChild(child);
      });

      var actions = body.querySelector(".filter-actions");
      if (!actions) {
        actions = document.createElement("div");
        actions.className = "filter-actions filter-drawer-actions-only";
        body.appendChild(actions);
      }
      var viewResults = document.createElement("button");
      viewResults.className = "filter-view-results";
      viewResults.type = "button";
      viewResults.setAttribute("data-filter-drawer-close", "");
      viewResults.textContent = "查看结果";
      actions.appendChild(viewResults);

      sheet.appendChild(heading);
      sheet.appendChild(body);
      panel.appendChild(toolbar);
      panel.appendChild(backdropElement);
      panel.appendChild(sheet);
      panel.classList.add("is-filter-drawer-ready");

      var toggleButton = toolbar.querySelector("[data-filter-drawer-toggle]");
      var closeButton = heading.querySelector("[data-filter-drawer-close]");
      var countElement = toolbar.querySelector("[data-filter-count]");
      var summaryElement = toolbar.querySelector("[data-filter-summary]");

      function updateSummary() {
        var labels = [];
        body.querySelectorAll('.filter-options a.is-active, .filter-options a[aria-current="page"]').forEach(function (link) {
          var label = link.textContent.trim();
          if (!label || label === "全部" || label === "最新" || labels.indexOf(label) !== -1) return;
          labels.push(label);
        });
        countElement.textContent = String(labels.length);
        countElement.hidden = labels.length === 0;
        summaryElement.textContent = labels.length ? labels.slice(0, 3).join(" · ") + (labels.length > 3 ? " 等" : "") : "全部内容";
      }

      function closeFilterDrawer(restoreFocus) {
        var wasOpen = panel.classList.contains("is-open");
        panel.classList.remove("is-open");
        toggleButton.setAttribute("aria-expanded", "false");
        sheet.setAttribute("aria-hidden", mobileQuery && mobileQuery.matches ? "true" : "false");
        sheet.inert = !!(mobileQuery && mobileQuery.matches);
        document.body.classList.remove("filter-drawer-open");
        setResponsiveDialogContextInert(sheet, [backdropElement], false, contextState);
        if (wasOpen && restoreFocus && toggleButton.isConnected) toggleButton.focus();
      }

      function openFilterDrawer() {
        if (!mobileQuery || !mobileQuery.matches) return;
        setNavOpen(false, false);
        panel.classList.add("is-open");
        toggleButton.setAttribute("aria-expanded", "true");
        sheet.inert = false;
        sheet.setAttribute("aria-hidden", "false");
        document.body.classList.add("filter-drawer-open");
        setResponsiveDialogContextInert(sheet, [backdropElement], true, contextState);
        window.requestAnimationFrame(function () {
          if (!panel.classList.contains("is-open")) return;
          if (closeButton) closeButton.focus();
        });
      }

      function syncFilterDrawerMode() {
        var isMobile = Boolean(mobileQuery && mobileQuery.matches);
        var wasOpen = panel.classList.contains("is-open");
        var hadFocus = sheet.contains(document.activeElement);
        if (isMobile) {
          sheet.setAttribute("role", "dialog");
          sheet.setAttribute("aria-modal", "true");
          sheet.setAttribute("aria-labelledby", titleId);
          if (!wasOpen) closeFilterDrawer(false);
        } else {
          closeFilterDrawer(false);
          sheet.inert = false;
          sheet.removeAttribute("role");
          sheet.removeAttribute("aria-modal");
          sheet.removeAttribute("aria-labelledby");
          sheet.removeAttribute("aria-hidden");
        }
        if ((isMobile && !wasOpen && hadFocus) || (!isMobile && wasOpen)) {
          // The first frame can still use the previous layout during a breakpoint change.
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              if (mobileQuery.matches !== isMobile) return;
              var nextControl = isMobile ? toggleButton : body.querySelector('input[type="search"], .filter-options a');
              if (nextControl) nextControl.focus({ preventScroll: true });
            });
          });
        }
      }

      toggleButton.addEventListener("click", openFilterDrawer);
      backdropElement.addEventListener("click", function () {
        closeFilterDrawer(true);
      });
      panel.addEventListener("click", function (event) {
        if (event.target.closest("[data-filter-drawer-close]")) {
          closeFilterDrawer(true);
          return;
        }
        if (event.target.closest(".filter-drawer-body a[href]")) closeFilterDrawer(false);
      });
      panel.addEventListener("submit", function () {
        closeFilterDrawer(false);
      });
      document.addEventListener("keydown", function (event) {
        if (!panel.isConnected || !panel.classList.contains("is-open")) return;
        if (event.key === "Escape") {
          event.preventDefault();
          closeFilterDrawer(true);
          return;
        }
        trapResponsiveDialogFocus(sheet, event);
      });

      updateSummary();
      if (window.MutationObserver) {
        new MutationObserver(updateSummary).observe(body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["class", "aria-current", "hidden"]
        });
      }
      bindResponsiveDialogQuery(mobileQuery, syncFilterDrawerMode);
      syncFilterDrawerMode();
    });
  }

  function initEpisodeDrawer(root) {
    var scope = root || document;
    var mobileQuery = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
    scope.querySelectorAll("[data-episode-drawer]").forEach(function (episodeDrawer) {
      if (episodeDrawer.dataset.episodeDrawerReady === "true") return;
      episodeDrawer.dataset.episodeDrawerReady = "true";
      modalSequence += 1;

      if (!episodeDrawer.id) episodeDrawer.id = "episodeDrawer" + modalSequence;
      var toggleButton = Array.prototype.slice.call(scope.querySelectorAll("[data-episode-drawer-toggle]")).find(function (button) {
        return button.getAttribute("aria-controls") === episodeDrawer.id;
      });
      if (!toggleButton) return;

      var closeButton = episodeDrawer.querySelector("[data-episode-drawer-close]");
      var drawerTitle = episodeDrawer.querySelector(".episode-drawer-head h2");
      var backdropElement = document.createElement("button");
      var contextState = [];
      if (drawerTitle && !drawerTitle.id) drawerTitle.id = "episodeDrawerTitle" + modalSequence;
      backdropElement.className = "episode-drawer-backdrop";
      backdropElement.type = "button";
      backdropElement.tabIndex = -1;
      backdropElement.setAttribute("aria-label", "关闭选集");
      backdropElement.setAttribute("aria-hidden", "true");
      episodeDrawer.parentNode.insertBefore(backdropElement, episodeDrawer);
      episodeDrawer.classList.add("is-episode-drawer-ready");
      episodeDrawer.tabIndex = -1;

      function closeEpisodeDrawer(restoreFocus) {
        var wasOpen = episodeDrawer.classList.contains("is-open");
        episodeDrawer.classList.remove("is-open");
        backdropElement.classList.remove("is-visible");
        toggleButton.setAttribute("aria-expanded", "false");
        episodeDrawer.setAttribute("aria-hidden", mobileQuery && mobileQuery.matches ? "true" : "false");
        episodeDrawer.inert = !!(mobileQuery && mobileQuery.matches);
        document.body.classList.remove("episode-drawer-open");
        setResponsiveDialogContextInert(episodeDrawer, [backdropElement], false, contextState);
        if (wasOpen && restoreFocus && toggleButton.isConnected) toggleButton.focus();
      }

      function openEpisodeDrawer(event) {
        if (!mobileQuery || !mobileQuery.matches) return;
        event.preventDefault();
        setNavOpen(false, false);
        episodeDrawer.classList.add("is-open");
        backdropElement.classList.add("is-visible");
        toggleButton.setAttribute("aria-expanded", "true");
        episodeDrawer.inert = false;
        episodeDrawer.setAttribute("aria-hidden", "false");
        document.body.classList.add("episode-drawer-open");
        setResponsiveDialogContextInert(episodeDrawer, [backdropElement], true, contextState);
        window.requestAnimationFrame(function () {
          if (!episodeDrawer.classList.contains("is-open")) return;
          if (closeButton) closeButton.focus();
          else episodeDrawer.focus();
        });
      }

      function syncEpisodeDrawerMode() {
        if (mobileQuery && mobileQuery.matches) {
          var hadFocus = episodeDrawer.contains(document.activeElement);
          episodeDrawer.setAttribute("role", "dialog");
          episodeDrawer.setAttribute("aria-modal", "true");
          if (drawerTitle) episodeDrawer.setAttribute("aria-labelledby", drawerTitle.id);
          if (!episodeDrawer.classList.contains("is-open")) {
            closeEpisodeDrawer(false);
            if (hadFocus) toggleButton.focus({ preventScroll: true });
          }
          return;
        }
        closeEpisodeDrawer(true);
        episodeDrawer.inert = false;
        episodeDrawer.removeAttribute("role");
        episodeDrawer.removeAttribute("aria-modal");
        episodeDrawer.removeAttribute("aria-labelledby");
        episodeDrawer.removeAttribute("aria-hidden");
      }

      toggleButton.addEventListener("click", openEpisodeDrawer);
      backdropElement.addEventListener("click", function () {
        closeEpisodeDrawer(true);
      });
      episodeDrawer.addEventListener("click", function (event) {
        if (event.target.closest("[data-episode-drawer-close]")) {
          closeEpisodeDrawer(true);
          return;
        }
        if (event.target.closest("a[href]")) closeEpisodeDrawer(false);
      });
      document.addEventListener("keydown", function (event) {
        if (!episodeDrawer.isConnected || !episodeDrawer.classList.contains("is-open")) return;
        if (event.key === "Escape") {
          event.preventDefault();
          closeEpisodeDrawer(true);
          return;
        }
        trapResponsiveDialogFocus(episodeDrawer, event);
      });

      bindResponsiveDialogQuery(mobileQuery, syncEpisodeDrawerMode);
      syncEpisodeDrawerMode();
    });
  }

  function formatSourceQualitySpeed(kbps) {
    var value = Number(kbps);
    if (!Number.isFinite(value) || value <= 0) return "";
    if (value >= 1000) {
      return (value / 1000).toFixed(value >= 10000 ? 1 : 2).replace(/\.?0+$/, "") + " Mbit/s";
    }
    return Math.round(value) + " kbit/s";
  }

  function formatSourceQualityResolution(source) {
    var testedWidth = Number(source && source.tested_width);
    var testedHeight = Number(source && source.tested_height);
    var maxWidth = Number(source && source.max_width);
    var maxHeight = Number(source && source.max_height);
    var tested =
      Number.isFinite(testedWidth) && testedWidth > 0 && Number.isFinite(testedHeight) && testedHeight > 0
        ? Math.round(testedWidth) + "×" + Math.round(testedHeight)
        : "";
    var maximum =
      Number.isFinite(maxWidth) && maxWidth > 0 && Number.isFinite(maxHeight) && maxHeight > 0 ? Math.round(maxWidth) + "×" + Math.round(maxHeight) : "";
    if (!tested && !maximum) return "分辨率未知";

    var note = source && source.resolution_basis === "manifest" ? "清单声明" : "";
    if (source && source.fallback_used) note += (note ? "，" : "") + "已回退";
    if (tested && maximum && tested !== maximum) {
      return "最高 " + maximum + " · 本次 " + tested + (note ? "（" + note + "）" : "");
    }
    if (tested) return tested + (note ? "（" + note + "）" : "");
    return "最高 " + maximum + (note ? "（" + note + "，未测通）" : "");
  }

  function sourceQualityText(source) {
    var status = String((source && source.status) || "failed");
    var speed = formatSourceQualitySpeed(source && source.speed_kbps);
    var bandwidth = formatSourceQualitySpeed(source && source.variant_bandwidth_kbps);
    var resolution = formatSourceQualityResolution(source);
    var latency = Number(source && source.latency_ms);
    var sampleCount = Number(source && source.sample_count);
    var details = [];
    if (resolution) details.push(resolution);
    if (bandwidth) details.push("声明码率 " + bandwidth);
    if (speed) details.push(speed);
    if (Number.isFinite(latency) && latency > 0) details.push(Math.round(latency) + " ms");
    if (Number.isFinite(sampleCount) && sampleCount > 0) details.push(Math.round(sampleCount) + " 次样本");
    if (source && source.episode_name) details.push(String(source.episode_name));

    var label = "不可用";
    if (status === "available") label = "可用";
    if (status === "slow") label = "可用但较慢";
    if (status === "timeout") label = "检测超时";
    if (status === "unsupported") label = "无法直测";
    if (status === "missing") label = "缺少该集";
    if (source && source.recommended) label = "推荐 · " + label;
    if (
      source &&
      source.message &&
      (status === "failed" || status === "timeout" || status === "unsupported" || status === "missing" || source.message === "可用，但测速样本不足")
    ) {
      details.unshift(String(source.message));
    }
    return label + (details.length ? " · " + details.join(" · ") : "");
  }

  function setSourceQualityResult(result, source, status) {
    ["is-loading", "is-available", "is-slow", "is-failed", "is-timeout", "is-unsupported", "is-missing"].forEach(function (className) {
      result.classList.remove(className);
    });
    result.classList.add("is-" + status);
    result.classList.toggle("is-recommended", Boolean(source && source.recommended));
    result.textContent = source ? sourceQualityText(source) : "检测中…";
  }

  function sourceQualityEpisodeLink(sourceBox, nid) {
    return Array.prototype.slice.call(sourceBox.querySelectorAll("[data-source-quality-nid]")).find(function (link) {
      return positiveIntegerString(link.getAttribute("data-source-quality-nid")) === positiveIntegerString(nid);
    });
  }

  function resetSourceQualityRecommendation(section, nid) {
    section.querySelectorAll(".is-source-recommended").forEach(function (item) {
      item.classList.remove("is-source-recommended");
    });
    var first = section.querySelector("[data-source-quality-sid]");
    var link = first && sourceQualityEpisodeLink(first, nid);
    var primary = document.querySelector("[data-source-quality-primary]");
    if (primary && link) primary.href = link.href;
  }

  function applySourceQualityRecommendation(vodId, section, nid, payload, label) {
    var boxes = new Map();
    section.querySelectorAll("[data-source-quality-sid]").forEach(function (box) {
      boxes.set(box.getAttribute("data-source-quality-sid"), box);
    });
    var reference = boxes.values().next().value;
    var unique = label && reference && playbackEpisodesNamed(reference, label).length === 1;
    var sources = payload.sources.map(function (source) {
      if (source.status === "missing") return source;
      var box = boxes.get(String(source.sid));
      var matches = unique && box && playbackEpisodesNamed(box, label);
      if (
        matches &&
        matches.length === 1 &&
        matches[0].getAttribute("data-source-quality-nid") === nid &&
        String(source.nid) === nid &&
        normalizeEpisodeLabel(source.episode_name) === label
      )
        return source;
      return Object.assign({}, source, { status: "unsupported", available: false, message: "未能确认同一集" });
    });
    var preference = storeSourceQualityPreference(vodId, nid, { sources: sources });
    var sid = preference && preference.recommendedSid;
    var recommendedBox = boxes.get(sid);
    if (recommendedBox) {
      recommendedBox.classList.add("is-source-recommended");
      var link = sourceQualityEpisodeLink(recommendedBox, nid);
      link.classList.add("is-source-recommended");
      var primary = document.querySelector("[data-source-quality-primary]");
      if (primary) primary.href = link.href;
    }
    return sources.map(function (source) {
      return Object.assign({}, source, { recommended: String(source.sid) === sid });
    });
  }

  function initSourceQuality(root) {
    if (!window.fetch || !window.FormData) return;
    var scope = root || document;
    scope.querySelectorAll("[data-source-quality-panel]").forEach(function (panel) {
      if (panel.dataset.sourceQualityReady === "true") return;
      panel.dataset.sourceQualityReady = "true";

      var button = panel.querySelector("[data-source-quality-run]");
      var episode = panel.querySelector("[data-source-quality-episode]");
      var summary = panel.querySelector("[data-source-quality-summary]");
      var section = panel.closest(".content-section");
      var endpoint = panel.getAttribute("data-source-quality-endpoint") || "";
      var vodId = panel.getAttribute("data-source-quality-vod-id") || "";
      if (!button || !episode || !summary || !section || !endpoint || !vodId || !episode.value) {
        if (button) button.disabled = true;
        if (summary) summary.textContent = "当前视频没有可检测的集数。";
        return;
      }

      var requestNumber = 0;
      function runSourceQuality(manual) {
        var currentRequest = ++requestNumber;
        var requestedNid = episode.value;
        var results = section.querySelectorAll("[data-source-quality-result]");
        var selected = episode.options[episode.selectedIndex];
        resetSourceQualityRecommendation(section, requestedNid);
        button.disabled = true;
        button.textContent = "检测中…";
        summary.textContent = (manual ? "正在重新检测 " : "正在自动检测 ") + (selected ? selected.textContent : "所选集数") + " 的各条线路，请稍候。";
        results.forEach(function (result) {
          setSourceQualityResult(result, null, "loading");
        });

        var sourceQualityBody = new FormData();
        sourceQualityBody.append("vod_id", vodId);
        sourceQualityBody.append("nid", requestedNid);
        fetch(endpoint, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest"
          },
          body: sourceQualityBody
        })
          .then(function (response) {
            return response.json();
          })
          .then(function (response) {
            if (currentRequest !== requestNumber) return;
            if (!response || String(response.code) !== "1" || !response.data || !Array.isArray(response.data.sources)) {
              throw new Error((response && response.msg) || "线路检测失败");
            }

            var availableCount = 0;
            var sourceMap = {};
            var sources = applySourceQualityRecommendation(vodId, section, requestedNid, response.data, normalizeEpisodeLabel(selected.textContent));
            sources.forEach(function (source) {
              sourceMap[String(source.sid)] = source;
              if (source.available) availableCount++;
            });
            section.querySelectorAll("[data-source-quality-sid]").forEach(function (sourceBox) {
              var result = sourceBox.querySelector("[data-source-quality-result]");
              var source = sourceMap[String(sourceBox.getAttribute("data-source-quality-sid"))];
              if (!result) return;
              if (!source) {
                setSourceQualityResult(result, { status: "unsupported", message: "超出单次检测上限" }, "unsupported");
                return;
              }
              setSourceQualityResult(result, source, String(source.status || "failed"));
            });

            var recommended = sources.find(function (source) {
              return source.recommended;
            });
            var recommendedFrom = recommended && (recommended.from || "线路 " + recommended.sid);
            summary.textContent =
              "检测完成：" +
              availableCount +
              "/" +
              response.data.sources.length +
              " 条已检测线路可用" +
              (recommendedFrom ? "；推荐 " + recommendedFrom : "") +
              (response.data.cached ? "（1 分钟内缓存结果）" : "") +
              "。";
            button.disabled = false;
            button.textContent = "重新检测";
          })
          .catch(function (error) {
            if (currentRequest !== requestNumber) return;
            storeSourceQualityPreference(vodId, requestedNid, null);
            results.forEach(function (result) {
              setSourceQualityResult(result, { status: "failed", message: "检测失败" }, "failed");
            });
            summary.textContent = (error && error.message) || "线路检测失败，请稍后重试。";
            button.disabled = false;
            button.textContent = "重新检测";
          });
      }

      button.addEventListener("click", function () {
        if (!button.disabled) runSourceQuality(true);
      });
      episode.addEventListener("change", function () {
        runSourceQuality(false);
      });
      runSourceQuality(false);
    });
  }

  function safeContinueResource(value, allowImageData) {
    var raw = String(value || "").trim();
    if (!raw) return "";
    if (allowImageData && /^data:image\//i.test(raw)) return raw;

    try {
      var url = new URL(raw, window.location.href);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (error) {
      return "";
    }
  }

  function normalizeContinueRecord(record) {
    if (!record || typeof record !== "object") return null;
    var data = record.data && typeof record.data === "object" ? record.data : {};
    var name = String(data.name || record.name || record.title || "").trim();
    var url = safeContinueResource(data.link || record.link || record.url, false);
    if (!name || !url) return null;

    var episode = record.ulog_nid || record.episode || "";
    var source = record.ulog_sid || record.source || "";
    var progress = String(record.progress || "").trim();
    if (!progress && episode) {
      progress = (source ? "第 " + source + " 组 · " : "") + "第 " + episode + " 集";
    }

    return {
      id: String(data.id || record.ulog_rid || record.id || "").trim(),
      name: name,
      url: url,
      pic: safeContinueResource(data.pic || record.pic || record.image, true),
      progress: progress || "继续观看"
    };
  }

  function uniqueContinueRecords(records) {
    var seen = {};
    return records
      .map(normalizeContinueRecord)
      .filter(function (record) {
        if (!record) return false;
        var key = record.id || record.url || record.name;
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      })
      .slice(0, 4);
  }

  function localContinueRecords() {
    var records = [];
    ["pingfang_history", "mac_history"].forEach(function (key) {
      try {
        var parsed = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(parsed)) {
          records = records.concat(parsed);
        } else if (parsed && Array.isArray(parsed.list)) {
          records = records.concat(parsed.list);
        }
      } catch (error) {}
    });
    return records;
  }

  function renderHomeContinueRecords(section, records) {
    var list = section.querySelector("[data-home-continue-list]");
    if (!list) return;

    var normalized = uniqueContinueRecords(records);
    if (!normalized.length) {
      list.innerHTML = "";
      section.hidden = true;
      return;
    }

    list.innerHTML = normalized
      .map(function (record) {
        var poster = record.pic
          ? '<span class="home-continue-poster"><img src="' +
            escapeHtml(record.pic) +
            '" alt="' +
            escapeHtml(record.name) +
            '" width="96" height="144" loading="lazy" decoding="async" sizes="72px"></span>'
          : '<span class="home-continue-poster is-image-missing" aria-hidden="true"></span>';
        return (
          '<a class="home-continue-card" href="' +
          escapeHtml(record.url) +
          '" aria-label="继续观看 ' +
          escapeHtml(record.name) +
          '">' +
          poster +
          '<span class="home-continue-body"><strong>' +
          escapeHtml(record.name) +
          "</strong><small>" +
          escapeHtml(record.progress) +
          "</small><em>继续观看</em></span></a>"
        );
      })
      .join("");
    section.hidden = false;
    initMediaFallbacks(section);
  }

  function initHomeContinueWatching(root) {
    var scope = root || document;
    var section = scope.matches && scope.matches("[data-home-continue]") ? scope : scope.querySelector("[data-home-continue]");
    if (!section || section.dataset.homeContinueReady === "true") return;
    section.dataset.homeContinueReady = "true";

    var localRecords = localContinueRecords();
    renderHomeContinueRecords(section, localRecords);

    if (!window.MAC || !window.MAC.Ulog || typeof window.MAC.Ulog.Get !== "function") return;
    if (!window.MAC.Cookie || typeof window.MAC.Cookie.Get !== "function" || !window.MAC.Cookie.Get("user_id")) return;
    try {
      var handleResponse = function (response) {
        if (!response || String(response.code) !== "1") return;
        var remoteRecords = Array.isArray(response.list) ? response.list : response.data && Array.isArray(response.data.list) ? response.data.list : [];
        if (remoteRecords.length) {
          renderHomeContinueRecords(section, remoteRecords.concat(localRecords));
        }
      };
      if (window.MAC.Ulog.Get.length >= 6) {
        window.MAC.Ulog.Get(1, 0, 4, 1, 12, handleResponse);
      } else {
        window.MAC.Ulog.Get(4, 1, 12, handleResponse);
      }
    } catch (error) {}
  }

  window.PingFangVideo = window.PingFangVideo || {};
  window.PingFangVideo.markCurrentNav = markCurrentNav;
  window.PingFangVideo.initSearchForms = initSearchForms;
  window.PingFangVideo.initLogoutLinks = initLogoutLinks;
  window.PingFangVideo.clearFavoriteCache = clearFavoriteCache;
  window.PingFangVideo.initFavoriteButtons = initFavoriteButtons;
  window.PingFangVideo.initPageJumpForms = initPageJumpForms;
  window.PingFangVideo.initHomeEmptyStates = initHomeEmptyStates;
  window.PingFangVideo.syncActiveSelectionSemantics = syncActiveSelectionSemantics;
  window.PingFangVideo.initHomeLatestTabs = initHomeLatestTabs;
  window.PingFangVideo.initHomeContinueWatching = initHomeContinueWatching;
  window.PingFangVideo.initAutoNextPlayback = initAutoNextPlayback;
  window.PingFangVideo.hasAlternatePlaybackLine = hasAlternatePlaybackLine;
  window.PingFangVideo.switchToAlternatePlaybackLine = switchToAlternatePlaybackLine;
  window.PingFangVideo.autoSwitchToAlternatePlaybackLine = autoSwitchToAlternatePlaybackLine;
  window.PingFangVideo.consumeAlternatePlaybackResume = consumeAlternatePlaybackResume;
  window.PingFangVideo.reportPlaybackQoe = reportPlaybackQoe;
  window.PingFangVideo.rankPlaybackSourcesByQoe = rankPlaybackSourcesByQoe;
  window.PingFangVideo.initFilterDrawers = initFilterDrawers;
  window.PingFangVideo.initEpisodeDrawer = initEpisodeDrawer;
  window.PingFangVideo.initDynamicVodFilters = initDynamicVodFilters;
  window.PingFangVideo.initSourceQuality = initSourceQuality;
  window.PingFangVideo.initThemeSwitchers = initThemeSwitchers;
  window.PingFangVideo.syncDunhuangCaisson = syncDunhuangCaisson;
  window.PingFangVideo.initLoginControls = initLoginControls;
  window.PingFangVideo.initLoginGlass = initLoginGlass;

  initThemeSwitchers(document);
  document.addEventListener("visibilitychange", syncDunhuangCaisson);
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function () {
    syncDunhuangCaisson();
    queueLiquidCinema();
  });
  initSearchForms(document);
  showQueuedSiteNotice();
  initLoginForms(document);
  document.querySelectorAll("[data-login-link]").forEach(function (link) {
    link.addEventListener("click", function () {
      var target = new URL(link.href, window.location.href);
      target.searchParams.set("redirect", window.location.pathname + window.location.search + window.location.hash);
      link.href = target.href;
    });
  });
  initLoginControls(document);
  initLoginGlass(document);
  initLogoutLinks(document);
  initFavoriteButtons(document);
  initPageJumpForms();
  initHomeEmptyStates(document);
  syncActiveSelectionSemantics(document);
  initHomeLatestTabs();
  initHomeContinueWatching(document);
  initAutoNextPlayback();
  initManualLineResume();
  initFilterDrawers(document);
  initEpisodeDrawer(document);
  initDynamicVodFilters(document);
  initSourceQuality(document);

  function initRandomAvatars(root) {
    var colors = ["#ef4444", "#f97316", "#10b981", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#64748b"];
    var scope = root || document;
    scope.querySelectorAll("[data-avatar-random]").forEach(function (avatar) {
      var index = Math.floor(Math.random() * colors.length);
      var letter = avatar.querySelector(".user-avatar-letter");
      if (letter && letter.textContent.trim().length === 0) {
        var name = (avatar.getAttribute("data-avatar-name") || "").trim();
        letter.textContent = name.slice(0, 1) || "用";
      }
      avatar.style.setProperty("--avatar-bg", colors[index]);
    });
  }

  initRandomAvatars(document);

  var current = window.location.href;
  document.querySelectorAll(".episode-grid a").forEach(function (link) {
    if (link.href === current) {
      link.classList.add("is-active");
    }
  });

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function scopedElements(scope, selector) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function clampNumber(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function clearMotionStyles(gsap, targets) {
    if (targets.length === 0) return;
    gsap.killTweensOf(targets);
    gsap.set(targets, { clearProps: "transform,opacity,visibility,willChange,zIndex" });
  }

  function enableGsapCarousel(carousel) {
    carousel.setAttribute("data-gsap-carousel", "true");
  }

  function disableGsapCarousel(carousel) {
    delete carousel.dataset.gsapCarousel;
  }

  function animateHeroSlide(carousel, previousSlide, activeSlide, direction) {
    var gsap = window.gsap;
    if (!gsap || !homeMotionAllowed()) {
      disableGsapCarousel(carousel);
      return;
    }

    activeSlide = activeSlide || carousel.querySelector(".hero-slide.is-active");
    if (!activeSlide) return;

    enableGsapCarousel(carousel);

    var slides = scopedElements(carousel, ".hero-slide");
    var copyTargets = scopedElements(activeSlide, ".eyebrow, .banner-copy strong, .banner-copy small, .banner-meta, .banner-actions");
    var poster = activeSlide.querySelector(".banner-poster");
    var contentTargets = copyTargets.slice();
    var offset = direction < 0 ? -8 : 8;

    if (poster) {
      contentTargets.push(poster);
    }
    clearMotionStyles(gsap, scopedElements(carousel, ".eyebrow, .banner-copy strong, .banner-copy small, .banner-meta, .banner-actions, .banner-poster"));
    gsap.killTweensOf(slides.concat(contentTargets));

    slides.forEach(function (slide) {
      if (slide !== previousSlide && slide !== activeSlide) {
        gsap.set(slide, { autoAlpha: 0, x: 0, zIndex: 0 });
      }
    });

    if (previousSlide && previousSlide !== activeSlide) {
      gsap.set(previousSlide, { autoAlpha: 1, x: 0, zIndex: 1 });
      gsap.set(activeSlide, { autoAlpha: 0, x: offset, zIndex: 2 });
      gsap.to(previousSlide, {
        x: -offset,
        autoAlpha: 0,
        duration: 0.28,
        ease: "power2.out",
        overwrite: true,
        clearProps: "transform,opacity,visibility,zIndex"
      });
      gsap.to(activeSlide, {
        x: 0,
        autoAlpha: 1,
        duration: 0.28,
        ease: "power3.out",
        overwrite: true,
        clearProps: "transform,opacity,visibility,zIndex",
        onComplete: function () {
          clearMotionStyles(gsap, slides);
        }
      });
    } else {
      gsap.set(activeSlide, { autoAlpha: 1, x: 0, zIndex: 2, clearProps: "transform,opacity,visibility,zIndex" });
      return;
    }

    gsap.fromTo(
      copyTargets,
      {
        y: 4
      },
      {
        y: 0,
        duration: 0.28,
        ease: "power3.out",
        stagger: 0.012,
        overwrite: "auto",
        clearProps: "transform"
      }
    );

    if (poster) {
      gsap.fromTo(
        poster,
        {
          x: offset * 0.55,
          scale: 1
        },
        {
          x: 0,
          scale: 1,
          duration: 0.28,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform"
        }
      );
    }
  }

  function clearBannerIridescence(gsap, carousels) {
    if (!carousels.length) return;

    gsap.killTweensOf(carousels);
    carousels.forEach(function (carousel) {
      carousel.removeAttribute("data-banner-iridescence");
      carousel.style.removeProperty("--banner-shine-x");
      carousel.style.removeProperty("--banner-shine-y");
      carousel.style.removeProperty("--banner-shine-rotate");
      carousel.style.removeProperty("--banner-shine-opacity");
    });
  }

  function initBannerIridescence(scope, gsap, coarsePointer) {
    var carousels = scopedElements(scope, ".hero-carousel[data-carousel]");
    if (!carousels.length) return null;

    var cleanups = [];

    carousels.forEach(function (carousel) {
      var supportsIntersectionObserver = "IntersectionObserver" in window;
      var autoplay = gsap.timeline({
        repeat: -1,
        yoyo: true,
        paused: supportsIntersectionObserver,
        defaults: { ease: "sine.inOut" }
      });
      var iridescenceObserver = null;
      var isInViewport = !supportsIntersectionObserver;
      var orientationApi = window.DeviceOrientationEvent;
      var orientationListening = false;
      var permissionRequested = false;
      var sensorFrame = null;
      var currentX = 50;
      var currentY = 44;
      var currentRotate = 0;
      var targetX = currentX;
      var targetY = currentY;
      var targetRotate = currentRotate;

      carousel.setAttribute("data-banner-iridescence", "true");
      gsap.set(carousel, {
        "--banner-shine-x": "50%",
        "--banner-shine-y": "44%",
        "--banner-shine-rotate": "0deg",
        "--banner-shine-opacity": 0.58
      });

      autoplay
        .to(carousel, {
          "--banner-shine-x": "72%",
          "--banner-shine-y": "36%",
          "--banner-shine-rotate": "42deg",
          duration: 3.8
        })
        .to(carousel, {
          "--banner-shine-x": "34%",
          "--banner-shine-y": "58%",
          "--banner-shine-rotate": "-26deg",
          duration: 4.2
        });

      function syncBannerAutoplay() {
        var shouldPlay = isInViewport && !document.hidden;
        carousel.toggleAttribute("data-banner-iridescence-paused", !shouldPlay);
        if (!autoplay) return;
        if (shouldPlay) {
          autoplay.resume();
        } else {
          autoplay.pause();
        }
      }

      if (supportsIntersectionObserver) {
        iridescenceObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.target !== carousel) return;
              isInViewport = entry.isIntersecting;
              syncBannerAutoplay();
            });
          },
          { threshold: 0.01 }
        );
        iridescenceObserver.observe(carousel);
      }
      document.addEventListener("visibilitychange", syncBannerAutoplay);
      syncBannerAutoplay();

      function applySensorFrame() {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
        currentRotate += (targetRotate - currentRotate) * 0.18;

        carousel.style.setProperty("--banner-shine-x", currentX.toFixed(2) + "%");
        carousel.style.setProperty("--banner-shine-y", currentY.toFixed(2) + "%");
        carousel.style.setProperty("--banner-shine-rotate", currentRotate.toFixed(2) + "deg");
        carousel.style.setProperty("--banner-shine-opacity", "0.62");

        if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02 || Math.abs(targetRotate - currentRotate) > 0.02) {
          sensorFrame = window.requestAnimationFrame(applySensorFrame);
        } else {
          sensorFrame = null;
        }
      }

      function scheduleSensorFrame() {
        if (sensorFrame) return;
        sensorFrame = window.requestAnimationFrame(applySensorFrame);
      }

      function handleOrientation(event) {
        if (!isInViewport || document.hidden) return;
        if (typeof event.beta !== "number" || typeof event.gamma !== "number") return;

        if (autoplay) {
          autoplay.kill();
          autoplay = null;
        }

        targetX = clampNumber(50 + event.gamma * 0.72, 22, 78);
        targetY = clampNumber(44 + event.beta * 0.34, 22, 74);
        targetRotate = clampNumber(event.gamma * 0.45, -22, 22);
        scheduleSensorFrame();
      }

      function startDeviceOrientation() {
        if (orientationListening || !orientationApi || window.isSecureContext === false) return;
        orientationListening = true;
        window.addEventListener("deviceorientation", handleOrientation);
      }

      function requestDeviceOrientation() {
        if (!orientationApi || typeof orientationApi.requestPermission !== "function" || permissionRequested) return;

        permissionRequested = true;
        orientationApi
          .requestPermission()
          .then(function (permission) {
            if (permission === "granted") {
              startDeviceOrientation();
            } else {
              permissionRequested = false;
            }
          })
          .catch(function () {
            permissionRequested = false;
          });
      }

      if (coarsePointer && orientationApi && window.isSecureContext !== false) {
        if (typeof orientationApi.requestPermission === "function") {
          carousel.addEventListener("pointerdown", requestDeviceOrientation, { passive: true });
          carousel.addEventListener("touchstart", requestDeviceOrientation, { passive: true });
        } else {
          startDeviceOrientation();
        }
      }

      cleanups.push(function () {
        if (autoplay) autoplay.kill();
        if (iridescenceObserver) iridescenceObserver.disconnect();
        if (sensorFrame) window.cancelAnimationFrame(sensorFrame);
        if (orientationListening) window.removeEventListener("deviceorientation", handleOrientation);
        document.removeEventListener("visibilitychange", syncBannerAutoplay);
        carousel.removeEventListener("pointerdown", requestDeviceOrientation);
        carousel.removeEventListener("touchstart", requestDeviceOrientation);
        carousel.removeAttribute("data-banner-iridescence");
        carousel.removeAttribute("data-banner-iridescence-paused");
        carousel.style.removeProperty("--banner-shine-x");
        carousel.style.removeProperty("--banner-shine-y");
        carousel.style.removeProperty("--banner-shine-rotate");
        carousel.style.removeProperty("--banner-shine-opacity");
      });
    });

    return function () {
      cleanups.forEach(function (cleanup) {
        cleanup();
      });
    };
  }

  function initPageEntrance(scope, gsap) {
    var header = scope === document ? document.querySelector(".header-inner") : null;
    var carousel = (scope || document).querySelector(".hero-carousel");
    var heroCopy = carousel
      ? scopedElements(
          carousel,
          ".hero-slide.is-active .eyebrow, .hero-slide.is-active .banner-copy strong, .hero-slide.is-active .banner-meta, .hero-slide.is-active .banner-copy small, .hero-slide.is-active .banner-actions"
        )
      : [];
    var rankItems = scopedElements(scope, ".hero-rank .rank-item");
    var timeline = gsap.timeline({ defaults: { ease: "power3.out" } });

    timeline.addLabel("cinema-open", 0);
    if (header) {
      timeline.from(
        header,
        {
          autoAlpha: 0,
          y: -14,
          duration: 0.46,
          willChange: "transform,opacity",
          clearProps: "transform,opacity,visibility,willChange"
        },
        "cinema-open"
      );
    }
    if (carousel) {
      timeline.from(
        carousel,
        {
          autoAlpha: 0,
          y: 22,
          scale: 0.988,
          duration: 0.78,
          transformOrigin: "50% 60%",
          willChange: "transform,opacity",
          clearProps: "transform,opacity,visibility,willChange"
        },
        "cinema-open+=0.08"
      );
    }
    if (heroCopy.length) {
      timeline.from(
        heroCopy,
        {
          autoAlpha: 0,
          y: 18,
          duration: 0.56,
          stagger: 0.055,
          willChange: "transform,opacity",
          clearProps: "transform,opacity,visibility,willChange"
        },
        "cinema-open+=0.3"
      );
    }
    if (rankItems.length) {
      timeline.from(
        rankItems,
        {
          autoAlpha: 0,
          y: 16,
          duration: 0.48,
          stagger: 0.045,
          willChange: "transform,opacity",
          clearProps: "transform,opacity,visibility,willChange"
        },
        "cinema-open+=0.5"
      );
    }

    return function () {
      timeline.kill();
    };
  }

  function initSectionMotion(scope, gsap) {
    var sections = scopedElements(
      scope,
      ".genre-dock, .home-shelf, .page-title, .filter-panel, .content-section, .category-index, .history-timeline, .system-page, .detail-grid, .player-page"
    );
    if (!sections.length) return null;

    if (!("IntersectionObserver" in window)) {
      return null;
    }

    var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    var animatedSections = sections.filter(function (section) {
      return section.getBoundingClientRect().top >= viewportHeight * 0.82;
    });
    if (!animatedSections.length) return null;

    gsap.set(animatedSections, { y: 16 });
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          gsap.set(entry.target, { willChange: "transform" });
          gsap.to(entry.target, {
            y: 0,
            duration: 0.36,
            ease: "power3.out",
            overwrite: "auto",
            clearProps: "transform,willChange"
          });
        });
      },
      {
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.08
      }
    );

    animatedSections.forEach(function (section) {
      observer.observe(section);
    });

    return function () {
      observer.disconnect();
      gsap.killTweensOf(animatedSections);
      gsap.set(animatedSections, { clearProps: "transform,willChange" });
    };
  }

  function initGsapMotion(root) {
    var gsap = window.gsap;
    if (!gsap) return;

    var scope = root && root.querySelectorAll ? root : document;
    var motionRoot = scope === document ? document.documentElement : scope;
    var mm = gsap.matchMedia();

    if (motionRoot._pingfangGsapMotion) {
      motionRoot._pingfangGsapMotion.revert();
    }
    motionRoot._pingfangGsapMotion = mm;

    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        coarsePointer: "(hover: none) and (pointer: coarse)"
      },
      function (context) {
        var reduceMotion = context.conditions.reduceMotion;
        var coarsePointer = context.conditions.coarsePointer;
        var carousels = scopedElements(scope, "[data-carousel]");
        var iridescenceCleanup = null;
        var entranceCleanup = null;
        var sectionCleanup = null;

        if (reduceMotion) {
          carousels.forEach(function (carousel) {
            disableGsapCarousel(carousel);
            clearMotionStyles(gsap, scopedElements(carousel, ".hero-slide"));
          });
          clearBannerIridescence(gsap, carousels);
          clearMotionStyles(
            gsap,
            scopedElements(
              scope,
              ".genre-dock, .home-shelf, .page-title, .filter-panel, .content-section, .category-index, .history-timeline, .system-page, .detail-grid, .player-page"
            )
          );
          return;
        }

        carousels.forEach(function (carousel) {
          enableGsapCarousel(carousel);
        });
        iridescenceCleanup = initBannerIridescence(scope, gsap, coarsePointer);
        var contentPainted =
          scope === document &&
          window.performance &&
          typeof window.performance.getEntriesByName === "function" &&
          window.performance.getEntriesByName("first-contentful-paint").length > 0;
        if (!contentPainted) entranceCleanup = initPageEntrance(scope, gsap);
        sectionCleanup = initSectionMotion(scope, gsap);

        return function () {
          if (iridescenceCleanup) iridescenceCleanup();
          if (entranceCleanup) entranceCleanup();
          if (sectionCleanup) sectionCleanup();
        };
      }
    );
  }

  var homeGsapLoadPromise = null;
  var homeMotionMedia = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) and (min-width: 761px)")
    : null;
  var homeMotionMediaReady = false;
  var homeMotionScope = document;

  function homeMotionAllowed() {
    return !prefersReducedMotion() && Boolean(homeMotionMedia && homeMotionMedia.matches);
  }

  function clearHomeMotion(scope) {
    var motionRoot = scope === document ? document.documentElement : scope;
    if (motionRoot && motionRoot._pingfangGsapMotion) {
      motionRoot._pingfangGsapMotion.revert();
      delete motionRoot._pingfangGsapMotion;
    }
    scopedElements(scope, "[data-carousel]").forEach(disableGsapCarousel);
  }

  function initHomeMotion(root) {
    var scope = root && root.querySelectorAll ? root : document;
    homeMotionScope = scope;
    var sourceElement = scope.matches && scope.matches("[data-home-gsap-src]") ? scope : scope.querySelector("[data-home-gsap-src]");
    if (!sourceElement) {
      clearHomeMotion(scope);
      return Promise.resolve(false);
    }

    if (!homeMotionMediaReady && homeMotionMedia) {
      homeMotionMediaReady = true;
      var handleMotionMediaChange = function () {
        initHomeMotion(homeMotionScope);
      };
      if (typeof homeMotionMedia.addEventListener === "function") {
        homeMotionMedia.addEventListener("change", handleMotionMediaChange);
      } else if (typeof homeMotionMedia.addListener === "function") {
        homeMotionMedia.addListener(handleMotionMediaChange);
      }
    }

    if (!homeMotionAllowed()) {
      clearHomeMotion(scope);
      return Promise.resolve(false);
    }
    if (window.gsap) {
      initGsapMotion(scope);
      return Promise.resolve(true);
    }

    var source = sourceElement.getAttribute("data-home-gsap-src");
    if (!source) return Promise.resolve(false);
    if (!homeGsapLoadPromise) {
      homeGsapLoadPromise = new Promise(function (resolve, reject) {
        var script = document.createElement("script");
        script.src = source;
        script.async = true;
        script.dataset.homeGsap = "true";
        script.addEventListener(
          "load",
          function () {
            resolve(Boolean(window.gsap));
          },
          { once: true }
        );
        script.addEventListener("error", reject, { once: true });
        document.head.appendChild(script);
      }).catch(function () {
        homeGsapLoadPromise = null;
        return false;
      });
    }

    return homeGsapLoadPromise.then(function (loaded) {
      if (loaded && sourceElement.isConnected && homeMotionAllowed()) {
        initGsapMotion(scope);
      }
      return loaded;
    });
  }

  var carouselSequence = 0;

  function ensureCarouselDots(carousel, slides) {
    var dotsWrap = carousel.querySelector(".banner-dots");
    if (!dotsWrap || dotsWrap.querySelector("[data-carousel-dot]")) return;
    carouselSequence += 1;
    var carouselId = carousel.id || "heroCarousel" + carouselSequence;
    carousel.id = carouselId;

    slides.forEach(function (slide, itemIndex) {
      var slideId = carouselId + "-slide-" + (itemIndex + 1);
      var dotId = carouselId + "-tab-" + (itemIndex + 1);
      var dot = document.createElement("button");
      dot.className = "banner-dot" + (itemIndex === 0 ? " is-active" : "");
      dot.id = dotId;
      dot.type = "button";
      dot.setAttribute("data-carousel-dot", "");
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", "第" + (itemIndex + 1) + "张");
      dot.setAttribute("aria-controls", slideId);
      dot.setAttribute("aria-selected", itemIndex === 0 ? "true" : "false");
      dot.tabIndex = itemIndex === 0 ? 0 : -1;
      slide.id = slideId;
      slide.setAttribute("role", "tabpanel");
      slide.setAttribute("aria-labelledby", dotId);
      slide.setAttribute("aria-hidden", itemIndex === 0 ? "false" : "true");
      slide.inert = itemIndex !== 0;
      dotsWrap.appendChild(dot);
    });
  }

  function markMissingImage(image) {
    if (!image || image.dataset.mediaFallbackState === "missing") return;
    image.dataset.mediaFallbackState = "missing";
    image.hidden = true;
    if (image.parentElement) {
      image.parentElement.classList.remove("is-image-loading");
      image.parentElement.classList.add("is-image-missing");
    }
  }

  function initMediaFallbacks(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var images = scopedElements(
      scope,
      ".rank-thumb img, .home-shelf-poster img, .home-continue-poster img, .poster img, .detail-poster img, .detail-backdrop img, .list-item > img"
    );

    images.forEach(function (image) {
      if (image.dataset.mediaFallbackReady === "true") return;
      image.dataset.mediaFallbackReady = "true";
      var poster = image.parentElement;
      if (poster && poster.classList.contains("home-shelf-poster")) {
        image.addEventListener("load", function () {
          image.hidden = false;
          delete image.dataset.mediaFallbackState;
          poster.classList.remove("is-image-loading", "is-image-missing");
        });
        if (!image.complete) poster.classList.add("is-image-loading");
      }
      image.addEventListener(
        "error",
        function () {
          markMissingImage(image);
        },
        { once: true }
      );
      if (image.complete && image.naturalWidth === 0) {
        markMissingImage(image);
      }
    });
  }

  function ensureHeroSlideBackground(slide, priority) {
    if (!slide) return Promise.resolve();
    if (slide._pingfangBannerBgPromise) return slide._pingfangBannerBgPromise;
    if (slide.dataset.bannerBgReady === "true" || slide.dataset.bannerBgReady === "missing") return Promise.resolve();

    var backdrop = slide.getAttribute("data-banner-bg");
    if (!backdrop) {
      slide.dataset.bannerBgReady = "missing";
      slide.classList.add("has-missing-background");
      return Promise.resolve();
    }

    var priorityImage = slide.querySelector("[data-banner-priority-image]");
    slide.dataset.bannerBgReady = "loading";
    slide._pingfangBannerBgPromise = new Promise(function (resolve) {
      var image = priorityImage || new window.Image();
      var settled = false;
      var timeout;

      function finish(ready, keepLoading) {
        if (settled) return;
        window.clearTimeout(timeout);
        if (!keepLoading) {
          settled = true;
          image.removeEventListener("load", loaded);
          image.removeEventListener("error", failed);
        }
        if (slide.isConnected) {
          if (ready) {
            if (priorityImage) {
              priorityImage.hidden = false;
            } else {
              slide.style.setProperty("--banner-bg", "url(" + JSON.stringify(backdrop) + ")");
            }
            slide.dataset.bannerLayout = image.naturalWidth < image.naturalHeight ? "poster" : "backdrop";
            slide.dataset.bannerBgReady = "true";
            slide.classList.remove("has-missing-background");
          } else {
            if (priorityImage) priorityImage.hidden = true;
            slide.style.removeProperty("--banner-bg");
            slide.dataset.bannerBgReady = "missing";
            slide.classList.add("has-missing-background");
          }
        }
        resolve();
      }

      function failed() {
        finish(false);
      }

      function loaded() {
        if (image.naturalWidth === 0) {
          failed();
          return;
        }
        if (typeof image.decode === "function") {
          Promise.resolve()
            .then(function () {
              return image.decode();
            })
            .then(function () {
              finish(true);
            }, failed);
        } else {
          finish(true);
        }
      }

      timeout = window.setTimeout(function () {
        finish(false, true);
      }, 8000);
      image.addEventListener("load", loaded, { once: true });
      image.addEventListener("error", failed, { once: true });
      if (priorityImage) {
        if (image.complete) loaded();
      } else {
        image.fetchPriority = priority === "high" ? "high" : "low";
        image.src = backdrop;
      }
    });
    return slide._pingfangBannerBgPromise;
  }

  function scheduleHeroBackgroundPreload(slide) {
    if (!slide || slide.dataset.bannerBgReady || slide.dataset.bannerBgScheduled) return;
    slide.dataset.bannerBgScheduled = "true";
    var preload = function () {
      delete slide.dataset.bannerBgScheduled;
      ensureHeroSlideBackground(slide, "low");
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(preload, { timeout: 1200 });
    } else {
      window.setTimeout(preload, 240);
    }
  }

  function initHeroCarousel(root, signal) {
    var scope = root || document;
    scope.querySelectorAll("[data-carousel]").forEach(function (carousel) {
      if (carousel.dataset.carouselReady === "true") return;

      var slides = Array.prototype.slice.call(carousel.querySelectorAll("[data-carousel-slide]"));
      if (slides.length === 0) return;

      ensureCarouselDots(carousel, slides);

      var dots = Array.prototype.slice.call(carousel.querySelectorAll("[data-carousel-dot]"));
      var prev = carousel.querySelector("[data-carousel-prev]");
      var next = carousel.querySelector("[data-carousel-next]");
      var autoplayToggle = carousel.querySelector("[data-carousel-autoplay-toggle]");
      var index = 0;
      var requestedIndex = 0;
      var activationSequence = 0;
      var activationPending = false;
      var autoplayDuration = 5200;
      var progress = null;
      var countdown = null;
      var timer = null;
      var carouselHasFocus = false;
      var carouselHovered = false;
      var carouselInViewport = !("IntersectionObserver" in window);
      var userPaused = false;
      var touchStartX = null;
      var touchStartY = null;

      carousel.dataset.carouselReady = "true";
      if (window.gsap && homeMotionAllowed()) {
        enableGsapCarousel(carousel);
      } else {
        disableGsapCarousel(carousel);
      }

      if (slides.length > 1 && autoplayToggle && typeof autoplayToggle.animate === "function") {
        autoplayToggle.insertAdjacentHTML(
          "afterbegin",
          '<svg class="banner-countdown" viewBox="0 0 36 36" aria-hidden="true" focusable="false">' +
            '<circle cx="18" cy="18" r="16" opacity="0.22"/>' +
            '<circle cx="18" cy="18" r="16" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>'
        );
        progress = autoplayToggle.querySelector(".banner-countdown circle:last-child");
      }

      function activate(nextIndex, mode) {
        var normalizedIndex = ((nextIndex % slides.length) + slides.length) % slides.length;
        var activeSlide = slides[normalizedIndex];
        var direction = nextIndex >= requestedIndex ? 1 : -1;
        var sequence = ++activationSequence;
        requestedIndex = normalizedIndex;
        activationPending = true;
        stop(true);

        ensureHeroSlideBackground(activeSlide, "high").then(function () {
          if (sequence !== activationSequence || !carousel.isConnected || (signal && signal.aborted)) return;
          activationPending = false;
          if (mode === "autoplay" && autoplayBlocked()) {
            requestedIndex = index;
            return;
          }
          var previousSlide = slides[index];
          index = normalizedIndex;
          slides.forEach(function (slide, itemIndex) {
            var isActive = itemIndex === index;
            slide.classList.toggle("is-active", isActive);
            slide.setAttribute("aria-hidden", isActive ? "false" : "true");
            slide.inert = !isActive;
          });
          dots.forEach(function (dot, itemIndex) {
            var isActive = itemIndex === index;
            dot.classList.toggle("is-active", isActive);
            dot.setAttribute("aria-selected", isActive ? "true" : "false");
            dot.tabIndex = isActive ? 0 : -1;
          });
          if (mode === "instant" || prefersReducedMotion()) {
            if (window.gsap) {
              clearMotionStyles(window.gsap, slides);
              clearMotionStyles(
                window.gsap,
                scopedElements(carousel, ".eyebrow, .banner-copy strong, .banner-copy small, .banner-meta, .banner-actions, .banner-poster")
              );
            }
          } else if (previousSlide !== activeSlide) {
            animateHeroSlide(carousel, previousSlide, activeSlide, direction);
          }
          start();
        });
      }

      function syncAutoplayControl() {
        if (!autoplayToggle) return;
        var reducedMotion = prefersReducedMotion();
        var isPaused = userPaused || reducedMotion;
        var label = isPaused ? "继续自动轮播" : "暂停自动轮播";
        if (reducedMotion) label = "自动轮播已关闭";
        autoplayToggle.classList.toggle("is-paused", isPaused);
        autoplayToggle.setAttribute("aria-pressed", isPaused ? "true" : "false");
        autoplayToggle.setAttribute("aria-label", label);
        autoplayToggle.title = label;
        autoplayToggle.disabled = reducedMotion;
      }

      function autoplayBlocked() {
        return document.hidden || prefersReducedMotion() || carouselHasFocus || carouselHovered || touchStartX !== null || userPaused || !carouselInViewport;
      }

      function advance() {
        activate(requestedIndex + 1, "autoplay");
      }

      function start() {
        if (slides.length < 2 || timer || activationPending || autoplayBlocked()) return;
        carousel.removeAttribute("data-carousel-autoplay-paused");
        if (countdown) {
          countdown.play();
          return;
        }
        if (!window.navigator.connection || !window.navigator.connection.saveData) {
          scheduleHeroBackgroundPreload(slides[(index + 1) % slides.length]);
        }
        if (progress) {
          countdown = progress.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], autoplayDuration);
          countdown.onfinish = advance;
        } else {
          timer = window.setInterval(advance, autoplayDuration);
        }
      }

      function stop(reset) {
        carousel.setAttribute("data-carousel-autoplay-paused", "");
        if (countdown) {
          if (reset) {
            countdown.onfinish = null;
            countdown.cancel();
            countdown = null;
          } else {
            countdown.pause();
          }
        }
        if (timer) {
          window.clearInterval(timer);
          timer = null;
        }
      }

      if ("IntersectionObserver" in window) {
        carousel.setAttribute("data-carousel-hidden", "");
        var carouselAutoplayObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.target !== carousel) return;
              carouselInViewport = entry.isIntersecting;
              syncVisibility();
            });
          },
          { threshold: 0.01 }
        );
        carouselAutoplayObserver.observe(carousel);
      }

      if (autoplayToggle) {
        autoplayToggle.addEventListener("click", function () {
          if (prefersReducedMotion()) return;
          userPaused = !userPaused;
          syncAutoplayControl();
          if (userPaused) {
            stop();
          } else {
            carouselHasFocus = false;
            carouselHovered = false;
            start();
          }
        });
      }

      if (prev) {
        prev.addEventListener("click", function () {
          activate(requestedIndex - 1);
        });
      }

      if (next) {
        next.addEventListener("click", function () {
          activate(requestedIndex + 1);
        });
      }

      dots.forEach(function (dot, itemIndex) {
        dot.addEventListener("click", function () {
          activate(itemIndex);
        });
        dot.addEventListener("keydown", function (event) {
          var nextIndex;
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            nextIndex = (itemIndex + 1) % dots.length;
          } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            nextIndex = (itemIndex - 1 + dots.length) % dots.length;
          } else if (event.key === "Home") {
            nextIndex = 0;
          } else if (event.key === "End") {
            nextIndex = dots.length - 1;
          } else {
            return;
          }

          event.preventDefault();
          activate(nextIndex, "instant");
          dots[nextIndex].focus();
        });
      });

      carousel.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "touch") return;
        carouselHovered = true;
        stop();
      });
      carousel.addEventListener("pointerleave", function (event) {
        if (event.pointerType === "touch") return;
        carouselHovered = false;
        start();
      });
      carousel.addEventListener("focusin", function (event) {
        carouselHasFocus = event.target.matches(":focus-visible");
        if (carouselHasFocus) stop();
        else start();
      });
      carousel.addEventListener("focusout", function (event) {
        if (!carousel.contains(event.relatedTarget)) {
          carouselHasFocus = false;
          start();
        }
      });
      carousel.addEventListener(
        "touchstart",
        function (event) {
          var touch = event.touches && event.touches[0];
          if (!touch) return;
          touchStartX = touch.clientX;
          touchStartY = touch.clientY;
          stop();
        },
        { passive: true }
      );
      carousel.addEventListener(
        "touchend",
        function (event) {
          var touch = event.changedTouches && event.changedTouches[0];
          if (touch && touchStartX !== null && touchStartY !== null) {
            var deltaX = touch.clientX - touchStartX;
            var deltaY = touch.clientY - touchStartY;
            if (Math.abs(deltaX) > 44 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
              activate(deltaX < 0 ? requestedIndex + 1 : requestedIndex - 1);
            }
          }
          touchStartX = null;
          touchStartY = null;
          start();
        },
        { passive: true }
      );
      carousel.addEventListener(
        "touchcancel",
        function () {
          touchStartX = null;
          touchStartY = null;
          start();
        },
        { passive: true }
      );
      function syncVisibility() {
        var hidden = document.hidden || !carouselInViewport;
        carousel.toggleAttribute("data-carousel-hidden", hidden);
        if (hidden) stop();
        else start();
      }
      document.addEventListener("visibilitychange", syncVisibility, { signal: signal });
      window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
        "change",
        function (event) {
          syncAutoplayControl();
          if (event.matches) stop(true);
          else start();
        },
        { signal: signal }
      );
      if (signal) {
        signal.addEventListener("abort", function () {
          if (carouselAutoplayObserver) carouselAutoplayObserver.disconnect();
          stop(true);
        });
      }
      activate(0, "instant");
      syncAutoplayControl();
    });
  }

  window.PingFangVideo = window.PingFangVideo || {};
  window.PingFangVideo.initHeroCarousel = initHeroCarousel;
  window.PingFangVideo.initGsapMotion = initGsapMotion;
  window.PingFangVideo.initHomeMotion = initHomeMotion;
  window.PingFangVideo.initMediaFallbacks = initMediaFallbacks;
  initHeroCarousel(document);
  initMediaFallbacks(document);
  initHomeMotion(document);

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var timeline = document.querySelector(".history-timeline[data-history-source]");
  if (timeline) {
    try {
      var raw = localStorage.getItem("pingfang_history") || localStorage.getItem("mac_history") || "[]";
      var records = JSON.parse(raw);
      var fallbackHistoryUrl = window.maccms && window.maccms.path ? window.maccms.path : "/";
      if (Array.isArray(records) && records.length > 0) {
        timeline.innerHTML = records
          .map(function (record) {
            var date = (record.date || record.time || "").slice(0, 10) || "最近";
            var clock = (record.date || record.time || "").slice(11, 16) || "--:--";
            var name = record.name || record.title || "观看记录";
            var url = record.url || fallbackHistoryUrl;
            var pic = record.pic || record.image || "";
            var progress = record.progress || record.episode || "继续观看";
            return (
              '<div class="timeline-date">' +
              escapeHtml(date) +
              '</div><article class="timeline-item"><span class="timeline-dot"></span><div class="timeline-time">' +
              escapeHtml(clock) +
              '</div><a class="timeline-card" href="' +
              escapeHtml(url) +
              '">' +
              (pic
                ? '<img src="' + escapeHtml(pic) + '" alt="' + escapeHtml(name) + '" width="76" height="114" loading="lazy" decoding="async" sizes="76px">'
                : "") +
              "<span><strong>" +
              escapeHtml(name) +
              "</strong><small>" +
              escapeHtml(progress) +
              "</small><em>点击继续播放</em></span></a></article>"
            );
          })
          .join("");
      }
    } catch (error) {
      timeline.classList.add("history-unavailable");
    }
  }
})();

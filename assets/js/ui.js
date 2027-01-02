/* ==========================================================================
   Interface switcher.
   Two skins live on top of the same markup and the same site.js:
     - "classic": the original interface
     - "studio":  the alternative interface, defined in ui-studio.css
   The choice is stored in localStorage as "xb-ui".
   ========================================================================== */

(() => {
  "use strict";

  const root = document.documentElement;
  const KEY = "xb-ui";
  const OPTIONS = ["classic", "studio"];
  const lang = root.lang === "zh-Hans" ? "zh-Hans" : "en";

  const text =
    lang === "zh-Hans"
      ? {
          button: "切换界面",
          menu: "界面",
          title: "界面",
          classic: "经典",
          studio: "Studio",
        }
      : {
          button: "Switch interface",
          menu: "Interface",
          title: "Interface",
          classic: "Classic",
          studio: "Studio",
        };

  const normalize = (value) => (OPTIONS.includes(value) ? value : "classic");

  const readStored = () => {
    try {
      return localStorage.getItem(KEY);
    } catch (_) {
      return null;
    }
  };

  let current = normalize(root.dataset.ui || readStored());
  root.dataset.ui = current;

  const syncThemeColor = () => {
    const isStudio = root.dataset.ui === "studio";
    const dark = root.dataset.theme === "dark";
    const content = isStudio
      ? dark
        ? "#121316"
        : "#faf9fd"
      : dark
        ? "#0d151a"
        : "#fbfaf6";
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.content = content;
    });
  };

  new MutationObserver(syncThemeColor).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "data-ui"],
  });
  syncThemeColor();

  const tools = document.querySelector(".site-tools");
  if (!tools || tools.querySelector(".ui-switch")) return;

  const switcher = document.createElement("div");
  switcher.className = "ui-switch";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-toggle";
  button.setAttribute("aria-haspopup", "true");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "ui-menu");
  button.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M4 7h9M18 7h2M4 12h2M10 12h10M4 17h9M18 17h2"/>' +
    '<circle cx="16" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="17" r="2"/>' +
    "</svg>" +
    '<span aria-hidden="true">UI</span>';

  const menu = document.createElement("div");
  menu.className = "ui-menu";
  menu.id = "ui-menu";
  menu.setAttribute("role", "menu");
  menu.hidden = true;

  const menuLabel = document.createElement("p");
  menuLabel.className = "ui-menu-label";
  menuLabel.textContent = text.title;
  menu.appendChild(menuLabel);

  const optionButtons = [];
  for (const value of OPTIONS) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "ui-option";
    option.dataset.uiOption = value;
    option.setAttribute("role", "menuitemradio");

    const check = document.createElement("span");
    check.className = "ui-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";

    const label = document.createElement("span");
    label.textContent = text[value];

    option.append(check, label);
    menu.appendChild(option);
    optionButtons.push(option);
  }

  const sync = () => {
    current = normalize(root.dataset.ui);
    optionButtons.forEach((option) => {
      option.setAttribute("aria-checked", String(option.dataset.uiOption === current));
    });
    button.setAttribute("aria-label", text.button);
    button.title = text.button;
    menu.setAttribute("aria-label", text.menu);
  };

  const apply = (value, persist) => {
    const next = normalize(value);
    const previous = root.dataset.ui;
    root.dataset.ui = next;
    if (persist) {
      try {
        localStorage.setItem(KEY, next);
      } catch (_) {
        // Private mode can block storage. The current page still switches.
      }
    }
    sync();
    if (previous !== next) {
      window.dispatchEvent(new CustomEvent("xb-ui-change", { detail: { ui: next } }));
    }
  };

  const closeMenu = (refocus) => {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (refocus) button.focus({ preventScroll: true });
  };

  const openMenu = () => {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    const checked = optionButtons.find((option) => option.getAttribute("aria-checked") === "true") || optionButtons[0];
    if (checked) checked.focus({ preventScroll: true });
  };

  button.addEventListener("click", () => {
    if (menu.hidden) openMenu();
    else closeMenu(false);
  });

  menu.addEventListener("click", (event) => {
    const option = event.target.closest(".ui-option");
    if (!option) return;
    apply(option.dataset.uiOption, true);
    closeMenu(true);
  });

  document.addEventListener("click", (event) => {
    if (menu.hidden) return;
    if (switcher.contains(event.target)) return;
    closeMenu(false);
  });

  document.addEventListener("focusin", (event) => {
    if (menu.hidden) return;
    if (switcher.contains(event.target)) return;
    closeMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (menu.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;

    event.preventDefault();
    const currentIndex = optionButtons.indexOf(document.activeElement);
    let nextIndex = currentIndex;
    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % optionButtons.length;
    if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + optionButtons.length) % optionButtons.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = optionButtons.length - 1;
    optionButtons[nextIndex].focus();
  });

  switcher.append(button, menu);
  const anchor = tools.querySelector(".theme-toggle");
  if (anchor) tools.insertBefore(switcher, anchor);
  else tools.appendChild(switcher);

  sync();
})();

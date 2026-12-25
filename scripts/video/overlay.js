// Runs inside the page while filming. It is never part of the app.
// It zooms to 125%, and shows the mouse, clicks and key presses so viewers can follow along.
(() => {
  const ZOOM = 1.25;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    html { zoom: ${ZOOM}; scrollbar-width: none; }
    .filmMouse, .filmRipple, .filmKey { position: fixed; z-index: 99999; pointer-events: none; }
    .filmMouse { width: 34px; height: 34px; margin: -17px; border-radius: 50%; background: rgb(11 98 94 / 0.3); border: 2px solid rgb(11 98 94 / 0.9); }
    .filmRipple { width: 34px; height: 34px; margin: -17px; border-radius: 50%; border: 4px solid #0b625e; }
    .filmKey { left: 50%; bottom: 28px; transform: translateX(-50%); padding: 8px 26px; border-radius: 10px; background: #12263a; color: #fff; border: 3px solid #fff; font: 700 26px/1.3 "Segoe UI", sans-serif; }
  `);
  document.adoptedStyleSheets = [sheet];
  addEventListener("load", () => {
    const add = (name) => document.documentElement.appendChild(Object.assign(document.createElement("div"), { className: name, ariaHidden: "true" }));
    const place = (el, e) => { el.style.left = `${e.clientX / ZOOM}px`; el.style.top = `${e.clientY / ZOOM}px`; };
    const mouse = add("filmMouse");
    mouse.hidden = true;
    addEventListener("mousemove", (e) => { mouse.hidden = false; place(mouse, e); }, true);
    addEventListener("mousedown", (e) => {
      const ripple = add("filmRipple");
      place(ripple, e);
      ripple.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(3)", opacity: 0 }], 600).onfinish = () => ripple.remove();
    }, true);
    let key;
    addEventListener("keydown", (e) => {
      key?.remove();
      mouse.hidden = true;
      const badge = key = add("filmKey");
      badge.textContent = e.key;
      setTimeout(() => badge.remove(), 900);
    }, true);
  });
})();

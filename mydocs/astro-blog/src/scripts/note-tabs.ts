function initializeNoteTabs() {
  document.querySelectorAll<HTMLElement>("[data-note-tabs]").forEach(group => {
    if (group.dataset.initialized) return;
    const panels = Array.from(group.querySelectorAll<HTMLElement>(":scope > .note-tab"));
    if (!panels.length) return;
    group.dataset.initialized = "true";
    const list = document.createElement("div");
    list.className = "note-tab-list";
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-label", "Code examples");
    const buttons = panels.map(panel => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "note-tab-button";
      button.textContent = panel.dataset.tabLabel || "Example";
      button.setAttribute("role", "tab");
      panel.setAttribute("role", "tabpanel");
      panel.querySelector(":scope > p:first-child")?.remove();
      list.append(button);
      return button;
    });
    function select(index: number, focus = false) {
      buttons.forEach((button, i) => {
        const active = i === index;
        button.setAttribute("aria-selected", String(active));
        button.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      if (focus) buttons[index].focus();
    }
    buttons.forEach((button, i) => {
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        select((i + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length, true);
      });
    });
    group.prepend(list);
    select(0);
  });
}
document.addEventListener("astro:page-load", initializeNoteTabs);

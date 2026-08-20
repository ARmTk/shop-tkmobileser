// Stock-only filter behavior. Shared delegated behavior remains in common.js.
const normalizeFilterText = (value) => String(value || "").trim().toLocaleLowerCase("th-TH");

document.querySelectorAll("[data-stock-filter-search]").forEach((input) => {
  const listId = input.getAttribute("aria-controls");
  const list = listId ? document.getElementById(listId) : null;
  const group = input.closest(".stock-filter-group");
  const empty = group?.querySelector("[data-stock-filter-no-match]");
  const status = group?.querySelector(".stock-filter-search-status");
  if (!list) return;

  const links = [...list.querySelectorAll("[data-filter-value]")];
  const update = () => {
    const query = normalizeFilterText(input.value);
    let visible = 0;
    for (const link of links) {
      const matches = !query || normalizeFilterText(link.dataset.filterValue).includes(query);
      link.hidden = !matches;
      if (matches) visible += 1;
    }
    if (empty) empty.hidden = visible > 0;
    if (status) status.textContent = query ? String(visible) : "";
    input.removeAttribute("aria-invalid");
    input.dataset.state = query && visible ? "success" : "";
    if (query && !visible) input.setAttribute("aria-invalid", "true");
  };

  input.addEventListener("input", update);
  input.addEventListener("search", update);
});

document.querySelectorAll(".stock-filter-link, .stock-filter-segments a, .stock-filter-chip").forEach((link) => {
  link.addEventListener("click", () => {
    if (link.getAttribute("aria-disabled") === "true") return;
    link.dataset.state = "loading";
    link.setAttribute("aria-busy", "true");
  });
});

window.addEventListener("pageshow", () => {
  document.querySelectorAll('[data-state="loading"][aria-busy="true"]').forEach((link) => {
    link.removeAttribute("data-state");
    link.removeAttribute("aria-busy");
  });
});

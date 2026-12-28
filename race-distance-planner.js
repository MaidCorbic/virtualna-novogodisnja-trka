(() => {
  "use strict";
  const root = document.getElementById("plan-4km");
  if (!root) return;

  const fields = root.querySelector("#race-planner-fields");
  const addButton = root.querySelector("#race-planner-add");
  const clearButton = root.querySelector("#race-planner-clear");
  const totalNode = root.querySelector("#race-planner-total");
  const progress = root.querySelector("#race-planner-progress");
  const status = root.querySelector("#race-planner-status");
  const goalKm = 4;
  const maxRows = 6;
  let rowCount = 0;

  const formatKm = (value) => new Intl.NumberFormat(document.documentElement.lang || "bs-BA", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(value);

  const update = () => {
    const total = [...fields.querySelectorAll("input[data-distance]")].reduce((sum, input) => {
      const value = Number(String(input.value).replace(",", "."));
      return sum + (Number.isFinite(value) && value > 0 ? Math.min(value, 1000) : 0);
    }, 0);
    const remaining = Math.max(0, goalKm - total);
    totalNode.textContent = formatKm(total) + " km";
    const percent = Math.min(100, (total / goalKm) * 100);
    progress.style.width = percent + "%";
    const bar = root.querySelector('[role="progressbar"]');
    if (bar) bar.setAttribute("aria-valuenow", String(Math.min(goalKm, total).toFixed(1)));
    status.textContent = total >= goalKm
      ? "Zbir planiranih aktivnosti doseže 4 km. Stvarne aktivnosti prijavi kroz službeni obrazac; ovaj alat ne potvrđuje rezultate."
      : "Do 4 km preostaje " + formatKm(remaining) + " km. Ovo je samo informativni plan — nema potrebe za žurbom.";
    addButton.disabled = fields.querySelectorAll(".race-planner-row").length >= maxRows;
  };

  const addRow = (initialValue = "") => {
    if (fields.querySelectorAll(".race-planner-row").length >= maxRows) return;
    rowCount += 1;
    const row = document.createElement("div");
    row.className = "race-planner-row";
    const label = document.createElement("label");
    label.htmlFor = "race-planner-distance-" + rowCount;
    label.textContent = "Aktivnost " + rowCount + " (km)";
    const input = document.createElement("input");
    input.id = label.htmlFor;
    input.type = "number";
    input.min = "0";
    input.max = "1000";
    input.step = "0.1";
    input.inputMode = "decimal";
    input.placeholder = "0,0";
    input.value = initialValue;
    input.dataset.distance = "true";
    input.setAttribute("aria-label", label.textContent);
    input.addEventListener("input", update);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "race-planner-remove";
    remove.textContent = "−";
    remove.setAttribute("aria-label", "Ukloni aktivnost " + rowCount);
    remove.addEventListener("click", () => {
      row.remove();
      update();
    });
    row.append(label, input, remove);
    fields.append(row);
    update();
  };

  addButton.addEventListener("click", () => addRow());
  clearButton.addEventListener("click", () => {
    fields.replaceChildren();
    rowCount = 0;
    addRow();
    update();
  });
  addRow();
})();

// Activity submission form: keep the single-screen manual flow without a redundant progress meter.
(() => {
  "use strict";
  const form = document.querySelector("#activity-submit-form");
  if (!form) return;

  const fieldset = form.querySelector("fieldset");
  if (fieldset) fieldset.disabled = false;
  const quickEntry = form.querySelector("#activity-quick-entry");
  if (quickEntry) quickEntry.hidden = false;
  const participant = form.querySelector("#activity-quick-name");
  if (participant) participant.disabled = false;
  const fields = form.querySelector(".activity-submit-fields");
  if (fields) fields.hidden = false;
  const oldProgress = form.querySelector("#activity-form-progress");
  if (oldProgress) oldProgress.hidden = true;
  const wizard = form.querySelector("#activity-form-wizard");
  if (wizard) wizard.remove();

  // Remove progress rails injected by older cached versions of this script.
  const host = form.closest("#dostava-aktivnosti") || form;
  host.querySelectorAll(".activity-scroll-progress").forEach(node => node.remove());

  // Keep step sections visually neutral; there is no step-based navigation.
  form.dataset.activityFormReady = "true";
})();

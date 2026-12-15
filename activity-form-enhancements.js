// Single-screen activity form. The old wizard depended on removed credential/mode fields
// and returned before initializing, leaving the form unusable on mobile.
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
  const progress = form.querySelector("#activity-form-progress");
  if (progress) progress.hidden = true;
  const wizard = form.querySelector("#activity-form-wizard");
  if (wizard) wizard.remove();
  form.dataset.activityFormReady = "true";
})();
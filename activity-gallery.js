// The public photo gallery is intentionally paused while Supabase service
// restrictions are active. Do not call the signing endpoint from the browser:
// the previous implementation repeatedly created signed URLs and exhausted
// the project's egress and log quotas.
const root = document.querySelector("#activity-gallery");

if (root) {
  const grid = root.querySelector("[data-gallery-grid]");
  const status = root.querySelector("[data-gallery-status]");
  const shuffleButton = root.querySelector("[data-gallery-shuffle]");
  const loadMoreButton = root.querySelector("[data-gallery-load-more]");

  if (grid) {
    const message = document.createElement("p");
    message.className = "activity-gallery-empty";
    message.textContent =
      "Galerija fotografija je privremeno pauzirana radi zaštite podataka i stabilnosti servisa. Fotografije nisu obrisane.";
    grid.replaceChildren(message);
  }

  if (status) {
    status.textContent = "Galerija je privremeno pauzirana. Fotografije su sačuvane.";
  }

  if (shuffleButton) shuffleButton.disabled = true;
  if (loadMoreButton) {
    loadMoreButton.disabled = true;
    loadMoreButton.hidden = true;
  }

  root.dataset.state = "paused";
}

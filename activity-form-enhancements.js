// Single-screen activity form, with a scroll-aware section progress indicator.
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

  const host = form.closest("#dostava-aktivnosti") || form;
  if (host.querySelector(".activity-scroll-progress")) return;

  const steps = [
    { id: "identity", title: "Učesnik", detail: "Izbor učesnika" },
    { id: "activity", title: "Aktivnost", detail: "Vrsta, udaljenost i datum" },
    { id: "proof", title: "Dokaz", detail: "Fotografija ili dokument" },
    { id: "confirm", title: "Potvrda", detail: "Pregled i slanje" }
  ];
  const nav = document.createElement("section");
  nav.className = "activity-scroll-progress";
  nav.setAttribute("aria-label", "Napredak kroz prijavu aktivnosti");
  nav.innerHTML = '<div class="activity-scroll-progress__top"><div><span class="activity-scroll-progress__eyebrow">TVOJ TOK PRIJAVE</span><strong>Prati svoj napredak</strong></div><div class="activity-scroll-progress__percent" data-scroll-percent>0%</div></div><div class="activity-scroll-progress__track" role="progressbar" aria-label="Napredak kroz prijavu" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><div class="activity-scroll-progress__steps" aria-live="polite"><span data-step-name>Učesnik</span><span data-step-detail>Izbor učesnika</span><span data-step-index>Segment 1 od 4</span></div>';
  form.prepend(nav);

  const style = document.createElement("style");
  style.id = "activity-scroll-progress-inline";
  style.textContent = '';
  document.head.append(style);

  const participantSection = form.querySelector("#activity-quick-entry") || form.querySelector("#activity-email-auth") || form.querySelector("#activity-legacy-access");
  const activitySection = form.querySelector(".activity-submit-fields");
  const proofSection = form.querySelector("#activity-proof-field") || form.querySelector("#activity-evidence-review");
  const declarationSection = form.querySelector("[name=activity_declaration]")?.closest("label") || form.querySelector(".activity-submit-expectation");
  const submitSection = form.querySelector('button[type="submit"]')?.closest(".activity-submit-actions") || form.querySelector('button[type="submit"]');
  const sections = [participantSection, activitySection, proofSection, declarationSection || submitSection].filter((node, index, list) => node && list.indexOf(node) === index);
  if (submitSection && !sections.includes(submitSection)) sections.push(submitSection);
  const activeSections = sections.length ? sections : [form];
  const percentNode = nav.querySelector("[data-scroll-percent]");
  const track = nav.querySelector('[role="progressbar"]');
  const fill = track.querySelector("span");
  const nameNode = nav.querySelector("[data-step-name]");
  const detailNode = nav.querySelector("[data-step-detail]");
  const indexNode = nav.querySelector("[data-step-index]");
  let activeIndex = 0;
  let frame = 0;

  const update = () => {
    frame = 0;
    const viewportLine = Math.max(120, Math.min(window.innerHeight * 0.42, 360));
    let nextIndex = 0;
    activeSections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= viewportLine) nextIndex = index;
    });
    const maxTop = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pageProgress = Math.min(100, Math.max(0, Math.round(window.scrollY / maxTop * 100)));
    const sectionProgress = activeSections.length <= 1 ? 100 : Math.round(nextIndex / (activeSections.length - 1) * 100);
    const percent = Math.max(sectionProgress, pageProgress);
    activeIndex = nextIndex;
    percentNode.textContent = percent + "%";
    fill.style.width = percent + "%";
    track.setAttribute("aria-valuenow", String(percent));
    nameNode.textContent = steps[Math.min(nextIndex, steps.length - 1)].title;
    detailNode.textContent = steps[Math.min(nextIndex, steps.length - 1)].detail;
    indexNode.textContent = "Segment " + (nextIndex + 1) + " od " + activeSections.length;
    activeSections.forEach((section, index) => {
      section.dataset.scrollProgressState = index < nextIndex ? "complete" : index === nextIndex ? "current" : "upcoming";
    });
  };
  const scheduleUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  form.addEventListener("input", scheduleUpdate);
  form.addEventListener("change", scheduleUpdate);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(scheduleUpdate, { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.1, 0.5, 1] });
    activeSections.forEach(section => observer.observe(section));
  }
  scheduleUpdate();
  form.dataset.activityFormReady = "true";
})();

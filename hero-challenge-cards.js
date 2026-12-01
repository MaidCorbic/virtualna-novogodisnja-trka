(() => {
  const root = document.getElementById("hero-challenge-carousel");
  const track = document.getElementById("hero-challenge-track");
  if (!root || !track) return;

  const slides = [...track.children];
  const dots = [...root.querySelectorAll(".hero-challenge-dot")];
  const previous = root.querySelector("#hero-challenge-prev");
  const next = root.querySelector("#hero-challenge-next");
  if (slides.length < 2 || !previous || !next) return;

  let active = 0;
  let scrollFrame = 0;

  function show(index, behavior = "smooth") {
    active = (index + slides.length) % slides.length;
    track.scrollTo({ left: slides[active].offsetLeft, behavior });
    updateControls();
  }

  function updateControls() {
    dots.forEach((dot, index) => {
      const selected = index === active;
      dot.classList.toggle("is-active", selected);
      dot.setAttribute("aria-current", selected ? "true" : "false");
    });
    previous.disabled = active === 0;
    next.disabled = active === slides.length - 1;
  }

  previous.addEventListener("click", () => show(active - 1));
  next.addEventListener("click", () => show(active + 1));
  dots.forEach((dot, index) => dot.addEventListener("click", () => show(index)));

  track.addEventListener("scroll", () => {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const width = track.clientWidth || 1;
      const index = Math.round(track.scrollLeft / width);
      if (index !== active && index >= 0 && index < slides.length) {
        active = index;
        updateControls();
      }
    });
  }, { passive: true });

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(active + 1);
    }
  });

  updateControls();
})();

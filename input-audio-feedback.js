(() => {
  "use strict";

  // Real, user-recorded keyboard audio from Wikimedia Commons (CC0).
  // The longer typing recording supplies short key-click snippets; the IBM
  // Model M sample ends with a recorded Enter press for submit actions.
  const KEYBOARD_AUDIO = "https://commons.wikimedia.org/wiki/Special:FilePath/Keyboard_noise.ogg";
  const ENTER_AUDIO = "https://commons.wikimedia.org/wiki/Special:FilePath/IBM_M2_sound.ogg";
  const KEYBOARD_CLIP_SECONDS = 0.105;
  const ENTER_START_SECONDS = 3.55;
  const ENTER_CLIP_SECONDS = 0.68;
  const MIN_KEY_INTERVAL_MS = 48;

  let keyboardAudio;
  let enterAudio;
  let lastKeyAt = 0;
  let lastSubmitAt = 0;
  let audioUnlocked = false;

  const isEditable = (target) => {
    if (!(target instanceof Element)) return false;
    if (target.closest("[contenteditable='true'], [role='textbox']")) return true;
    return target.matches(
      "textarea, select, input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='file']):not([type='hidden'])"
    );
  };

  const makeAudio = (src) => {
    const audio = new Audio(src);
    audio.preload = "auto";
    audio.volume = 0.24;
    return audio;
  };

  const unlockAudio = () => {
    if (audioUnlocked) return;
    audioUnlocked = true;
    keyboardAudio = makeAudio(KEYBOARD_AUDIO);
    enterAudio = makeAudio(ENTER_AUDIO);
    keyboardAudio.load();
    enterAudio.load();
  };

  const playKeyboard = () => {
    unlockAudio();
    if (!keyboardAudio) return;
    const now = performance.now();
    if (now - lastKeyAt < MIN_KEY_INTERVAL_MS) return;
    lastKeyAt = now;

    try {
      keyboardAudio.pause();
      keyboardAudio.currentTime = 0;
      const play = keyboardAudio.play();
      if (play && typeof play.then === "function") {
        play.then(() => {
          window.setTimeout(() => keyboardAudio.pause(), KEYBOARD_CLIP_SECONDS * 1000);
        }).catch(() => {});
      }
    } catch (_) {}
  };

  const playSubmit = () => {
    const now = performance.now();
    if (now - lastSubmitAt < 260) return;
    lastSubmitAt = now;
    unlockAudio();
    if (!enterAudio) return;
    try {
      enterAudio.pause();
      enterAudio.currentTime = ENTER_START_SECONDS;
      const play = enterAudio.play();
      if (play && typeof play.then === "function") {
        play.then(() => {
          window.setTimeout(() => enterAudio.pause(), ENTER_CLIP_SECONDS * 1000);
        }).catch(() => {});
      }
    } catch (_) {}
  };

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key.length !== 1 && event.key !== "Backspace" && event.key !== "Delete") return;
    if (isEditable(event.target)) playKeyboard();
  }, true);

  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest("button[type='submit'], input[type='submit'], .registration-submit, [data-sound-send]")
      : null;
    if (button && !button.disabled && button.getAttribute("aria-disabled") !== "true") {
      if (!button.form || button.form.checkValidity()) playSubmit();
    }
  }, true);

  document.addEventListener("submit", (event) => {
    if (event.defaultPrevented) return;
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.querySelector("button[type='submit'], input[type='submit'], .registration-submit, [data-sound-send]")) {
      playSubmit();
    }
  }, true);
})();
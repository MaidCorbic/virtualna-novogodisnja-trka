(() => {
  "use strict";

  // Real mechanical-keyboard recording and a separate, clear notification sound.
  const KEYBOARD_AUDIO = "https://commons.wikimedia.org/wiki/Special:FilePath/Modelm.ogg";
  const SEND_AUDIO = "https://commons.wikimedia.org/wiki/Special:FilePath/Simple_Happy_Beep.ogg";
  const KEYBOARD_CLIP_SECONDS = 0.18;
  const SEND_CLIP_SECONDS = 0.82;
  const MIN_KEY_INTERVAL_MS = 42;
  const SEND_DEBOUNCE_MS = 320;

  const keyboardPlayers = [];
  let keyboardPlayerIndex = 0;
  let sendAudio;
  let lastKeyAt = 0;
  let lastSendAt = 0;
  let audioUnlocked = false;

  const isEditable = (target) => {
    if (!(target instanceof Element)) return false;
    if (target.closest("[contenteditable='true'], [role='textbox']")) return true;
    return target.matches(
      "textarea, select, input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='file']):not([type='hidden'])"
    );
  };

  const makeAudio = (src, volume) => {
    const audio = new Audio(src);
    audio.preload = "auto";
    audio.volume = volume;
    return audio;
  };

  const unlockAudio = () => {
    if (audioUnlocked) return;
    audioUnlocked = true;
    for (let i = 0; i < 4; i += 1) {
      const player = makeAudio(KEYBOARD_AUDIO, 0.32);
      player.load();
      keyboardPlayers.push(player);
    }
    sendAudio = makeAudio(SEND_AUDIO, 0.28);
    sendAudio.load();
  };

  const playKeyboard = () => {
    unlockAudio();
    const now = performance.now();
    if (now - lastKeyAt < MIN_KEY_INTERVAL_MS) return;
    lastKeyAt = now;

    // A small preloaded voice pool keeps rapid typing responsive without re-downloading audio.
    const click = keyboardPlayers[keyboardPlayerIndex];
    keyboardPlayerIndex = (keyboardPlayerIndex + 1) % keyboardPlayers.length;
    if (!click) return;
    try {
      click.pause();
      click.currentTime = 0;
      const play = click.play();
      if (play && typeof play.then === "function") {
        play.then(() => window.setTimeout(() => click.pause(), KEYBOARD_CLIP_SECONDS * 1000)).catch(() => {});
      }
    } catch (_) {}
  };

  const playSend = () => {
    const now = performance.now();
    if (now - lastSendAt < SEND_DEBOUNCE_MS) return;
    lastSendAt = now;
    unlockAudio();
    if (!sendAudio) return;
    try {
      sendAudio.pause();
      sendAudio.currentTime = 0;
      const play = sendAudio.play();
      if (play && typeof play.then === "function") {
        play.then(() => {
          window.setTimeout(() => sendAudio.pause(), SEND_CLIP_SECONDS * 1000);
        }).catch(() => {});
      }
    } catch (_) {}
  };

  const handleTyping = (event) => {
    if (event.defaultPrevented || event.isComposing || !isEditable(event.target)) return;
    playKeyboard();
  };

  // keydown covers physical keyboards; beforeinput also covers mobile virtual keyboards.
  document.addEventListener("keydown", (event) => {
    if (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete") {
      handleTyping(event);
    }
  }, true);
  document.addEventListener("beforeinput", handleTyping, true);

  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest("button[type='submit'], input[type='submit'], .registration-submit, [data-sound-send]")
      : null;
    if (button && !button.disabled && button.getAttribute("aria-disabled") !== "true") {
      if (!button.form || button.form.checkValidity()) playSend();
    }
  }, true);

  document.addEventListener("submit", (event) => {
    if (event.defaultPrevented) return;
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.querySelector("button[type='submit'], input[type='submit'], .registration-submit, [data-sound-send]")) {
      playSend();
    }
  }, true);
})();
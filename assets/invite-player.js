// =============================================================================
// Vivien & Sundeep — 4K Full-Screen Invitation & Smooth Cards Showcase
// To enable background music, paste your audio file path or direct URL below.
// =============================================================================
const INVITATION_CONFIG = {
  audioUrl: "",           // e.g. "./assets/music.mp3" or "https://..."
  audioVolume: 0.45,      // Gentle listening volume (0.0 - 1.0)
  audioFadeMs: 1400,      // Smooth fade-in duration when sound is unmuted
  rsvpUrl: "https://withjoy.com/sundeepkhandpur-and-vivienkong"
};

(function initInvitationPlayer() {
  const cinemaStage    = document.getElementById("cinema-stage");
  const video          = document.getElementById("invite-video");
  const progressFill   = document.getElementById("video-progress-fill");
  const overlayBtn     = document.getElementById("stage-overlay-btn");
  const overlayLabel   = document.getElementById("stage-overlay-label");
  const replayBtn      = document.getElementById("replay-btn");
  const soundPill      = document.getElementById("sound-pill");
  const soundLabel     = document.getElementById("sound-pill-label");
  const bgAudio        = document.getElementById("bg-audio");
  const rsvpLink       = document.getElementById("rsvp-link");
  const cardsGallery   = document.getElementById("cards-gallery");
  const cardButtons    = document.querySelectorAll(".suite-card-btn");
  const lightbox       = document.getElementById("card-lightbox");
  const lightboxImg    = document.getElementById("lightbox-img");
  const lightboxSave   = document.getElementById("lightbox-save");
  const lightboxClose  = document.getElementById("lightbox-close");

  if (rsvpLink) rsvpLink.href = INVITATION_CONFIG.rsvpUrl;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cardsAtSec = parseFloat(document.body.dataset.cardsAt || "0") || 0;
  let cardsShown = false;
  let pauseAfterCrossfadeTimer = null;

  // ---------------------------------------------------------------------------
  // 1. Hover / Pointer Reveal (Hide buttons cleanly during video playback!)
  // ---------------------------------------------------------------------------
  let hideControlsTimer = null;

  function revealControlsTemporarily(ms) {
    document.body.classList.add("controls-visible");
    if (hideControlsTimer) clearTimeout(hideControlsTimer);
    hideControlsTimer = setTimeout(() => {
      document.body.classList.remove("controls-visible");
    }, ms);
  }

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !cardsShown) {
      revealControlsTemporarily(2000);
    }
  }, { passive: true });

  document.addEventListener("mouseleave", () => {
    if (hideControlsTimer) clearTimeout(hideControlsTimer);
    document.body.classList.remove("controls-visible");
  });

  // ---------------------------------------------------------------------------
  // 2. Optional Background Music (Unlocked smoothly on first guest tap)
  // ---------------------------------------------------------------------------
  let audioFadeRaf = null;
  let audioUnlocked = false;
  const assetPrefix = document.body.dataset.assetPrefix || "./assets/";
  const resolvedAudioUrl = INVITATION_CONFIG.audioUrl.trim().startsWith("./assets/")
    ? assetPrefix + INVITATION_CONFIG.audioUrl.trim().slice("./assets/".length)
    : INVITATION_CONFIG.audioUrl.trim();
  const hasAudio = Boolean(resolvedAudioUrl);

  if (hasAudio && bgAudio && soundPill) {
    bgAudio.src = resolvedAudioUrl;
    bgAudio.volume = 0;
    soundPill.hidden = false;
  }

  function fadeAudio(targetVol, ms, onDone) {
    if (!bgAudio) return;
    if (audioFadeRaf) cancelAnimationFrame(audioFadeRaf);
    const startVol = bgAudio.volume;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / Math.max(1, ms));
      bgAudio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * p));
      if (p < 1) audioFadeRaf = requestAnimationFrame(tick);
      else if (onDone) onDone();
    }
    audioFadeRaf = requestAnimationFrame(tick);
  }

  function setSoundUI(playing) {
    if (!soundPill || !soundLabel) return;
    soundPill.classList.toggle("is-unmuted", playing);
    soundLabel.textContent = playing ? "Sound On" : "Tap for Sound";
    soundPill.setAttribute("aria-label", playing ? "Mute music" : "Play music");
  }

  function enableSound() {
    if (!hasAudio || !bgAudio) return;
    bgAudio.volume = 0;
    const playPromise = bgAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.then(() => {
        audioUnlocked = true;
        setSoundUI(true);
        fadeAudio(INVITATION_CONFIG.audioVolume, INVITATION_CONFIG.audioFadeMs);
      }).catch(() => setSoundUI(false));
    }
  }

  if (soundPill) {
    soundPill.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!hasAudio || !bgAudio) return;
      if (bgAudio.paused) enableSound();
      else fadeAudio(0, 350, () => { bgAudio.pause(); setSoundUI(false); });
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Smooth Crossfade: 4K Video -> Side-by-Side 4K Cards Showcase (+ Replay!)
  // ---------------------------------------------------------------------------
  function showOverlay(text) {
    if (!overlayBtn || !overlayLabel) return;
    overlayLabel.textContent = text;
    overlayBtn.hidden = false;
  }

  function hideOverlay() {
    if (overlayBtn) overlayBtn.hidden = true;
  }

  function transitionToCards() {
    if (cardsShown) return;
    cardsShown = true;
    hideOverlay();
    document.body.classList.remove("is-paused");
    if (progressFill) progressFill.style.width = "100%";
    document.body.classList.add("showing-cards");
    if (cardsGallery) cardsGallery.setAttribute("aria-hidden", "false");
    if (replayBtn) replayBtn.hidden = false;
    // Let the video keep smoothly dissolving beneath the rising 4K cards, then pause quietly
    if (pauseAfterCrossfadeTimer) clearTimeout(pauseAfterCrossfadeTimer);
    pauseAfterCrossfadeTimer = setTimeout(() => {
      if (cardsShown && video && !video.paused) {
        video.pause();
      }
    }, 1300);
  }

  function replayVideo() {
    if (!video) return;
    if (pauseAfterCrossfadeTimer) {
      clearTimeout(pauseAfterCrossfadeTimer);
      pauseAfterCrossfadeTimer = null;
    }
    cardsShown = false;
    document.body.classList.remove("showing-cards", "is-paused", "controls-visible");
    if (cardsGallery) cardsGallery.setAttribute("aria-hidden", "true");
    if (replayBtn) replayBtn.hidden = true;
    if (progressFill) progressFill.style.width = "0%";
    hideOverlay();
    if (cinemaStage) cinemaStage.classList.remove("is-video-ready");
    video.currentTime = 0;
    video.muted = true;
    video.play().then(markVideoReady).catch(() => {
      document.body.classList.add("is-paused");
      showOverlay("Tap to Play");
    });
    if (hasAudio && !audioUnlocked) enableSound();
  }

  function markVideoReady() {
    if (cinemaStage && !cinemaStage.classList.contains("is-video-ready")) {
      cinemaStage.classList.add("is-video-ready");
    }
  }

  function attemptAutoplay() {
    if (!video) return;
    if (prefersReducedMotion) {
      video.pause();
      transitionToCards();
      return;
    }
    video.muted = true;
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        document.body.classList.remove("is-paused");
        hideOverlay();
      }).catch(() => {
        document.body.classList.add("is-paused");
        showOverlay("Tap to Play");
      });
    }
  }

  if (video) {
    video.addEventListener("playing", markVideoReady);
    video.addEventListener("timeupdate", () => {
      if (video.currentTime > 0.02) markVideoReady();
      if (!video.duration || video.duration <= 0) return;
      const targetEnd = (cardsAtSec > 0 && cardsAtSec < video.duration) ? cardsAtSec : video.duration;
      const pct = Math.min(100, (video.currentTime / targetEnd) * 100);
      if (progressFill) progressFill.style.width = pct.toFixed(2) + "%";
      if (!cardsShown && (video.currentTime >= targetEnd || video.duration - video.currentTime <= 0.45)) {
        transitionToCards();
      }
    });

    video.addEventListener("play", () => {
      document.body.classList.remove("is-paused");
      hideOverlay();
    });

    video.addEventListener("pause", () => {
      if (!video.ended && !cardsShown) {
        document.body.classList.add("is-paused");
        showOverlay("Resume");
      }
    });

    video.addEventListener("ended", () => {
      transitionToCards();
    });

    video.addEventListener("click", () => {
      if (cardsShown) return;
      revealControlsTemporarily(2600);
      if (hasAudio && !audioUnlocked && !video.paused) {
        enableSound();
        return;
      }
      if (video.paused) {
        video.play().catch(() => {});
        if (hasAudio && !audioUnlocked) enableSound();
      } else {
        video.pause();
      }
    });

    if (video.readyState >= 2) attemptAutoplay();
    else video.addEventListener("loadeddata", attemptAutoplay, { once: true });
    setTimeout(() => {
      if (!prefersReducedMotion && !cardsShown && video.paused && video.currentTime === 0) {
        attemptAutoplay();
      }
    }, 350);
  }

  if (overlayBtn && video) {
    overlayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      video.play().catch(() => {});
      if (hasAudio && !audioUnlocked) enableSound();
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", replayVideo);
  }

  // ---------------------------------------------------------------------------
  // 4. Individual 4K Card Click -> Full-Size 4K Lightbox (<dialog>)
  // ---------------------------------------------------------------------------
  cardButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      const src = btn.dataset.cardSrc || "";
      const alt = btn.dataset.cardAlt || "Wedding Invitation Card";
      const downloadName = btn.dataset.cardDownload || "Vivien-and-Sundeep-4K.png";
      const shape = btn.dataset.cardShape || "rect";

      lightboxImg.src = src;
      lightboxImg.alt = alt;
      lightboxImg.className = shape === "oval" ? "is-oval" : "is-rect";
      if (lightboxSave) {
        lightboxSave.href = src;
        lightboxSave.setAttribute("download", downloadName);
      }
      btn.blur();
      lightbox.showModal();
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
    });
  });

  if (lightboxClose && lightbox) {
    lightboxClose.addEventListener("click", () => lightbox.close());
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener("close", () => {
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
    });
  }
})();

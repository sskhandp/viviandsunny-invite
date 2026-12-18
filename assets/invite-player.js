// =============================================================================
// Vivien & Sundeep — Autoplay Invitation Controller
// To enable background music, paste your audio file path or direct URL below.
// =============================================================================
const INVITATION_CONFIG = {
  audioUrl: "",           // e.g. "./assets/music.mp3" or "https://..."
  audioVolume: 0.45,      // Gentle listening volume (0.0 - 1.0)
  audioFadeMs: 1400,      // Smooth fade-in duration when sound is unmuted
  rsvpUrl: "https://withjoy.com/sundeepkhandpur-and-vivienkong"
};

(function initInvitationPlayer() {
  const pageMode     = document.body.dataset.inviteMode || "wedding-only";
  const video        = document.getElementById("invite-video");
  const progressFill = document.getElementById("video-progress-fill");
  const overlayBtn   = document.getElementById("stage-overlay-btn");
  const overlayLabel = document.getElementById("stage-overlay-label");
  const soundPill    = document.getElementById("sound-pill");
  const soundLabel   = document.getElementById("sound-pill-label");
  const bgAudio      = document.getElementById("bg-audio");
  const rsvpLink     = document.getElementById("rsvp-link");
  const staticBtn    = document.getElementById("view-static-btn");
  const icsBtn       = document.getElementById("add-calendar-btn");
  const lightbox     = document.getElementById("card-lightbox");
  const lightboxClose = document.getElementById("lightbox-close");

  if (rsvpLink) rsvpLink.href = INVITATION_CONFIG.rsvpUrl;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------------------
  // 1. Optional Background Music (Unlocked smoothly on first guest tap)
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
  // 2. Seamless Muted Autoplay + Clean Tap Pause/Replay Controls
  // ---------------------------------------------------------------------------
  function showOverlay(text) {
    if (!overlayBtn || !overlayLabel) return;
    overlayLabel.textContent = text;
    overlayBtn.hidden = false;
  }

  function hideOverlay() {
    if (overlayBtn) overlayBtn.hidden = true;
  }

  function attemptAutoplay() {
    if (!video) return;
    if (prefersReducedMotion) {
      video.pause();
      showOverlay("Play Invitation");
      return;
    }
    video.muted = true;
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => hideOverlay()).catch(() => {
        showOverlay("Tap to Play");
      });
    }
  }

  if (video) {
    video.addEventListener("timeupdate", () => {
      if (progressFill && video.duration > 0) {
        const pct = Math.min(100, (video.currentTime / video.duration) * 100);
        progressFill.style.width = pct.toFixed(2) + "%";
      }
    });

    video.addEventListener("play", () => hideOverlay());

    video.addEventListener("pause", () => {
      if (!video.ended) showOverlay("Resume");
    });

    video.addEventListener("ended", () => {
      if (progressFill) progressFill.style.width = "100%";
      showOverlay("Replay Invitation");
    });

    video.addEventListener("click", () => {
      if (hasAudio && !audioUnlocked && !video.paused) {
        enableSound();
        return;
      }
      if (video.ended) {
        video.currentTime = 0;
        video.play().catch(() => {});
        if (hasAudio && !audioUnlocked) enableSound();
      } else if (video.paused) {
        video.play().catch(() => {});
        if (hasAudio && !audioUnlocked) enableSound();
      } else {
        video.pause();
      }
    });

    if (video.readyState >= 2) attemptAutoplay();
    else video.addEventListener("loadeddata", attemptAutoplay, { once: true });
    // Safety net for browsers where loadeddata fires before listener
    setTimeout(() => {
      if (!prefersReducedMotion && video.paused && video.currentTime === 0) attemptAutoplay();
    }, 350);
  }

  if (overlayBtn && video) {
    overlayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => {});
      if (hasAudio && !audioUnlocked) enableSound();
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Static Card Lightbox Preview (<dialog>)
  // ---------------------------------------------------------------------------
  if (staticBtn && lightbox) {
    staticBtn.addEventListener("click", () => lightbox.showModal());
  }
  if (lightboxClose && lightbox) {
    lightboxClose.addEventListener("click", () => lightbox.close());
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) lightbox.close();
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Calendar Download (.ics — Reads page-scoped events cleanly!)
  // ---------------------------------------------------------------------------
  if (icsBtn) {
    icsBtn.addEventListener("click", () => {
      const cfg = window.INVITE_CALENDAR || {
        filename: "Vivien-and-Sundeep-Wedding.ics",
        events: []
      };
      const ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Vivien and Sundeep Wedding//EN",
        "CALSCALE:GREGORIAN",
        ...cfg.events,
        "END:VCALENDAR"
      ].join("\r\n");

      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = cfg.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
})();

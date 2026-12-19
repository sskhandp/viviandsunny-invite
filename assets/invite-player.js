// =============================================================================
// Vivien & Sundeep — 4K Full-Screen Invitation & Smooth Cards Showcase
// To enable background music, paste your audio file path or direct URL below.
// =============================================================================
const INVITATION_CONFIG = {
  audioUrl: "./assets/wedding-music.m4a?v=20261218g",
  audioVolume: 0.52,      // Warm listening volume (0.0 - 1.0)
  audioFadeMs: 900,       // Smooth fade-in duration when sound starts
  audioFadeOutMs: 3200,   // Slow cinematic fade-out once video finishes
  rsvpUrl: "https://withjoy.com/sundeepkhandpur-and-vivienkong"
};

(function initInvitationPlayer() {
  const cinemaStage    = document.getElementById("cinema-stage");
  const cinemaPoster   = document.getElementById("cinema-poster");
  const video          = document.getElementById("invite-video");
  const inviteLoader   = document.getElementById("invite-loader");
  const loaderBar      = document.getElementById("invite-loader-bar");
  const loaderPct      = document.getElementById("invite-loader-pct");
  const openInviteBtn  = document.getElementById("open-invite-btn");
  const openInviteLbl  = document.getElementById("open-invite-label");
  const progressFill   = document.getElementById("video-progress-fill");
  const overlayBtn     = document.getElementById("stage-overlay-btn");
  const overlayLabel   = document.getElementById("stage-overlay-label");
  const replayBtn      = document.getElementById("replay-btn");
  const soundPill      = document.getElementById("sound-pill");
  const bgAudio        = document.getElementById("bg-audio");
  const rsvpLink       = document.getElementById("rsvp-link");
  const cardsGallery   = document.getElementById("cards-gallery");
  const cardButtons    = document.querySelectorAll(".suite-card-btn");
  const lightbox       = document.getElementById("card-lightbox");
  const lightboxWrap   = document.getElementById("lightbox-card-wrap");
  const lightboxImg    = document.getElementById("lightbox-img");
  const lightboxFoil   = document.getElementById("lightbox-foil-shimmer");
  const lightboxFlip   = document.getElementById("lightbox-flip");
  const lightboxSave   = document.getElementById("lightbox-save");
  const lightboxClose  = document.getElementById("lightbox-close");

  if (rsvpLink) rsvpLink.href = INVITATION_CONFIG.rsvpUrl;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const portraitMedia = window.matchMedia("(max-aspect-ratio: 1/1)");
  const isPortraitMode = () => portraitMedia.matches;
  let activeVariant = isPortraitMode() ? "mobile" : "desktop";
  const cardsAtSec = parseFloat(document.body.dataset.cardsAt || "0") || 0;
  let cardsShown = false;
  let morphCleanupTimer = null;

  // ---------------------------------------------------------------------------
  // 0. One-Shot Champagne-Gold Initial Video Buffer Progress
  //    - Runs ONLY ONCE before initial playback opens; never loops or repeats!
  // ---------------------------------------------------------------------------
  let loaderTarget = 0;
  let loaderShown = 0;
  let loaderActive = false;
  let loaderFinishing = false;
  let loaderRetired = false;
  let loaderRaf = null;
  let loaderHideTimer = null;
  let loaderRetireTimer = null;
  let loaderDelayTimer = null;
  let loaderLastTick = 0;

  function paintLoader(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const rounded = Math.round(clamped);
    if (loaderBar) {
      loaderBar.setAttribute("aria-valuenow", String(rounded));
      loaderBar.style.setProperty("--loader-pct", `${clamped.toFixed(2)}%`);
    }
    if (loaderPct) loaderPct.textContent = `${rounded}%`;
  }

  function computeBufferedProgress() {
    if (!video) return 0;
    const rs = video.readyState;
    let floor = 8;
    if (rs >= 1) floor = Math.max(floor, 34);
    if (rs >= 2) floor = Math.max(floor, 74);
    if (rs >= 3) floor = Math.max(floor, 90);
    if (rs >= 4) floor = Math.max(floor, 97);

    if (video.duration > 0 && video.buffered && video.buffered.length > 0) {
      let aheadEnd = 0;
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.buffered.start(i) <= 0.5 && video.buffered.end(i) > aheadEnd) {
          aheadEnd = video.buffered.end(i);
        }
      }
      const neededWindow = Math.min(video.duration, 4.5);
      const ratio = Math.max(0, Math.min(1, aheadEnd / Math.max(0.5, neededWindow)));
      floor = Math.max(floor, 34 + ratio * 58);
    }
    return Math.min(97, floor);
  }

  function tickLoader(now) {
    if (!loaderActive && !loaderFinishing) {
      loaderRaf = null;
      return;
    }
    const dt = loaderLastTick ? Math.min(0.08, (now - loaderLastTick) / 1000) : 0.016;
    loaderLastTick = now;

    if (!loaderFinishing) {
      const cap = Math.max(loaderTarget, 32);
      if (loaderTarget < 94) {
        const room = Math.max(0, cap - loaderShown);
        loaderTarget = Math.min(95, loaderTarget + dt * (room > 10 ? 2.2 : 1.4));
      }
      const nextReal = computeBufferedProgress();
      if (nextReal > loaderTarget) loaderTarget = nextReal;
    }

    const easeRate = loaderFinishing ? 0.24 : 0.12;
    loaderShown += (loaderTarget - loaderShown) * (1 - Math.pow(1 - easeRate, dt * 60));
    if (loaderFinishing && Math.abs(100 - loaderShown) < 0.45) {
      loaderShown = 100;
    }
    paintLoader(loaderShown);

    if (loaderFinishing && loaderShown >= 100) {
      loaderRaf = null;
      loaderActive = false;
      loaderFinishing = false;
      if (loaderHideTimer) clearTimeout(loaderHideTimer);
      loaderHideTimer = setTimeout(() => {
        document.body.classList.remove("is-loading-video");
        if (inviteLoader) {
          inviteLoader.classList.remove("is-visible");
          inviteLoader.classList.add("is-done");
          if (loaderRetireTimer) clearTimeout(loaderRetireTimer);
          loaderRetireTimer = setTimeout(() => {
            if (inviteLoader && loaderRetired) inviteLoader.hidden = true;
          }, 520);
        }
      }, 160);
      return;
    }
    loaderRaf = requestAnimationFrame(tickLoader);
  }

  function startLoader() {
    if (!inviteLoader || loaderRetired || loaderActive || prefersReducedMotion || cardsShown) return;
    if (loaderHideTimer) { clearTimeout(loaderHideTimer); loaderHideTimer = null; }
    if (loaderDelayTimer) { clearTimeout(loaderDelayTimer); loaderDelayTimer = null; }
    loaderFinishing = false;
    loaderActive = true;
    const realNow = computeBufferedProgress();
    loaderTarget = Math.max(loaderTarget, realNow, 10);
    if (loaderShown < 4) loaderShown = 4;
    paintLoader(loaderShown);
    inviteLoader.hidden = false;
    inviteLoader.classList.remove("is-done");

    loaderDelayTimer = setTimeout(() => {
      if (!loaderActive || loaderRetired || cardsShown) return;
      document.body.classList.add("is-loading-video");
      inviteLoader.classList.add("is-visible");
    }, 120);

    if (!loaderRaf) {
      loaderLastTick = 0;
      loaderRaf = requestAnimationFrame(tickLoader);
    }
  }

  function bumpLoaderProgress() {
    if (!loaderActive || loaderRetired) return;
    const realNow = computeBufferedProgress();
    if (realNow > loaderTarget) loaderTarget = realNow;
  }

  function completeLoader() {
    if (!inviteLoader || loaderRetired) return;
    loaderRetired = true;
    if (loaderDelayTimer) { clearTimeout(loaderDelayTimer); loaderDelayTimer = null; }
    if (!inviteLoader.classList.contains("is-visible")) {
      loaderActive = false;
      loaderFinishing = false;
      if (loaderRaf) { cancelAnimationFrame(loaderRaf); loaderRaf = null; }
      document.body.classList.remove("is-loading-video");
      inviteLoader.classList.remove("is-visible");
      inviteLoader.classList.add("is-done");
      inviteLoader.hidden = true;
      return;
    }
    loaderTarget = 100;
    loaderFinishing = true;
    if (!loaderRaf) {
      loaderLastTick = 0;
      loaderRaf = requestAnimationFrame(tickLoader);
    }
  }

  function syncVideoVariant(forceReload) {
    if (!video) return;
    const portrait = isPortraitMode();
    const nextVariant = portrait ? "mobile" : "desktop";
    const nextSrc = portrait ? video.dataset.srcMobile : video.dataset.srcDesktop;
    const nextPoster = portrait ? video.dataset.posterMobile : video.dataset.posterDesktop;
    if (cinemaPoster && nextPoster && cinemaPoster.getAttribute("src") !== nextPoster) {
      cinemaPoster.src = nextPoster;
    }
    if (nextPoster && video.getAttribute("poster") !== nextPoster) {
      video.poster = nextPoster;
    }
    if (!forceReload && nextVariant === activeVariant && video.getAttribute("src")) return;
    activeVariant = nextVariant;
    if (!nextSrc || video.getAttribute("src") === nextSrc) return;

    const resumeTime = (!cardsShown && video.currentTime > 0.1) ? video.currentTime : 0;
    const wasPaused = video.paused;
    if (cinemaStage) cinemaStage.classList.remove("is-video-ready");
    video.src = nextSrc;
    video.load();
    if (!cardsShown && !prefersReducedMotion) {
      video.addEventListener("loadedmetadata", () => {
        if (resumeTime > 0 && resumeTime < (video.duration || 999)) {
          try { video.currentTime = resumeTime; } catch (_) {}
        }
        if (!wasPaused && hasOpened) {
          video.play().then(markVideoReady).catch(() => {});
        }
      }, { once: true });
    }
  }

  if (typeof portraitMedia.addEventListener === "function") {
    portraitMedia.addEventListener("change", () => syncVideoVariant(false));
  } else if (typeof portraitMedia.addListener === "function") {
    portraitMedia.addListener(() => syncVideoVariant(false));
  }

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
  // 1b. Strict Horizontal-Only Touch Lock on Static Cards (Blocks iOS Safari
  //     vertical scroll / rubber-band bounce while keeping sideways swipe native)
  // ---------------------------------------------------------------------------
  let touchStartX = 0;
  let touchStartY = 0;
  let touchAxis = null;
  let touchInHorizontalRow = false;

  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchAxis = null;
    touchInHorizontalRow = Boolean(e.target && e.target.closest && e.target.closest(".cards-row-duo"));
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (e.touches.length !== 1) return;
    if (lightbox && lightbox.open) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartX);
    const dy = Math.abs(e.touches[0].clientY - touchStartY);
    if (!touchAxis && (dx > 4 || dy > 4)) {
      touchAxis = (touchInHorizontalRow && dx >= dy) ? "x" : "y";
    }
    if (touchAxis === "y" || (!touchInHorizontalRow && dy > 2)) {
      e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener("touchend", () => { touchAxis = null; }, { passive: true });
  document.addEventListener("touchcancel", () => { touchAxis = null; }, { passive: true });

  // ---------------------------------------------------------------------------
  // 2. Background Music (ON by default! Uses Web Audio GainNode + Safari
  //    playback audioSession so unmuted audio & slow 3.2s fade-out work on iOS!)
  // ---------------------------------------------------------------------------
  let audioFadeRaf = null;
  let audioStopTimer = null;
  let audioUnlocked = false;
  let userMutedExplicitly = false;
  let pausedByVisibility = false;
  let awaitingOpen = false;
  let hasOpened = false;
  let audioCtx = null;
  let gainNode = null;
  let sourceNode = null;
  const assetPrefix = document.body.dataset.assetPrefix || "./assets/";
  const resolvedAudioUrl = INVITATION_CONFIG.audioUrl.trim().startsWith("./assets/")
    ? assetPrefix + INVITATION_CONFIG.audioUrl.trim().slice("./assets/".length)
    : INVITATION_CONFIG.audioUrl.trim();
  const hasAudio = Boolean(resolvedAudioUrl);

  function ensureAudioGraph() {
    if (!bgAudio || sourceNode) return;
    // Allow intentional music playback even when iPhone physical Silent switch is on (Safari 17+)
    if (typeof navigator !== "undefined" && navigator.audioSession) {
      try { navigator.audioSession.type = "playback"; } catch (_) {}
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      audioCtx = new Ctx();
      sourceNode = audioCtx.createMediaElementSource(bgAudio);
      gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(INVITATION_CONFIG.audioVolume, audioCtx.currentTime);
      sourceNode.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      bgAudio.volume = 1;
    } catch (_) {
      audioCtx = null;
      gainNode = null;
      sourceNode = null;
    }
  }

  function clearAudioTimers() {
    if (audioFadeRaf) { cancelAnimationFrame(audioFadeRaf); audioFadeRaf = null; }
    if (audioStopTimer) { clearTimeout(audioStopTimer); audioStopTimer = null; }
  }

  function fadeAudio(targetVol, ms, onDone) {
    if (!bgAudio) return;
    clearAudioTimers();
    const clampedTarget = Math.max(0, Math.min(1, targetVol));
    if (gainNode && audioCtx) {
      const scheduleRamp = () => {
        const now = audioCtx.currentTime;
        const cur = gainNode.gain.value;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(cur, now);
        gainNode.gain.linearRampToValueAtTime(clampedTarget, now + Math.max(0.05, ms / 1000));
        if (onDone) {
          audioStopTimer = setTimeout(() => {
            audioStopTimer = null;
            onDone();
          }, Math.max(50, ms) + 50);
        }
      };
      if (audioCtx.state === "suspended") {
        audioCtx.resume().then(scheduleRamp).catch(scheduleRamp);
      } else {
        scheduleRamp();
      }
      return;
    }
    const startVol = bgAudio.volume;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / Math.max(1, ms));
      bgAudio.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * p));
      if (p < 1) audioFadeRaf = requestAnimationFrame(tick);
      else {
        audioFadeRaf = null;
        if (onDone) onDone();
      }
    }
    audioFadeRaf = requestAnimationFrame(tick);
  }

  function fadeOutAndStopAudio(ms) {
    if (!hasAudio || !bgAudio || bgAudio.paused) return;
    fadeAudio(0, ms, () => {
      bgAudio.pause();
      try { bgAudio.currentTime = 0; } catch (_) {}
      setSoundUI(false);
    });
  }

  function setSoundUI(on) {
    if (!soundPill) return;
    soundPill.classList.toggle("is-unmuted", on);
    soundPill.setAttribute("aria-pressed", on ? "true" : "false");
    soundPill.setAttribute("aria-label", on ? "Mute music" : "Unmute music");
    soundPill.setAttribute("title", on ? "Mute music" : "Unmute music");
  }

  function startAudioPlayback(fromUserGesture, onResult) {
    if (!hasAudio || !bgAudio || userMutedExplicitly) {
      if (onResult) onResult(false);
      return;
    }
    clearAudioTimers();
    if (fromUserGesture) {
      ensureAudioGraph();
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    }
    if (gainNode && audioCtx) {
      const now = audioCtx.currentTime;
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(0.02, now);
      try { bgAudio.volume = 1; } catch (_) {}
    } else {
      try { bgAudio.volume = 0.02; } catch (_) {}
    }
    const playPromise = bgAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.then(() => {
        audioUnlocked = true;
        setSoundUI(true);
        fadeAudio(INVITATION_CONFIG.audioVolume, INVITATION_CONFIG.audioFadeMs);
        if (onResult) onResult(true);
      }).catch(() => {
        if (onResult) onResult(false);
      });
    } else if (onResult) {
      onResult(false);
    }
  }

  function enableSound(fromUserGesture) {
    userMutedExplicitly = false;
    startAudioPlayback(fromUserGesture, (ok) => {
      if (!ok) setSoundUI(false);
    });
  }

  function showTapToOpen() {
    if (hasOpened || cardsShown || prefersReducedMotion) return;
    awaitingOpen = true;
    // Pause loader cleanly without retiring it yet so slow cellular can still show progress after tap if needed
    if (loaderDelayTimer) { clearTimeout(loaderDelayTimer); loaderDelayTimer = null; }
    loaderActive = false;
    document.body.classList.remove("is-loading-video");
    if (inviteLoader) {
      inviteLoader.classList.remove("is-visible");
      inviteLoader.hidden = true;
    }
    document.body.classList.add("awaiting-open");
    if (openInviteLbl) {
      const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches || isPortraitMode();
      openInviteLbl.textContent = isTouch ? "Tap to Open" : "Open Invitation";
    }
    if (openInviteBtn) {
      openInviteBtn.hidden = false;
      requestAnimationFrame(() => {
        if (awaitingOpen && openInviteBtn) openInviteBtn.classList.add("is-visible");
      });
    }
    // Sound stays ON by default (unless guest tapped speaker to mute beforehand)
    setSoundUI(!userMutedExplicitly);
  }

  function hideTapToOpen() {
    awaitingOpen = false;
    document.body.classList.remove("awaiting-open");
    if (openInviteBtn) {
      openInviteBtn.classList.remove("is-visible");
      setTimeout(() => {
        if (!awaitingOpen && openInviteBtn) openInviteBtn.hidden = true;
      }, 520);
    }
  }

  function openInvitationFromTap() {
    if (!video || hasOpened || cardsShown) return;
    hasOpened = true;
    hideTapToOpen();
    // Show one-shot champagne-gold loading progress if 4K video still needs a moment to buffer on cellular
    if (video.readyState < 3) {
      startLoader();
    } else {
      completeLoader();
    }
    // Synchronously unlock & start piano music from note 1 inside this user tap!
    if (hasAudio && !userMutedExplicitly) {
      try { bgAudio.currentTime = 0; } catch (_) {}
      enableSound(true);
    }
    video.muted = true;
    try { video.currentTime = 0; } catch (_) {}
    const vp = video.play();
    if (vp && typeof vp.then === "function") {
      vp.then(markVideoReady).catch(() => {
        document.body.classList.add("is-paused");
        showOverlay("Tap to Play");
        completeLoader();
      });
    } else {
      markVideoReady();
    }
  }

  if (hasAudio && bgAudio && soundPill) {
    bgAudio.src = resolvedAudioUrl;
    bgAudio.volume = 0;
    soundPill.hidden = false;
    setSoundUI(!prefersReducedMotion);
    bgAudio.addEventListener("ended", () => {
      setSoundUI(false);
    });
  }

  if (openInviteBtn) {
    openInviteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openInvitationFromTap();
    });
  }

  if (soundPill) {
    soundPill.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!hasAudio || !bgAudio) return;
      // Before opening the envelope, clicking speaker simply toggles default sound preference
      if (awaitingOpen) {
        userMutedExplicitly = !userMutedExplicitly;
        setSoundUI(!userMutedExplicitly);
        soundPill.blur();
        return;
      }
      if (bgAudio.paused) {
        enableSound(true);
      } else {
        userMutedExplicitly = true;
        fadeAudio(0, 380, () => { bgAudio.pause(); setSoundUI(false); });
      }
      soundPill.blur();
    });
  }

  // Gently pause music if guest switches tabs or locks phone; resume when returning during video
  document.addEventListener("visibilitychange", () => {
    if (!hasAudio || !bgAudio) return;
    if (document.hidden) {
      if (!bgAudio.paused) {
        pausedByVisibility = true;
        bgAudio.pause();
      }
    } else if (pausedByVisibility && !userMutedExplicitly && !cardsShown && hasOpened) {
      pausedByVisibility = false;
      enableSound(false);
    }
  });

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

  function getRenderedVideoBox(videoEl) {
    if (!videoEl) return null;
    const r = videoEl.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const portrait = isPortraitMode();
    const natW = videoEl.videoWidth || (portrait ? 2160 : 3840);
    const natH = videoEl.videoHeight || (portrait ? 3840 : 2160);
    const natAR = natW / natH;
    const boxAR = r.width / r.height;
    const fit = getComputedStyle(videoEl).objectFit;
    let drawW, drawH;
    if (fit === "cover") {
      if (boxAR > natAR) {
        drawW = r.width;
        drawH = r.width / natAR;
      } else {
        drawH = r.height;
        drawW = r.height * natAR;
      }
    } else {
      if (boxAR > natAR) {
        drawH = r.height;
        drawW = r.height * natAR;
      } else {
        drawW = r.width;
        drawH = r.width / natAR;
      }
    }
    return {
      left: r.left + (r.width - drawW) * 0.5,
      top: r.top + (r.height - drawH) * 0.5,
      width: drawW,
      height: drawH
    };
  }

  function transitionToCards() {
    if (cardsShown) return;
    cardsShown = true;
    hideTapToOpen();
    completeLoader();
    hideOverlay();
    document.body.classList.remove("is-paused", "controls-visible");
    if (progressFill) progressFill.style.width = "100%";

    // Freeze the video cleanly at the exact open-folio frame so the cards lift straight off it!
    if (video && !video.paused) video.pause();
    // Slowly fade out the background music so it melts away gracefully once the video is done!
    fadeOutAndStopAudio(INVITATION_CONFIG.audioFadeOutMs);
    const videoBox = getRenderedVideoBox(video);

    if (replayBtn) replayBtn.hidden = false;
    if (cardsGallery) cardsGallery.setAttribute("aria-hidden", "false");

    // 1. Reveal static layout instantaneously (no transition, snap disabled during morph so
    //    iOS Safari never auto-snaps scrollLeft onto Card 2 while Card 1 slides in!)
    if (cardsGallery) cardsGallery.style.transition = "none";
    cardButtons.forEach((btn) => {
      btn.style.transition = "none";
      btn.style.transform = "none";
    });
    const cardsRow = document.querySelector(".cards-row");
    document.body.classList.add("is-morphing-cards", "showing-cards");
    if (cardsRow) cardsRow.scrollLeft = 0;

    // 2. INVERT: Lock each static 4K card pixel-for-pixel onto its exact twin inside the video frame!
    const canFlip = Boolean(videoBox && !prefersReducedMotion);
    if (canFlip) {
      const portrait = isPortraitMode();
      cardButtons.forEach((btn) => {
        const rectStr = (portrait && btn.dataset.videoRectMobile)
          ? btn.dataset.videoRectMobile
          : (btn.dataset.videoRect || "");
        const spec = rectStr.split(",").map(Number);
        if (spec.length !== 4 || spec.some((n) => Number.isNaN(n))) return;
        const [cxN, cyN, wN] = spec;
        const dst = btn.getBoundingClientRect();
        if (!dst.width || !dst.height) return;

        const srcW = videoBox.width * wN;
        const srcCX = videoBox.left + videoBox.width * cxN;
        const srcCY = videoBox.top + videoBox.height * cyN;
        const dstCX = dst.left + dst.width * 0.5;
        const dstCY = dst.top + dst.height * 0.5;

        const dx = srcCX - dstCX;
        const dy = srcCY - dstCY;
        const scale = srcW / dst.width;
        btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;
      });
    }

    // Force synchronous layout flush so browser commits the exact starting inverted coordinates
    if (cardsGallery) void cardsGallery.offsetWidth;

    // 3. PLAY: Smoothly glide & expand each individual 4K card out of the open velvet folio
    //    while the open velvet envelope dissolves softly into the matching floral linen!
    requestAnimationFrame(() => {
      if (cardsGallery) cardsGallery.style.transition = "";
      document.body.classList.add("morph-dissolve");

      if (canFlip) {
        cardButtons.forEach((btn, idx) => {
          const delay = idx === 0 ? "0s" : "0.06s";
          btn.style.transition = `transform 1.38s cubic-bezier(0.16, 1, 0.3, 1) ${delay}`;
          btn.style.transform = "translate3d(0, 0, 0) scale(1)";
        });
      }

      if (morphCleanupTimer) clearTimeout(morphCleanupTimer);
      morphCleanupTimer = setTimeout(() => {
        cardButtons.forEach((btn) => {
          btn.style.transition = "";
          btn.style.transform = "";
        });
        if (cardsRow) cardsRow.scrollLeft = 0;
        document.body.classList.remove("is-morphing-cards");
        if (cardsRow) {
          cardsRow.scrollLeft = 0;
          requestAnimationFrame(() => { cardsRow.scrollLeft = 0; });
        }
      }, 1580);
    });
  }

  function replayVideo() {
    if (!video) return;
    if (morphCleanupTimer) {
      clearTimeout(morphCleanupTimer);
      morphCleanupTimer = null;
    }
    cardsShown = false;
    hasOpened = true;
    hideTapToOpen();
    cardButtons.forEach((btn) => {
      btn.style.transition = "";
      btn.style.transform = "";
    });
    if (cardsGallery) cardsGallery.style.transition = "";
    document.body.classList.remove("showing-cards", "morph-dissolve", "is-morphing-cards", "is-paused", "controls-visible");
    if (cardsGallery) cardsGallery.setAttribute("aria-hidden", "true");
    if (replayBtn) replayBtn.hidden = true;
    if (progressFill) progressFill.style.width = "0%";
    hideOverlay();
    if (cinemaStage) cinemaStage.classList.remove("is-video-ready");
    syncVideoVariant(false);
    video.currentTime = 0;
    video.muted = true;
    video.play().then(markVideoReady).catch(() => {
      document.body.classList.add("is-paused");
      showOverlay("Tap to Play");
    });
    if (hasAudio && bgAudio && !userMutedExplicitly) {
      try { bgAudio.currentTime = 0; } catch (_) {}
      enableSound(true);
    }
  }

  function markVideoReady() {
    if (cinemaStage && !cinemaStage.classList.contains("is-video-ready")) {
      cinemaStage.classList.add("is-video-ready");
    }
    completeLoader();
  }

  function attemptAutoplay() {
    if (!video || hasOpened || awaitingOpen) return;
    if (prefersReducedMotion) {
      video.pause();
      transitionToCards();
      return;
    }
    // If audio is enabled & not muted, first check whether this browser allows unmuted autoplay.
    // On mobile (iOS Safari / Android Chrome) and fresh desktop tabs where sound autoplay is
    // blocked, wait cleanly on the closed velvet envelope with "Tap to Open" so ONE tap opens
    // the envelope AND starts the piano UNMUTED from note 1!
    if (hasAudio && !userMutedExplicitly) {
      startAudioPlayback(false, (audioAllowed) => {
        if (hasOpened || cardsShown) return;
        if (!audioAllowed) {
          showTapToOpen();
          return;
        }
        hasOpened = true;
        video.muted = true;
        const p = video.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            document.body.classList.remove("is-paused");
            hideOverlay();
            markVideoReady();
          }).catch(() => {
            hasOpened = false;
            fadeOutAndStopAudio(200);
            showTapToOpen();
          });
        }
      });
      return;
    }
    hasOpened = true;
    video.muted = true;
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        document.body.classList.remove("is-paused");
        hideOverlay();
        markVideoReady();
      }).catch(() => {
        hasOpened = false;
        showTapToOpen();
      });
    }
  }

  if (video) {
    video.addEventListener("loadedmetadata", bumpLoaderProgress);
    video.addEventListener("progress", bumpLoaderProgress);
    video.addEventListener("loadeddata", bumpLoaderProgress);
    video.addEventListener("canplay", bumpLoaderProgress);
    video.addEventListener("canplaythrough", bumpLoaderProgress);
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
        if (hasAudio && bgAudio && !bgAudio.paused) {
          fadeAudio(0, 260, () => { bgAudio.pause(); setSoundUI(false); });
        }
      }
    });

    video.addEventListener("ended", () => {
      transitionToCards();
    });

    video.addEventListener("click", () => {
      if (cardsShown) return;
      if (awaitingOpen || !hasOpened) {
        openInvitationFromTap();
        return;
      }
      revealControlsTemporarily(2600);
      if (hasAudio && !audioUnlocked && !userMutedExplicitly && !video.paused) {
        enableSound(true);
        return;
      }
      if (video.paused) {
        video.play().catch(() => {});
        if (hasAudio && !userMutedExplicitly && bgAudio && bgAudio.paused) enableSound(true);
      } else {
        video.pause();
      }
    });

    if (cinemaStage) {
      cinemaStage.addEventListener("click", (e) => {
        if (e.target === video) return;
        if (awaitingOpen || !hasOpened) {
          openInvitationFromTap();
        }
      });
    }

    // Immediately probe autoplay: if browser permits sound, buffer + autoplay smoothly;
    // on iOS Safari / Android Chrome / browsers blocking unmuted autoplay, show the
    // sleek "Tap to Open" prompt immediately on the closed velvet envelope (never stuck
    // waiting on iOS preload restrictions!).
    if (prefersReducedMotion) {
      transitionToCards();
    } else if (hasAudio && !userMutedExplicitly) {
      startAudioPlayback(false, (audioAllowed) => {
        if (hasOpened || cardsShown) return;
        if (!audioAllowed) {
          showTapToOpen();
          return;
        }
        // Browser permitted unmuted autoplay! Start video immediately (with loader if still buffering)
        hasOpened = true;
        if (video.readyState < 3) startLoader();
        video.muted = true;
        const p = video.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            document.body.classList.remove("is-paused");
            hideOverlay();
            markVideoReady();
          }).catch(() => {
            hasOpened = false;
            fadeOutAndStopAudio(200);
            showTapToOpen();
          });
        }
      });
    } else {
      if (video.readyState >= 3) attemptAutoplay();
      else {
        startLoader();
        video.addEventListener("canplay", attemptAutoplay, { once: true });
      }
    }
  }

  if (overlayBtn && video) {
    overlayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      video.play().catch(() => {});
      if (hasAudio && !userMutedExplicitly && bgAudio && bgAudio.paused) enableSound(true);
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", replayVideo);
  }

  // ---------------------------------------------------------------------------
  // 4. Individual 4K Card Click -> Fluid Bidirectional FLIP Lightbox (<dialog>)
  //    + Optional 3D Card Flip Icon on Reversible Cards
  // ---------------------------------------------------------------------------
  let activeSourceBtn = null;
  let lightboxRestRect = null;
  let isClosingLightbox = false;
  let lightboxCloseTimer = null;

  function getActiveFaceInfo(btn) {
    const isFlipped = btn.classList.contains("is-flipped") && Boolean(btn.dataset.backSrc);
    return {
      isFlipped,
      hasBack: Boolean(btn.dataset.backSrc),
      src: isFlipped ? btn.dataset.backSrc : (btn.dataset.cardSrc || ""),
      foilMask: isFlipped ? (btn.dataset.backFoil || "") : (btn.dataset.cardFoil || ""),
      alt: isFlipped ? (btn.dataset.backAlt || "Card Back") : (btn.dataset.cardAlt || "Wedding Invitation Card"),
      downloadName: isFlipped
        ? (btn.dataset.backDownload || "Vivien-and-Sundeep-Card-Back.png")
        : (btn.dataset.cardDownload || "Vivien-and-Sundeep-Invitation.png"),
      shape: btn.dataset.cardShape || "rect"
    };
  }

  function applyLightboxFoil(maskUrl) {
    if (!lightboxFoil) return;
    if (maskUrl) {
      const cssUrl = `url("${maskUrl}")`;
      lightboxFoil.style.webkitMaskImage = cssUrl;
      lightboxFoil.style.maskImage = cssUrl;
      lightboxFoil.hidden = false;
    } else {
      lightboxFoil.hidden = true;
      lightboxFoil.style.webkitMaskImage = "";
      lightboxFoil.style.maskImage = "";
    }
  }

  function setSlotMorphHidden(btn, hidden) {
    if (!btn) return;
    btn.classList.toggle("is-morphing-out", hidden);
    const slot = btn.closest(".suite-card-slot");
    if (slot) slot.classList.toggle("is-morphing-out", hidden);
  }

  // Hover Flip Icon buttons (flips sibling card smoothly in 3D without opening lightbox)
  document.querySelectorAll(".card-flip-btn").forEach((flipBtn) => {
    flipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const slot = flipBtn.closest(".suite-card-slot");
      const cardBtn = slot ? slot.querySelector(".suite-card-btn.is-flippable") : null;
      if (!cardBtn) return;
      const flipped = cardBtn.classList.toggle("is-flipped");
      flipBtn.setAttribute("aria-pressed", flipped ? "true" : "false");
      flipBtn.blur();
    });
  });

  function finishLightboxClose() {
    if (lightboxCloseTimer) {
      clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = null;
    }
    if (activeSourceBtn) {
      setSlotMorphHidden(activeSourceBtn, false);
      activeSourceBtn = null;
    }
    lightboxRestRect = null;
    const morphTarget = lightboxWrap || lightboxImg;
    if (morphTarget) {
      morphTarget.style.transition = "";
      morphTarget.style.transform = "";
    }
    applyLightboxFoil("");
    if (lightbox) {
      lightbox.classList.remove("is-open");
      if (lightbox.open) lightbox.close();
    }
    isClosingLightbox = false;
  }

  function closeLightboxAnimated() {
    if (!lightbox || !lightbox.open || isClosingLightbox) return;
    isClosingLightbox = true;

    const morphTarget = lightboxWrap || lightboxImg;
    const srcEl = activeSourceBtn
      ? (activeSourceBtn.querySelector(".flip-stage") || activeSourceBtn.querySelector(".card-face-stack") || activeSourceBtn.querySelector("img") || activeSourceBtn)
      : null;
    if (!srcEl || !morphTarget || prefersReducedMotion) {
      finishLightboxClose();
      return;
    }

    const targetRect = srcEl.getBoundingClientRect();
    const restRect = lightboxRestRect || morphTarget.getBoundingClientRect();
    if (!targetRect.width || !restRect.width) {
      finishLightboxClose();
      return;
    }

    const dx = (targetRect.left + targetRect.width * 0.5) - (restRect.left + restRect.width * 0.5);
    const dy = (targetRect.top + targetRect.height * 0.5) - (restRect.top + restRect.height * 0.5);
    const scale = targetRect.width / restRect.width;

    lightbox.classList.remove("is-open");
    morphTarget.style.transition = "transform 0.46s cubic-bezier(0.22, 1, 0.36, 1)";
    morphTarget.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;

    if (lightboxCloseTimer) clearTimeout(lightboxCloseTimer);
    lightboxCloseTimer = setTimeout(finishLightboxClose, 470);
  }

  cardButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const morphTarget = lightboxWrap || lightboxImg;
      if (!lightbox || !lightboxImg || !morphTarget) return;
      if (lightbox.open) finishLightboxClose();

      const srcEl = btn.querySelector(".flip-stage") || btn.querySelector(".card-face-stack") || btn.querySelector("img") || btn;
      const srcRect = srcEl.getBoundingClientRect();
      const face = getActiveFaceInfo(btn);
      const refImg = btn.querySelector(face.isFlipped ? ".flip-back" : "img");

      lightboxImg.src = face.src;
      lightboxImg.alt = face.alt;
      lightboxImg.className = face.shape === "oval" ? "is-oval" : "is-rect";
      if (refImg && refImg.naturalWidth && refImg.naturalHeight) {
        lightboxImg.width = refImg.naturalWidth;
        lightboxImg.height = refImg.naturalHeight;
      }
      applyLightboxFoil(face.foilMask);
      if (lightboxSave) {
        lightboxSave.href = face.src;
        lightboxSave.setAttribute("download", face.downloadName);
      }
      if (lightboxFlip) {
        lightboxFlip.hidden = !face.hasBack;
      }

      if (typeof lightboxImg.decode === "function") {
        try { await lightboxImg.decode(); } catch (_) {}
      }

      btn.blur();
      activeSourceBtn = btn;
      isClosingLightbox = false;

      lightbox.classList.remove("is-open");
      morphTarget.style.transition = "none";
      morphTarget.style.transform = "none";
      lightbox.showModal();
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }

      const dstRect = morphTarget.getBoundingClientRect();
      lightboxRestRect = dstRect;
      const canAnimate = Boolean(!prefersReducedMotion && srcRect.width > 0 && dstRect.width > 0);
      if (canAnimate) {
        const dx = (srcRect.left + srcRect.width * 0.5) - (dstRect.left + dstRect.width * 0.5);
        const dy = (srcRect.top + srcRect.height * 0.5) - (dstRect.top + dstRect.height * 0.5);
        const scale = srcRect.width / dstRect.width;
        morphTarget.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;
        setSlotMorphHidden(btn, true);
      }

      void morphTarget.offsetWidth;

      requestAnimationFrame(() => {
        lightbox.classList.add("is-open");
        if (canAnimate) {
          morphTarget.style.transition = "transform 0.58s cubic-bezier(0.22, 1, 0.36, 1)";
          morphTarget.style.transform = "translate3d(0, 0, 0) scale(1)";
        }
      });
    });
  });

  if (lightboxFlip && lightboxImg) {
    let flippingLightbox = false;
    lightboxFlip.addEventListener("click", () => {
      const morphTarget = lightboxWrap || lightboxImg;
      if (!activeSourceBtn || flippingLightbox || !morphTarget) return;
      flippingLightbox = true;
      activeSourceBtn.classList.toggle("is-flipped");
      const face = getActiveFaceInfo(activeSourceBtn);
      const slot = activeSourceBtn.closest(".suite-card-slot");
      const slotFlipBtn = slot ? slot.querySelector(".card-flip-btn") : null;
      if (slotFlipBtn) slotFlipBtn.setAttribute("aria-pressed", face.isFlipped ? "true" : "false");

      if (prefersReducedMotion) {
        lightboxImg.src = face.src;
        lightboxImg.alt = face.alt;
        applyLightboxFoil(face.foilMask);
        if (lightboxSave) {
          lightboxSave.href = face.src;
          lightboxSave.setAttribute("download", face.downloadName);
        }
        flippingLightbox = false;
        return;
      }

      // Smooth 3D mid-turn swap right inside the zoomed lightbox!
      morphTarget.style.transition = "transform 0.28s cubic-bezier(0.4, 0, 0.8, 0.6)";
      morphTarget.style.transform = "perspective(1600px) rotateY(90deg) scale(0.96)";
      setTimeout(async () => {
        lightboxImg.src = face.src;
        lightboxImg.alt = face.alt;
        applyLightboxFoil(face.foilMask);
        if (lightboxSave) {
          lightboxSave.href = face.src;
          lightboxSave.setAttribute("download", face.downloadName);
        }
        if (typeof lightboxImg.decode === "function") {
          try { await lightboxImg.decode(); } catch (_) {}
        }
        morphTarget.style.transition = "none";
        morphTarget.style.transform = "perspective(1600px) rotateY(-90deg) scale(0.96)";
        void morphTarget.offsetWidth;
        requestAnimationFrame(() => {
          morphTarget.style.transition = "transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)";
          morphTarget.style.transform = "perspective(1600px) rotateY(0deg) scale(1)";
          setTimeout(() => { flippingLightbox = false; }, 390);
        });
      }, 280);
    });
  }

  if (lightboxClose && lightbox) {
    lightboxClose.addEventListener("click", closeLightboxAnimated);
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lightbox-inner")) {
        closeLightboxAnimated();
      }
    });
    lightbox.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeLightboxAnimated();
    });
    lightbox.addEventListener("close", () => {
      if (activeSourceBtn) {
        setSlotMorphHidden(activeSourceBtn, false);
        activeSourceBtn = null;
      }
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
    });
  }
})();

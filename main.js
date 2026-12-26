(() => {
  "use strict";

  const TARGET_TIME = Date.UTC(2026, 11, 31, 16, 0, 0);
  const MELT_START = TARGET_TIME - 7 * 24 * 60 * 60 * 1000;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const screens = [...document.querySelectorAll("[data-screen]")];
  const letterScreen = screens.find((screen) => screen.dataset.screen === "letter");
  const typewriterJobs = new Map();
  const animationTimers = new Set();
  const countdownNodes = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds")
  };
  const countdown = document.getElementById("countdown");
  const status = document.getElementById("status");
  const giftButton = document.getElementById("gift-open");
  const giftHint = document.getElementById("gift-hint");
  const backgroundMusic = document.getElementById("background-music");
  const musicStatus = document.getElementById("music-status");
  const birthdayLetter = document.getElementById("birthday-letter");
  const choiceStage = document.getElementById("choice-stage");
  const runawayChoice = document.getElementById("choice-rapangeyel");
  const answerChoice = document.getElementById("choice-mas-addin");
  const questionHint = document.getElementById("question-hint");
  const promiseOpenButton = document.getElementById("promise-open");
  const promiseGate = document.getElementById("promise-gate");
  const promiseReveal = document.getElementById("promise-reveal");
  const promiseSignoff = document.getElementById("promise-signoff");
  const promiseVideo = document.querySelector(".promise-video");
  const promiseVideoHint = document.getElementById("promise-video-hint");
  const thankYouNote = document.getElementById("thank-you-note");
  const birthdayParagraphs = [
    "Beyyy, di umur yang baru ini, aku nggak mau cuma bilang semoga semua keinginanmu tercapai. Aku tahu ada banyak hal yang kamu harapkan, ada beberapa yang sudah kamu usahakan, dan mungkin ada juga yang belum berjalan seperti yang kamu bayangkan.",
    "Tapi, tolong jangan terlalu sering menyalahkan diri sendiri karena hal-hal yang belum berhasil kamu capai, ya. Kamu nggak sedang tertinggal dari siapa pun. Nggak semua hal harus selesai di waktu yang sama, dan nggak semua proses harus selalu terlihat hasilnya.",
    "Aku harap di umur 21 ini kamu bisa lebih banyak menikmati hidupmu sendiri. Bisa tertawa tanpa harus memikirkan banyak hal, beristirahat tanpa merasa bersalah, dan sesekali merasa bangga pada diri sendiri atas hal-hal kecil yang mungkin selama ini kamu anggap biasa.",
    "Dan satu hal dari aku, aku nggak ingin hanya menjadi seseorang yang pandai menyampaikan harapan lewat tulisan. Aku ingin terus belajar memahami kamu, mendengarkan ceritamu dengan lebih baik, dan hadir bukan hanya saat semuanya terasa menyenangkan, tapi juga saat hari-harimu sedang nggak mudah.",
    "Selamat bertambah usia, Beyyy. Terima kasih sudah menjadi kamu, dengan segala cerita, usaha, dan hal-hal kecil yang membuatmu menjadi dirimu sendiri. Jangan lupa bahagia, ya. Kamu juga pantas mendapatkan hal-hal baik. Aku sayang kamu. ♡"
  ];
  const loveParagraphs = [
    "Selamat ulang tahun, Beyyy.",
    "Sebelum saling mengenal, kita punya hari-hari dan cerita masing-masing. Sekarang, ada hal-hal kecil yang terasa lebih berarti karena bisa kuceritakan ke kamu—tentang hari yang melelahkan, hal lucu yang tiba-tiba terjadi, atau sesuatu yang sebenarnya sederhana.",
    "Aku suka bahwa kita punya cerita sendiri. Nggak semuanya harus sempurna; ada saat kita tertawa, ada saat kita perlu belajar memahami, dan ada saat kita mungkin belum sepenuhnya mengerti satu sama lain. Tapi aku berharap kita nggak berhenti mencoba, dan selalu memberi ruang untuk tumbuh tanpa kehilangan rasa saling menghargai.",
    "Di usia 21 ini, aku ingin kamu tetap punya banyak hal yang hanya menjadi milikmu: mimpi yang ingin dikejar, tempat yang ingin didatangi, dan waktu untuk mengenal dirimu sendiri. Aku ingin mendukung perjalanan itu, bukan membuat duniamu terasa lebih sempit.",
    "Terima kasih sudah berbagi bagian dari hidupmu denganku. Semoga kita bisa terus menambah cerita—bukan karena harus selalu bersama setiap waktu, tapi karena kita sama-sama ingin memilih dan menjaga hubungan ini.",
    "Aku sayang kamu, Beyyy. ♡"
  ];
  let activeScreenName = "cover";
  let animationToken = 0;
  let isTransitioning = false;
  let promiseSignoffObserver = null;
  let fireworkFrame = null;
  let lastBurst = 0;
  let particles = [];
  let fireworkContext = null;
  const TRANSITION_MS = 680;
  const FOLD_TRANSITION_MS = 720;

  function renderCountdown(now) {
    const remaining = Math.max(0, TARGET_TIME - now);
    const total = Math.floor(remaining / 1000);
    const values = {
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60
    };
    Object.entries(values).forEach(([unit, value]) => {
      countdownNodes[unit].textContent = String(value).padStart(2, "0");
    });
    countdown.setAttribute("aria-label", `${values.days} hari, ${values.hours} jam, ${values.minutes} menit, ${values.seconds} detik menuju 1 Januari 2027 pukul 00.00 WITA`);

    const progress = Math.min(1, Math.max(0, (now - MELT_START) / (TARGET_TIME - MELT_START)));
    document.documentElement.style.setProperty("--melt-rise", `${progress * 34}px`);
    const unlocked = remaining === 0;
    giftButton.disabled = !unlocked;
    giftHint.textContent = unlocked ? "Your little surprise is ready to open." : "The envelope will open when the countdown ends.";
    status.textContent = unlocked ? "It's time. Your surprise is ready ♡" : "A little surprise is waiting for you.";
    return remaining;
  }

  async function playBackgroundMusic() {
    try {
      await backgroundMusic.play();
      musicStatus.hidden = true;
    } catch (error) {
      musicStatus.textContent = "Musik tidak dapat diputar. Periksa file MP3.";
      musicStatus.hidden = false;
      console.error("Could not play the background music.", error);
    }
  }

  function scheduleAnimation(callback, delay, token = animationToken) {
    const timer = window.setTimeout(() => {
      animationTimers.delete(timer);
      if (token === animationToken) callback();
    }, delay);
    animationTimers.add(timer);
    return timer;
  }

  function cancelAnimationTimers() {
    animationTimers.forEach((timer) => window.clearTimeout(timer));
    animationTimers.clear();
  }

  function prepareTypewriter(container, fullText, accessibleName) {
    const reserve = document.createElement("span");
    reserve.className = "typewriter-reserve";
    reserve.setAttribute("aria-hidden", "true");
    reserve.textContent = fullText;

    const visual = document.createElement("span");
    visual.className = "typewriter-visual";
    visual.setAttribute("aria-hidden", "true");

    if (container.matches("h1, h2, h3")) {
      container.setAttribute("aria-label", accessibleName || fullText.replace(/\s+/g, " ").trim());
      container.classList.add("typewriter-heading");
      container.replaceChildren(reserve, visual);
    } else {
      const accessibleCopy = document.createElement("span");
      accessibleCopy.className = "visually-hidden";
      accessibleCopy.textContent = fullText;
      container.classList.add("typewriter-line");
      container.replaceChildren(reserve, visual, accessibleCopy);
    }

    const job = { container, visual, fullText };
    typewriterJobs.set(container, job);
    return job;
  }

  function prepareHeadingTypewriters() {
    screens.forEach((screen) => {
      const heading = screen.querySelector("h1, h2");
      if (!heading) return;
      const fullText = [...heading.childNodes]
        .map((node) => node.nodeName === "BR" ? "\n" : node.textContent)
        .join("")
        .trim();
      prepareTypewriter(heading, fullText);
    });
  }

  function typeText(job, token, callback, speed = 24) {
    if (!job) {
      callback();
      return;
    }

    job.visual.textContent = "";
    if (reducedMotion) {
      job.visual.textContent = job.fullText;
      job.container.classList.remove("is-typing", "is-sequence-pending");
      job.container.classList.add("is-revealed");
      callback();
      return;
    }

    job.container.classList.add("is-typing");
    const characters = Array.from(job.fullText);
    let index = 0;

    function typeNext() {
      if (token !== animationToken) return;
      if (index >= characters.length) {
        job.container.classList.remove("is-typing");
        callback();
        return;
      }

      const character = characters[index];
      job.visual.textContent += character;
      index += 1;
      const pause = /[,.!?;:]/.test(character) ? 135 : character === " " ? 9 : speed;
      scheduleAnimation(typeNext, pause, token);
    }

    typeNext();
  }

  function revealElement(element) {
    element.classList.remove("is-sequence-pending");
    element.classList.add("is-revealed");
  }

  function revealSequence(elements, token, delay, interval, onReveal) {
    elements.forEach((element, index) => {
      element.classList.add("is-sequence-pending");
      scheduleAnimation(() => {
        revealElement(element);
        if (onReveal) onReveal(element);
      }, reducedMotion ? 0 : delay + index * interval, token);
    });
  }

  function typeParagraphsInOrder(jobs, token, index = 0) {
    if (index >= jobs.length || token !== animationToken) return;
    const job = jobs[index];
    job.container.classList.remove("is-sequence-pending");
    job.container.classList.add("is-revealed");
    typeText(job, token, () => {
      scheduleAnimation(
        () => typeParagraphsInOrder(jobs, token, index + 1),
        reducedMotion ? 0 : 300,
        token
      );
    }, 22);
  }

  function runScreenIntro(screen, token) {
    const heading = screen.querySelector("h1, h2");
    const headingJob = typewriterJobs.get(heading);
    const sequence = [...screen.querySelectorAll("[data-sequence]")];
    sequence.forEach((element) => {
      element.classList.remove("is-revealed");
      element.classList.add("is-sequence-pending");
    });

    scheduleAnimation(() => {
      typeText(headingJob, token, () => {
        if (screen.dataset.screen === "birthday") {
          const paragraphs = [...screen.querySelectorAll("#birthday-letter p")]
            .map((paragraph) => typewriterJobs.get(paragraph))
            .filter(Boolean);
          revealSequence(sequence, token, 80, 175, (element) => {
            if (element.id === "birthday-letter") {
              scheduleAnimation(() => typeParagraphsInOrder(paragraphs, token), 170, token);
            }
          });
        } else {
          revealSequence(sequence, token, 80, 145);
        }
      }, screen.dataset.screen === "cover" ? 37 : 34);
    }, reducedMotion ? 0 : 240, token);
  }

  function showScreen(name, options = {}) {
    const nextScreen = screens.find((screen) => screen.dataset.screen === name);
    if (!nextScreen || isTransitioning || name === activeScreenName) return;

    const foldOutgoing = options.foldOutgoing === true && !reducedMotion;
    animationToken += 1;
    cancelAnimationTimers();
    const token = animationToken;
    const currentScreen = screens.find((screen) => screen.dataset.screen === activeScreenName);
    isTransitioning = !reducedMotion;
    activeScreenName = name;

    currentScreen.classList.remove("is-active", "is-entering");
    currentScreen.classList.add(foldOutgoing ? "is-folding" : "is-leaving");
    currentScreen.inert = true;
    currentScreen.setAttribute("aria-hidden", "true");

    nextScreen.hidden = false;
    nextScreen.inert = false;
    nextScreen.setAttribute("aria-hidden", "false");
    nextScreen.classList.add("is-active");
    if (foldOutgoing) nextScreen.classList.add("is-transition-waiting");
    else nextScreen.classList.add("is-entering");
    document.querySelector(".falling-petals")?.classList.add("is-transitioning");

    if (name === "birthday") startFireworks();
    else stopFireworks();

    const heading = nextScreen.querySelector("h1, h2");
    if (heading && !foldOutgoing) heading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });

    if (reducedMotion) {
      runScreenIntro(nextScreen, token);
      currentScreen.hidden = true;
      currentScreen.classList.remove("is-leaving");
      nextScreen.classList.remove("is-entering");
      return;
    }

    if (foldOutgoing) {
      scheduleAnimation(() => {
        currentScreen.hidden = true;
        currentScreen.classList.remove("is-folding");
        nextScreen.classList.remove("is-transition-waiting");
        nextScreen.classList.add("is-entering");
        if (heading) heading.focus({ preventScroll: true });
        if (!options.deferIntro) runScreenIntro(nextScreen, token);
        scheduleAnimation(() => {
          nextScreen.classList.remove("is-entering");
          document.querySelector(".falling-petals")?.classList.remove("is-transitioning");
          isTransitioning = false;
          if (options.afterEnter) options.afterEnter(token);
        }, TRANSITION_MS, token);
      }, FOLD_TRANSITION_MS, token);
      return;
    }

    if (!options.deferIntro) runScreenIntro(nextScreen, token);
    scheduleAnimation(() => {
      currentScreen.hidden = true;
      currentScreen.classList.remove("is-leaving");
      nextScreen.classList.remove("is-entering");
      document.querySelector(".falling-petals")?.classList.remove("is-transitioning");
      isTransitioning = false;
      if (options.afterEnter) options.afterEnter(token);
    }, TRANSITION_MS, token);
  }

  function flyThankYouNote(token) {
    thankYouNote.hidden = false;
    thankYouNote.classList.add("is-flying");
    const finishFlight = () => {
      thankYouNote.classList.remove("is-flying");
      thankYouNote.hidden = true;
      if (token !== animationToken || activeScreenName !== "letter") return;
      letterScreen.classList.remove("is-awaiting-note");
      runScreenIntro(letterScreen, token);
    };
    thankYouNote.addEventListener("animationend", finishFlight, { once: true });
  }

  function observePromiseSignoff() {
    if (!("IntersectionObserver" in window)) {
      promiseSignoff.classList.add("is-visible");
      return;
    }
    promiseSignoffObserver?.disconnect();
    promiseSignoffObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      promiseSignoff.classList.add("is-visible");
      promiseSignoffObserver.disconnect();
      promiseSignoffObserver = null;
    }, { threshold: 0.15 });
    promiseSignoffObserver.observe(promiseSignoff);
  }

  function renderBirthday() {
    const subtitle = document.getElementById("birthday-subtitle");
    subtitle.textContent = "Untuk seseorang yang sedang terus bertumbuh, dengan caranya sendiri.";
    birthdayParagraphs.forEach((text) => {
      const paragraph = document.createElement("p");
      paragraph.classList.add("is-sequence-pending");
      prepareTypewriter(paragraph, text);
      birthdayLetter.appendChild(paragraph);
    });
  }

  function renderLetter() {
    const body = document.getElementById("love-letter-body");
    loveParagraphs.forEach((text) => {
      const paragraph = document.createElement("p");
      paragraph.classList.add("is-sequence-pending");
      prepareTypewriter(paragraph, text);
      body.appendChild(paragraph);
    });
  }

  const canvas = document.getElementById("fireworks");
  function resizeFireworks() {
    if (!fireworkContext) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    fireworkContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function burst() {
    const side = Math.random() < 0.5 ? 0.13 : 0.87;
    const x = window.innerWidth * (side + (Math.random() - 0.5) * 0.1);
    const y = window.innerHeight * (0.18 + Math.random() * 0.42);
    const color = ["#b85d6f", "#d1808b", "#c1995d", "#798b73"][Math.floor(Math.random() * 4)];
    for (let i = 0; i < 44; i += 1) {
      const angle = (Math.PI * 2 * i) / 44;
      const speed = 1 + Math.random() * 2.2;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color, size: 3.5 + Math.random() * 2 });
    }
  }

  function drawFireworks(timestamp) {
    if (!fireworkContext) return;
    fireworkContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (timestamp - lastBurst > 1700) {
      burst();
      lastBurst = timestamp;
    }
    particles = particles.filter((particle) => particle.life > 0);
    particles.forEach((particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.018;
      particle.life -= 0.01;
      fireworkContext.globalAlpha = Math.max(0, particle.life);
      fireworkContext.fillStyle = particle.color;
      fireworkContext.shadowBlur = 7;
      fireworkContext.shadowColor = particle.color;
      fireworkContext.beginPath();
      fireworkContext.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      fireworkContext.fill();
    });
    fireworkContext.globalAlpha = 1;
    fireworkContext.shadowBlur = 0;
    fireworkFrame = window.requestAnimationFrame(drawFireworks);
  }

  function startFireworks() {
    if (reducedMotion || !fireworkContext || fireworkFrame !== null) return;
    burst();
    fireworkFrame = window.requestAnimationFrame(drawFireworks);
  }

  function stopFireworks() {
    if (fireworkFrame !== null) window.cancelAnimationFrame(fireworkFrame);
    fireworkFrame = null;
    if (fireworkContext) fireworkContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function moveRunawayChoice(event) {
    const stage = choiceStage.getBoundingClientRect();
    const width = runawayChoice.offsetWidth;
    const height = runawayChoice.offsetHeight;
    const maxLeft = Math.max(0, choiceStage.clientWidth - width);
    const maxTop = Math.max(0, choiceStage.clientHeight - height);
    const answer = answerChoice.getBoundingClientRect();
    const answerLeft = answer.left - stage.left;
    const answerTop = answer.top - stage.top;
    const answerRight = answer.right - stage.left;
    const answerBottom = answer.bottom - stage.top;
    const pointerX = event && Number.isFinite(event.clientX) ? event.clientX - stage.left : null;
    const pointerY = event && Number.isFinite(event.clientY) ? event.clientY - stage.top : null;
    let destination = null;

    for (let attempt = 0; attempt < 40; attempt += 1) {
      const left = Math.round(Math.random() * maxLeft);
      const top = Math.round(Math.random() * maxTop);
      const avoidsAnswer = left + width + 12 < answerLeft || left > answerRight + 12
        || top + height + 12 < answerTop || top > answerBottom + 12;
      const avoidsPointer = pointerX === null
        || Math.hypot(left + width / 2 - pointerX, top + height / 2 - pointerY) > 85;

      if (avoidsAnswer && avoidsPointer) {
        destination = { left, top };
        break;
      }
    }

    if (!destination) {
      destination = { left: 0, top: 0 };
    }
    runawayChoice.style.left = `${destination.left}px`;
    runawayChoice.style.top = `${destination.top}px`;
    runawayChoice.style.transform = "none";
    questionHint.textContent = "eakkk mau ngapain pilih dia, mending pilih akuuu";
  }

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showScreen(button.dataset.go));
  });
  backgroundMusic.addEventListener("error", () => {
    musicStatus.textContent = "Musik tidak dapat dimuat. Periksa file MP3.";
    musicStatus.hidden = false;
    console.error("Could not load the background music.", backgroundMusic.error);
  });
  giftButton.addEventListener("click", () => {
    if (giftButton.disabled || giftButton.classList.contains("is-opening")) return;
    void playBackgroundMusic();
    giftButton.classList.add("is-opening");
    scheduleAnimation(() => {
      giftButton.classList.remove("is-opening");
      showScreen("birthday");
    }, reducedMotion ? 0 : 620);
  });
  runawayChoice.addEventListener("pointerenter", moveRunawayChoice);
  runawayChoice.addEventListener("click", (event) => {
    event.preventDefault();
    moveRunawayChoice(event);
  });
  answerChoice.addEventListener("click", () => {
    if (reducedMotion) {
      showScreen("letter");
      return;
    }
    letterScreen.classList.add("is-awaiting-note");
    showScreen("letter", {
      foldOutgoing: true,
      deferIntro: true,
      afterEnter: flyThankYouNote
    });
  });
  document.getElementById("letter-open").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const article = document.getElementById("love-letter");
    const paper = document.getElementById("love-letter-paper");
    const finishOpening = () => {
      article.classList.add("is-open");
      paper.querySelector("h3").focus({ preventScroll: true });
      const paragraphs = [...paper.querySelectorAll("#love-letter-body p")]
        .map((paragraph) => typewriterJobs.get(paragraph))
        .filter(Boolean);
      typeParagraphsInOrder(paragraphs, animationToken);
    };
    paper.hidden = false;
    button.hidden = true;
    button.setAttribute("aria-expanded", "true");
    article.classList.add("is-opening");
    if (reducedMotion) {
      finishOpening();
      return;
    }
    paper.addEventListener("animationend", () => {
      finishOpening();
    }, { once: true });
  });
  promiseOpenButton.addEventListener("click", () => {
    promiseGate.hidden = true;
    promiseOpenButton.setAttribute("aria-expanded", "true");
    promiseReveal.hidden = false;
    promiseReveal.classList.add("is-opening");
    observePromiseSignoff();
    document.getElementById("promise-title").focus({ preventScroll: true });
  });
  const updatePromiseVideoHint = () => {
    promiseVideoHint.hidden = promiseVideo.readyState >= HTMLMediaElement.HAVE_METADATA;
  };
  promiseVideo.addEventListener("loadedmetadata", updatePromiseVideoHint);
  promiseVideo.addEventListener("error", () => {
    promiseVideoHint.textContent = "Video tidak dapat dimuat. Coba periksa file video.";
    promiseVideoHint.hidden = false;
  });
  updatePromiseVideoHint();

  try {
    fireworkContext = canvas.getContext("2d");
    resizeFireworks();
    window.addEventListener("resize", resizeFireworks, { passive: true });
  } catch (error) {
    console.error("Could not initialize the fireworks canvas.", error);
  }

  renderBirthday();
  renderLetter();
  prepareHeadingTypewriters();
  renderCountdown(Date.now());
  screens.forEach((screen) => {
    const active = screen.dataset.screen === activeScreenName;
    screen.hidden = !active;
    screen.inert = !active;
    screen.setAttribute("aria-hidden", String(!active));
    screen.classList.toggle("is-active", active);
  });
  const initialScreen = screens.find((screen) => screen.dataset.screen === activeScreenName);
  initialScreen.classList.add("is-entering");
  runScreenIntro(initialScreen, animationToken);
  scheduleAnimation(() => initialScreen.classList.remove("is-entering"), TRANSITION_MS);
  window.setInterval(() => renderCountdown(Date.now()), 1000);
})();

(function () {
  const app = document.getElementById("app");
  if (!app) return;

  const PASSWORD_POLICY_ERROR =
    "비밀번호는 영문, 숫자, 특수문자를 각각 1개 이상 포함해 10자 이상이어야 합니다.";

  function validatePassword(pw) {
    if (typeof pw !== "string" || pw.length < 10 || pw.length > 128) {
      return PASSWORD_POLICY_ERROR;
    }
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw) || !/[^A-Za-z0-9\s]/.test(pw)) {
      return PASSWORD_POLICY_ERROR;
    }
    return null;
  }

  function renderAuthGate(initialError) {
    let mode = "signin";
    app.className = "auth-shell";
    app.innerHTML = "";

    const card = document.createElement("section");
    card.className = "auth-card";

    const head = document.createElement("div");
    head.className = "auth-head";
    const eyebrow = document.createElement("p");
    eyebrow.className = "auth-eyebrow";
    eyebrow.textContent = "SK_ALEPH · DIARYSK 통합 인증";
    const title = document.createElement("h1");
    title.className = "auth-title";
    title.textContent = "권기일 자기소개 로그인";
    head.append(eyebrow, title);

    const tabs = document.createElement("div");
    tabs.className = "auth-tabs";
    tabs.setAttribute("role", "tablist");

    const tabSignIn = document.createElement("button");
    tabSignIn.type = "button";
    tabSignIn.className = "auth-tab";
    tabSignIn.textContent = "로그인";
    tabSignIn.setAttribute("aria-selected", "true");

    const tabSignUp = document.createElement("button");
    tabSignUp.type = "button";
    tabSignUp.className = "auth-tab";
    tabSignUp.textContent = "회원가입";
    tabSignUp.setAttribute("aria-selected", "false");

    tabs.append(tabSignIn, tabSignUp);

    const errBox = document.createElement("p");
    errBox.className = "auth-error";
    errBox.setAttribute("role", "alert");
    errBox.hidden = !initialError;
    errBox.textContent = initialError || "";

    const form = document.createElement("form");
    form.className = "auth-form";

    const nameField = document.createElement("label");
    nameField.className = "auth-field";
    nameField.hidden = true;
    const nameSpan = document.createElement("span");
    nameSpan.textContent = "이름";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.maxLength = 60;
    nameInput.autocomplete = "name";
    nameInput.placeholder = "표시할 이름";
    nameField.append(nameSpan, nameInput);

    const emailField = document.createElement("label");
    emailField.className = "auth-field";
    const emailSpan = document.createElement("span");
    emailSpan.textContent = "이메일 (일기 페이지 ID와 동일)";
    const emailInput = document.createElement("input");
    emailInput.type = "email";
    emailInput.required = true;
    emailInput.maxLength = 120;
    emailInput.autocomplete = "email";
    emailInput.placeholder = "name@example.com";
    emailField.append(emailSpan, emailInput);

    const pwField = document.createElement("label");
    pwField.className = "auth-field";
    const pwSpan = document.createElement("span");
    pwSpan.textContent = "비밀번호";
    const pwInput = document.createElement("input");
    pwInput.type = "password";
    pwInput.required = true;
    pwInput.minLength = 1;
    pwInput.maxLength = 128;
    pwInput.autocomplete = "current-password";
    pwInput.placeholder = "••••••••";
    pwField.append(pwSpan, pwInput);

    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "auth-submit";
    submitBtn.textContent = "로그인";

    form.append(nameField, emailField, pwField, submitBtn);

    const note = document.createElement("p");
    note.className = "auth-note";
    note.textContent =
      "기존 일기 페이지(diarysk.vercel.app)에서 만든 이메일과 비밀번호로 바로 로그인할 수 있습니다. 비로그인 상태에서는 자기소개 본문이 노출되지 않습니다.";

    card.append(head, tabs, errBox, form, note);
    app.appendChild(card);

    function setMode(nextMode) {
      mode = nextMode;
      errBox.hidden = true;
      errBox.textContent = "";
      const isUp = mode === "signup";
      tabSignIn.setAttribute("aria-selected", String(!isUp));
      tabSignUp.setAttribute("aria-selected", String(isUp));
      nameField.hidden = !isUp;
      pwSpan.textContent = isUp
        ? "비밀번호 (영문·숫자·특수문자 조합 10자 이상)"
        : "비밀번호";
      pwInput.minLength = isUp ? 10 : 1;
      pwInput.autocomplete = isUp ? "new-password" : "current-password";
      submitBtn.textContent = isUp ? "계정 만들기" : "로그인";
    }

    tabSignIn.addEventListener("click", () => setMode("signin"));
    tabSignUp.addEventListener("click", () => setMode("signup"));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      errBox.textContent = "";

      const email = emailInput.value.trim().toLowerCase();
      const password = pwInput.value;
      if (!email || !password) {
        errBox.textContent = "이메일과 비밀번호를 모두 입력해 주세요.";
        errBox.hidden = false;
        return;
      }

      if (mode === "signup") {
        const policyErr = validatePassword(password);
        if (policyErr) {
          errBox.textContent = policyErr;
          errBox.hidden = false;
          return;
        }
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "처리 중...";

      try {
        const endpoint =
          mode === "signin" ? "/api/auth/sign-in/email" : "/api/auth/sign-up/email";
        const payload =
          mode === "signin"
            ? { email, password }
            : {
                email,
                password,
                name: nameInput.value.trim() || email.split("@")[0] || "사용자",
              };

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          let body = {};
          try {
            body = await res.json();
          } catch {
            body = {};
          }
          if (res.status === 429) {
            errBox.textContent = "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
          } else if (mode === "signin") {
            errBox.textContent = "이메일 또는 비밀번호가 올바르지 않습니다.";
          } else {
            const msg = String(body.message || "").toLowerCase();
            if (
              res.status === 422 ||
              msg.includes("exist") ||
              msg.includes("already") ||
              msg.includes("duplicate")
            ) {
              errBox.textContent = "이미 사용 중인 이메일입니다.";
            } else {
              errBox.textContent = body.message || "회원가입에 실패했습니다.";
            }
          }
          errBox.hidden = false;
          return;
        }

        await loadIntro();
      } catch {
        errBox.textContent = "네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = mode === "signin" ? "로그인" : "계정 만들기";
      }
    });
  }

  function wireIntroInteractions(userEmail) {
    const emailEl = document.getElementById("signed-user-email");
    if (emailEl) {
      emailEl.textContent = userEmail;
    }

    const tabButtons = Array.from(document.querySelectorAll(".vtab-btn"));
    const tabPanels = Array.from(document.querySelectorAll(".vtab-panel"));
    function activateTab(targetBtn) {
      const targetId = targetBtn.getAttribute("aria-controls");
      tabButtons.forEach((btn) => {
        const selected = btn === targetBtn;
        btn.setAttribute("aria-selected", String(selected));
        btn.tabIndex = selected ? 0 : -1;
      });
      tabPanels.forEach((panel) => {
        panel.hidden = panel.id !== targetId;
      });
    }
    tabButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => activateTab(btn));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          const next = tabButtons[(idx + 1) % tabButtons.length];
          if (next) { activateTab(next); next.focus(); }
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          const prev = tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length];
          if (prev) { activateTab(prev); prev.focus(); }
        }
      });
    });

    document.querySelectorAll(".detail-toggle, .claim button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("aria-controls");
        const detail = targetId ? document.getElementById(targetId) : null;
        if (!detail) return;
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        detail.hidden = open;
        btn.textContent = open ? "근거 자세히 보기" : "접기";
      });
    });

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        logoutBtn.setAttribute("disabled", "true");
        try {
          await fetch("/api/auth/sign-out", {
            method: "POST",
            headers: { "content-type": "application/json" },
            credentials: "same-origin",
            body: "{}",
          });
        } finally {
          renderAuthGate("");
        }
      });
    }
  }

  async function loadIntro() {
    try {
      const res = await fetch("/api/intro", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) {
        renderAuthGate("");
        return;
      }
      const data = await res.json();
      document.title = "권기일 | QA 엔지니어";
      app.className = "";
      app.innerHTML = data.html;
      wireIntroInteractions(data.user?.email || "");
    } catch {
      renderAuthGate("");
    }
  }

  void loadIntro();
})();

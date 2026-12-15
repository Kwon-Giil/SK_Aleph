(function () {
  var detailToggles = document.querySelectorAll('.detail-toggle');
  detailToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = document.getElementById(btn.getAttribute('aria-controls'));
      if (!box) return;
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      btn.textContent = open ? '근거 자세히 보기' : '근거 접기';
      box.hidden = open;
    });
  });

  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.vtab-btn'));
  var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.vtab-panel'));

  function activateTab(nextBtn, moveFocus) {
    tabButtons.forEach(function (btn) {
      var selected = btn === nextBtn;
      btn.setAttribute('aria-selected', String(selected));
      btn.setAttribute('tabindex', selected ? '0' : '-1');
    });
    tabPanels.forEach(function (panel) {
      panel.hidden = panel.id !== nextBtn.getAttribute('aria-controls');
    });
    if (moveFocus) nextBtn.focus();
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      activateTab(btn, false);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        activateTab(tabButtons[(idx + 1) % tabButtons.length], true);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        activateTab(tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length], true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        activateTab(tabButtons[0], true);
      } else if (e.key === 'End') {
        e.preventDefault();
        activateTab(tabButtons[tabButtons.length - 1], true);
      }
    });
  });

  var headerAuthBtn = document.getElementById('header-auth-btn');
  var privateBox = document.getElementById('private-box');
  var authModal = document.getElementById('auth-modal');
  var authCloseBtn = document.getElementById('auth-close-btn');
  var authForm = document.getElementById('auth-form');
  var authError = document.getElementById('auth-error');
  var authStatus = document.getElementById('auth-status');
  var authTitle = document.getElementById('auth-modal-title');
  var authSubmit = document.getElementById('auth-submit');
  var tabSignIn = document.getElementById('tab-signin');
  var tabSignUp = document.getElementById('tab-signup');
  var usernameLabel = document.getElementById('username-label');
  var usernameInput = document.getElementById('auth-username');
  var displaynameField = document.getElementById('displayname-field');
  var displaynameInput = document.getElementById('auth-displayname');
  var passkeynameField = document.getElementById('passkeyname-field');
  var passkeynameInput = document.getElementById('auth-passkeyname');

  var mode = 'signin';
  var currentUser = null;

  function showError(msg) {
    authStatus.hidden = true;
    authError.textContent = msg;
    authError.hidden = false;
  }

  function showStatus(msg) {
    authError.hidden = true;
    authStatus.textContent = msg;
    authStatus.hidden = false;
  }

  function clearMessages() {
    authError.hidden = true;
    authError.textContent = '';
    authStatus.hidden = true;
    authStatus.textContent = '';
  }

  function setMode(nextMode) {
    mode = nextMode;
    clearMessages();
    var isSignUp = mode === 'signup';
    tabSignIn.setAttribute('aria-selected', String(!isSignUp));
    tabSignUp.setAttribute('aria-selected', String(isSignUp));
    authTitle.textContent = isSignUp ? '새 계정 · 패스키 등록' : '패스키로 로그인';
    authSubmit.textContent = isSignUp ? '패스키 생성 및 가입' : '패스키로 로그인';
    usernameLabel.textContent = isSignUp
      ? '사용자 ID (필수, 예: gkwon)'
      : '사용자 ID (선택: 비워두면 기기 패스키 자동 선택)';
    usernameInput.required = isSignUp;
    displaynameField.hidden = !isSignUp;
    passkeynameField.hidden = !isSignUp;
  }

  function openModal(initialMode) {
    setMode(initialMode || 'signin');
    authModal.hidden = false;
    usernameInput.focus();
  }

  function closeModal() {
    authModal.hidden = true;
    clearMessages();
  }

  function formatDate(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function renderLockedPrivateBox() {
    privateBox.innerHTML = '';
    var desc = document.createElement('p');
    desc.className = 'private-desc';
    desc.textContent =
      '이 구역부터는 비밀번호 없이 WebAuthn 패스키(공개키 인증)로 로그인한 본인만 열람할 수 있는 비공개 영역입니다. (실제 개인정보 없이 직접 만든 가상 프로젝트 메모·지원 목록·개인 회고 3건이 저장됩니다.)';

    var actions = document.createElement('div');
    actions.className = 'private-actions';

    var loginBtn = document.createElement('button');
    loginBtn.type = 'button';
    loginBtn.className = 'private-cta';
    loginBtn.textContent = '패스키로 로그인';
    loginBtn.addEventListener('click', function () {
      openModal('signin');
    });

    var regBtn = document.createElement('button');
    regBtn.type = 'button';
    regBtn.className = 'private-cta-secondary';
    regBtn.textContent = '새 계정 · 패스키 등록';
    regBtn.addEventListener('click', function () {
      openModal('signup');
    });

    actions.appendChild(loginBtn);
    actions.appendChild(regBtn);
    privateBox.appendChild(desc);
    privateBox.appendChild(actions);
  }

  function renderUnlockedPrivateBox(notesData, passkeysData) {
    privateBox.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'private-head';
    var who = document.createElement('span');
    who.innerHTML = '패스키 인증됨: <strong>' + escapeHtml(notesData.user.displayName) + ' (@' + escapeHtml(notesData.user.username) + ')</strong>';

    var logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = 'auth-close';
    logoutBtn.textContent = '로그아웃';
    logoutBtn.addEventListener('click', doLogout);

    head.appendChild(who);
    head.appendChild(logoutBtn);
    privateBox.appendChild(head);

    var notice = document.createElement('p');
    notice.className = 'private-desc';
    notice.textContent = notesData.notice;
    privateBox.appendChild(notice);

    var grid = document.createElement('ul');
    grid.className = 'private-grid';
    (notesData.notes || []).forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'private-item';
      var lbl = document.createElement('span');
      lbl.className = 'private-item-label';
      lbl.textContent = item.category;
      var ttl = document.createElement('strong');
      ttl.className = 'private-item-title';
      ttl.textContent = item.title;
      var val = document.createElement('span');
      val.className = 'private-item-val';
      val.textContent = item.content;
      li.appendChild(lbl);
      li.appendChild(ttl);
      li.appendChild(val);
      grid.appendChild(li);
    });
    privateBox.appendChild(grid);

    // Passkey management panel (T08-C42 ~ T08-C46)
    var pkPanel = document.createElement('div');
    pkPanel.className = 'passkey-panel';

    var pkTitle = document.createElement('h3');
    pkTitle.className = 'passkey-panel-title';
    pkTitle.textContent = '등록된 패스키 관리 (분실 대비)';
    pkPanel.appendChild(pkTitle);

    var pkRule = document.createElement('p');
    pkRule.className = 'private-desc';
    pkRule.textContent =
      '패스키를 2개 이상 등록해 두면 하나를 잃어버리거나 삭제해도 남은 패스키로 로그인할 수 있습니다. 마지막 남은 1개 패스키는 계정 잠김 방지를 위해 삭제가 차단됩니다.';
    pkPanel.appendChild(pkRule);

    var pkMsg = document.createElement('p');
    pkMsg.className = 'auth-error';
    pkMsg.hidden = true;
    pkPanel.appendChild(pkMsg);

    var pkList = document.createElement('ul');
    pkList.className = 'passkey-list';
    var passkeys = (passkeysData && passkeysData.passkeys) || [];
    passkeys.forEach(function (pk) {
      var li = document.createElement('li');
      li.className = 'passkey-row';

      var info = document.createElement('div');
      info.className = 'passkey-info';
      var nameEl = document.createElement('strong');
      nameEl.textContent = pk.name;
      var metaEl = document.createElement('span');
      metaEl.className = 'passkey-meta';
      metaEl.textContent =
        '등록일: ' + formatDate(pk.createdAt) +
        (pk.backedUp ? ' · 동기화됨' : ' · 단일 기기');
      info.appendChild(nameEl);
      info.appendChild(metaEl);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'auth-close';
      delBtn.textContent = '삭제';
      delBtn.addEventListener('click', async function () {
        pkMsg.hidden = true;
        try {
          var res = await fetch('/api/passkey/' + encodeURIComponent(pk.id), {
            method: 'DELETE',
            credentials: 'include',
          });
          var data = await res.json();
          if (!res.ok) {
            pkMsg.textContent = data.error || '패스키 삭제에 실패했습니다.';
            pkMsg.hidden = false;
            return;
          }
          await refreshSession();
        } catch (err) {
          pkMsg.textContent = err.message || '요청 중 오류가 발생했습니다.';
          pkMsg.hidden = false;
        }
      });

      li.appendChild(info);
      li.appendChild(delBtn);
      pkList.appendChild(li);
    });
    pkPanel.appendChild(pkList);

    var addRow = document.createElement('form');
    addRow.className = 'passkey-add-form';
    var aliasInput = document.createElement('input');
    aliasInput.type = 'text';
    aliasInput.maxLength = 60;
    aliasInput.placeholder = '새 패스키 이름 (예: 보조 보안키 / 크롬 프로필)';
    var addBtn = document.createElement('button');
    addBtn.type = 'submit';
    addBtn.className = 'private-cta-secondary';
    addBtn.textContent = '새 패스키 추가 등록';
    addRow.addEventListener('submit', async function (e) {
      e.preventDefault();
      pkMsg.hidden = true;
      var alias = aliasInput.value.trim() || '추가 패스키';
      try {
        await runPasskeyRegistration({ passkeyName: alias });
        await refreshSession();
      } catch (err) {
        pkMsg.textContent = err.message || '패스키 추가 등록에 실패했습니다.';
        pkMsg.hidden = false;
      }
    });
    addRow.appendChild(aliasInput);
    addRow.appendChild(addBtn);
    pkPanel.appendChild(addRow);

    privateBox.appendChild(pkPanel);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function runPasskeyRegistration(params) {
    if (!window.SimpleWebAuthnBrowser || !window.SimpleWebAuthnBrowser.browserSupportsWebAuthn()) {
      throw new Error('현재 브라우저가 WebAuthn 패스키를 지원하지 않습니다.');
    }
    var optRes = await fetch('/api/passkey/register/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        username: params.username,
        displayName: params.displayName,
        passkeyName: params.passkeyName,
      }),
    });
    var optData = await optRes.json();
    if (!optRes.ok) {
      throw new Error(optData.error || '등록 챌린지를 발급하지 못했습니다.');
    }

    var attResp;
    try {
      attResp = await window.SimpleWebAuthnBrowser.startRegistration({
        optionsJSON: optData.options,
      });
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
        throw new Error('패스키 등록이 사용자에 의해 취소되었습니다. 서버에는 아무것도 저장되지 않았습니다.');
      }
      throw new Error((err && err.message) || '패스키 생성 중 오류가 발생했습니다.');
    }

    var verRes = await fetch('/api/passkey/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        username: optData.pendingUser.username,
        displayName: optData.pendingUser.displayName,
        passkeyName: params.passkeyName,
        response: attResp,
      }),
    });
    var verData = await verRes.json();
    if (!verRes.ok || !verData.verified) {
      throw new Error(verData.error || '패스키 등록 검증에 실패했습니다.');
    }
    return verData;
  }

  async function runPasskeyLogin(username) {
    if (!window.SimpleWebAuthnBrowser || !window.SimpleWebAuthnBrowser.browserSupportsWebAuthn()) {
      throw new Error('현재 브라우저가 WebAuthn 패스키를 지원하지 않습니다.');
    }
    var optRes = await fetch('/api/passkey/login/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username: username || '' }),
    });
    var optData = await optRes.json();
    if (!optRes.ok) {
      throw new Error(optData.error || '로그인 챌린지를 발급하지 못했습니다.');
    }

    var asseResp;
    try {
      asseResp = await window.SimpleWebAuthnBrowser.startAuthentication({
        optionsJSON: optData.options,
      });
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
        throw new Error('패스키 로그인이 취소되었습니다.');
      }
      throw new Error((err && err.message) || '패스키 서명 중 오류가 발생했습니다.');
    }

    var verRes = await fetch('/api/passkey/login/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ response: asseResp }),
    });
    var verData = await verRes.json();
    if (!verRes.ok || !verData.verified) {
      throw new Error(verData.error || '패스키 서명 검증에 실패했습니다.');
    }
    return verData;
  }

  async function refreshSession() {
    try {
      var res = await fetch('/api/passkey/session', { credentials: 'include' });
      var data = await res.json();
      if (data && data.authenticated && data.user) {
        currentUser = data.user;
        headerAuthBtn.textContent = '로그아웃';
        var results = await Promise.all([
          fetch('/api/private-notes', { credentials: 'include' }),
          fetch('/api/passkey/list', { credentials: 'include' }),
        ]);
        if (results[0].ok && results[1].ok) {
          var notesData = await results[0].json();
          var passkeysData = await results[1].json();
          renderUnlockedPrivateBox(notesData, passkeysData);
          return;
        }
      }
    } catch (_) {}
    currentUser = null;
    headerAuthBtn.textContent = '패스키 로그인';
    renderLockedPrivateBox();
  }

  async function doLogout() {
    try {
      await fetch('/api/passkey/logout', { method: 'POST', credentials: 'include' });
    } catch (_) {}
    currentUser = null;
    headerAuthBtn.textContent = '패스키 로그인';
    renderLockedPrivateBox();
  }

  headerAuthBtn.addEventListener('click', function () {
    if (currentUser) doLogout();
    else openModal('signin');
  });

  document.getElementById('unlock-private-btn').addEventListener('click', function () {
    openModal('signin');
  });

  document.getElementById('register-private-btn').addEventListener('click', function () {
    openModal('signup');
  });

  authCloseBtn.addEventListener('click', closeModal);
  authModal.addEventListener('click', function (e) {
    if (e.target === authModal) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !authModal.hidden) closeModal();
  });

  tabSignIn.addEventListener('click', function () { setMode('signin'); });
  tabSignUp.addEventListener('click', function () { setMode('signup'); });

  authForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearMessages();
    authSubmit.disabled = true;

    try {
      var username = usernameInput.value.trim();
      if (mode === 'signup') {
        await runPasskeyRegistration({
          username: username,
          displayName: displaynameInput.value.trim() || username,
          passkeyName: passkeynameInput.value.trim() || '기본 패스키',
        });
      } else {
        await runPasskeyLogin(username);
      }
      closeModal();
      await refreshSession();
      var privSection = document.getElementById('private-info');
      if (privSection) privSection.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      var msg = (err && err.message) || '인증 처리 중 오류가 발생했습니다.';
      if (msg.indexOf('취소') !== -1) showStatus(msg);
      else showError(msg);
    } finally {
      authSubmit.disabled = false;
    }
  });

  refreshSession();
})();

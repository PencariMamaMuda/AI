/* PrismaDroid dex - sign-in screen, lock screen and power actions (sleep, lock, restart, sign out, shut down). */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, $ = PD.$, t = function (s) { return PD.t(s); };
  var login = PD.login = {};
  var clockTimer = null;

  function greeting() {
    var hr = new Date().getHours();
    return hr < 12 ? t('Good morning') : hr < 18 ? t('Good afternoon') : t('Good evening');
  }

  /* One authentication form, used by the sign-in screen and the lock screen. */
  function authForm(opts) {
    var user = PD.user || {};
    var mode = user.hasPin ? 'pin' : 'password';
    var busy = false, lockTimer = null;
    var err = h('div', { class: 'auth-err', role: 'alert' });
    var input = h('input', { class: 'auth-input', autocomplete: 'off', 'aria-label': 'Credential' });
    var go = h('button', { class: 'auth-go', 'aria-label': t('Sign in'), html: PD.ic('arrow-right') });
    var field = h('div', { class: 'auth-field' }, input, go);
    var swap = h('button', { class: 'auth-swap' });
    var box = h('div', { class: 'auth' },
      h('div', { class: 'auth-avatar' }, PD.ui.avatar(opts.compact ? 84 : 104)),
      h('div', { class: 'auth-name', text: user.displayName || '' }),
      field, err, user.hasPin ? swap : null);

    function setMode(m) {
      mode = m;
      input.type = 'password'; input.value = ''; err.textContent = '';
      if (m === 'pin') { input.placeholder = 'PIN'; input.setAttribute('inputmode', 'numeric'); input.setAttribute('maxlength', '8'); input.setAttribute('pattern', '[0-9]*'); }
      else { input.placeholder = t('Password'); input.removeAttribute('inputmode'); input.removeAttribute('maxlength'); input.removeAttribute('pattern'); }
      swap.textContent = m === 'pin' ? t('Sign-in options') + ': ' + t('Use password') : t('Sign-in options') + ': ' + t('Use PIN');
      setTimeout(function () { if (!busy) try { input.focus(); } catch (e) { /* ignore */ } }, 80);
    }
    swap.addEventListener('click', function () { setMode(mode === 'pin' ? 'password' : 'pin'); });
    input.addEventListener('input', function () {
      if (mode === 'pin') input.value = input.value.replace(/\D/g, '').slice(0, 8);
      err.textContent = '';
    });

    function lockedFor(sec) {
      clearInterval(lockTimer);
      input.disabled = true; go.disabled = true; swap.disabled = true;
      var end = Date.now() + sec * 1000;
      var upd = function () {
        var left = Math.ceil((end - Date.now()) / 1000);
        if (left <= 0) { clearInterval(lockTimer); input.disabled = false; go.disabled = false; swap.disabled = false; err.textContent = ''; input.focus(); return; }
        err.textContent = 'Too many attempts. Try again in ' + left + ' s.';
      };
      upd(); lockTimer = setInterval(upd, 500);
    }

    function submit() {
      if (busy || !input.value) return;
      busy = true; go.classList.add('busy'); go.disabled = true; input.disabled = true; swap.disabled = true; err.textContent = '';
      var v = input.value, submittedMode = mode;
      // PBKDF2 (100,000 rounds) runs on a dedicated native worker, never on the WebView/UI thread.
      PD.acall(submittedMode === 'pin' ? 'verifyPinAsync' : 'verifyPasswordAsync', v).then(function (r) {
        busy = false; go.classList.remove('busy'); go.disabled = false; input.disabled = false; swap.disabled = false;
        r = r || { ok: false, error: 'Could not verify credentials.' };
        if (r.ok) { clearInterval(lockTimer); input.value = ''; opts.onSuccess(); return; }
        input.value = '';
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        if (r.code === 'locked') lockedFor(r.retryAfter || 30);
        else { err.textContent = (submittedMode === 'pin' ? t('Incorrect PIN.') : t('Incorrect password.')) + (r.attemptsLeft !== undefined ? ' (' + r.attemptsLeft + ' tries before a short wait)' : ''); input.focus(); }
      }).catch(function (e) {
        busy = false; go.classList.remove('busy'); go.disabled = false; input.disabled = false; swap.disabled = false;
        err.textContent = (e && e.message) || 'Could not verify credentials. Please try again.';
      });
    }
    go.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    setMode(mode);
    box.destroy = function () { clearInterval(lockTimer); };
    return box;
  }

  function clockBlock(cls) {
    var time = h('div', { class: cls + '-time' }), date = h('div', { class: cls + '-date' });
    function tick() {
      var d = new Date();
      time.textContent = PD.fmt.time(d).replace(/ (AM|PM)$/, '');
      date.textContent = d.toLocaleDateString(PD.lang === 'id' ? 'id-ID' : undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    }
    tick(); clearInterval(clockTimer); clockTimer = setInterval(tick, 10000);
    return h('div', { class: cls + '-clock' }, time, date);
  }

  function powerCorner() {
    var b = h('button', { class: 'corner-btn', title: t('Power'), 'aria-label': 'Power', html: PD.ic('power') });
    b.addEventListener('click', function () {
      var r = b.getBoundingClientRect();
      PD.ui.menu(r.right / PD.s - 200, r.top / PD.s - 3 * 34 - 16, [
        { label: t('Restart'), icon: 'restart', action: function () { PD.power.restart(); } },
        { label: t('Shut down'), icon: 'power', action: function () { PD.power.shutdown(); } },
        { label: t('Exit application'), icon: 'close', danger: true, action: function () { PD.power.exit(); } }
      ]);
    });
    return b;
  }

  /* ---- sign-in screen ------------------------------------------------------------------------ */
  login.show = function (opts) {
    opts = opts || {};
    var u = PD.call('getUser');
    if (!u.ok) { PD.setup.start(); return; }
    PD.user = u;
    // The startup router already loaded profile images asynchronously. Reuse them on sign-in/sign-out.
    PD.pers.apply();
    var el = $('#stage-login'); PD.clear(el);
    el.className = 'stage login-screen' + (opts.intro ? ' intro' : '');
    var form = authForm({ onSuccess: function () {
      el.classList.add('leaving');
      setTimeout(function () { form.destroy(); clearInterval(clockTimer); PD.session.start(); }, 260);
    } });
    el.appendChild(h('div', { class: 'wp-bg login-bg' }));
    el.appendChild(h('div', { class: 'login-veil' }));
    el.appendChild(h('div', { class: 'login-center' }, form));
    el.appendChild(h('div', { class: 'login-greet', text: greeting() }));
    el.appendChild(h('div', { class: 'login-corner' }, clockBlock('lc'), h('div', { class: 'grow' }), powerCorner()));
    PD.pers.applyWallpaper();
    PD.showStage('login');
    setTimeout(function () { el.classList.remove('intro'); }, 50);
  };

  /* ---- lock screen (over the running desktop) -------------------------------------------------- */
  login.lock = function () {
    var el = $('#stage-lock');
    PD.locked = true; document.documentElement.classList.add('pd-startup-lite'); PD.ui.closeMenu(); PD.fly.close(); PD.taskView.close();
    PD.call('lockSession');
    PD.emit('lock', true);
    PD.clear(el); el.hidden = false; el.className = 'stage lock-screen';
    el.appendChild(h('div', { class: 'wp-bg lock-bg' }));
    var hero = h('div', { class: 'lock-hero' }, clockBlock('lk'), h('div', { class: 'lock-hint', text: 'Tap, or press any key, to unlock' }));
    var panel = h('div', { class: 'lock-panel' });
    el.appendChild(hero); el.appendChild(panel);
    PD.pers.applyWallpaper();
    var form = null;
    function reveal() {
      if (form) return;
      el.classList.add('revealed');
      form = authForm({ compact: true, onSuccess: function () {
        if (PD.sound) PD.sound.play('unlock');
        PD.locked = false; document.documentElement.classList.remove('pd-startup-lite'); PD.call('keepScreenOn', PD.getBool('keep_awake', false));
        el.classList.remove('revealed'); el.classList.add('leaving'); clearInterval(clockTimer);
        setTimeout(function () { el.hidden = true; PD.clear(el); form.destroy(); PD.emit('lock', false); }, 240);
      } });
      panel.appendChild(form);
      var inp = form.querySelector('input'); if (inp) setTimeout(function () { inp.focus(); }, 120);
    }
    el.addEventListener('pointerdown', function (e) { if (!e.target.closest('.lock-panel')) reveal(); });
    document.addEventListener('keydown', function onKey(e) { if (el.hidden) { document.removeEventListener('keydown', onKey, true); return; } if (!form) reveal(); }, true);
  };

  /* ---- power actions ------------------------------------------------------------------------------ */
  function powerScreen(label, ms, then) {
    var el = $('#stage-power'); PD.clear(el); el.className = 'stage power-screen';
    el.appendChild(h('div', { class: 'boot-center' }, h('div', { class: 'boot-spin' }, h('i'), h('i'), h('i'), h('i'), h('i')), h('div', { class: 'boot-label', text: label })));
    el.hidden = false; $('#stage-lock').hidden = true;
    setTimeout(then, ms);
  }
  function endSession() {
    PD.session.stop();
    PD.call('endSession');
    PD.locked = false; $('#stage-lock').hidden = true; PD.clear($('#stage-lock'));
  }
  PD.power = {
    lock: function () { if (PD.stage === 'desktop' && !PD.locked) login.lock(); },
    signOut: function () {
      if (PD.sound) PD.sound.play('shutdown');
      endSession();
      PD.login.show();
    },
    restart: function () {
      if (PD.sound) PD.sound.play('shutdown');
      endSession();
      PD.bootScreen(t('Restart') + '…', 2300).then(function () { PD.login.show(); });
    },
    shutdown: function () {
      if (PD.sound) PD.sound.play('shutdown');
      endSession();
      PD.showStage('power');
      powerScreen(t('Shut down') + '…', 1600, function () { PD.call('exitApp'); });
    },
    exit: function () { PD.session.stop(); PD.call('endSession'); PD.call('exitApp'); },
    sleep: function () {
      PD.call('lockSession'); PD.locked = true; PD.fly.close(); PD.ui.closeMenu();
      PD.call('setSleep', true);
      var el = $('#stage-power'); PD.clear(el); el.className = 'stage power-screen asleep'; el.hidden = false;
      PD.stage = 'power';
      var wake = function () {
        el.removeEventListener('pointerdown', wake); document.removeEventListener('keydown', wake, true);
        PD.call('setSleep', false); el.hidden = true; PD.stage = 'desktop'; PD.locked = false;
        login.lock();
      };
      setTimeout(function () { el.addEventListener('pointerdown', wake); document.addEventListener('keydown', wake, true); }, 500);
    }
  };
})();

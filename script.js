document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Переключение панелей "Регистрация" / "Вход" ---------- */
  const panels = {
    register: document.getElementById('panel-register'),
    login: document.getElementById('panel-login'),
  };

  function showPanel(name) {
    Object.entries(panels).forEach(([key, el]) => {
      el.hidden = key !== name;
    });
    const activeInput = panels[name].querySelector('input');
    if (activeInput) activeInput.focus({ preventScroll: true });
  }

  document.querySelectorAll('.switch-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      showPanel(link.dataset.switchTo);
    });
  });

  /* ---------- Управление модальным окном (Popup) ---------- */
  const modalOverlay = document.getElementById('modal-overlay');
  const modalCard = modalOverlay ? modalOverlay.querySelector('.modal-card') : null;
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalActionBtn = document.getElementById('modalActionBtn');
  const modalTitle = document.getElementById('modalTitle');
  const modalMessage = document.getElementById('modalMessage');
  const modalIconWrap = document.getElementById('modalIconWrap');
  const iconSuccess = modalIconWrap ? modalIconWrap.querySelector('.modal-icon--success') : null;
  const iconError = modalIconWrap ? modalIconWrap.querySelector('.modal-icon--error') : null;

  let currentModalCallback = null;

  function closeModal() {
    if (!modalOverlay) return;
    modalOverlay.hidden = true;
    modalOverlay.setAttribute('aria-hidden', 'true');
    if (typeof currentModalCallback === 'function') {
      const cb = currentModalCallback;
      currentModalCallback = null;
      cb();
    }
  }

  function showModal({ title, message, isSuccess = true, onClose = null }) {
    if (!modalOverlay) return;
    currentModalCallback = onClose;

    if (modalTitle) modalTitle.textContent = title || '';
    if (modalMessage) modalMessage.textContent = message || '';

    if (modalIconWrap) {
      modalIconWrap.classList.toggle('is-success', isSuccess);
      modalIconWrap.classList.toggle('is-error', !isSuccess);
    }
    if (modalCard) {
      modalCard.classList.toggle('modal--error', !isSuccess);
    }
    if (iconSuccess) iconSuccess.hidden = !isSuccess;
    if (iconError) iconError.hidden = isSuccess;

    modalOverlay.hidden = false;
    modalOverlay.setAttribute('aria-hidden', 'false');
    if (modalActionBtn) modalActionBtn.focus();
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalActionBtn) modalActionBtn.addEventListener('click', closeModal);
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && !modalOverlay.hidden) {
      closeModal();
    }
  });

  /* ---------- Форма регистрации ---------- */
  const form = document.getElementById('registerForm');
  const note = document.getElementById('formNote');
  const submitBtn = form.querySelector('.submit-btn');

  const fields = {
    fullName: document.getElementById('fullName'),
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    confirmPassword: document.getElementById('confirmPassword'),
    terms: document.getElementById('terms'),
  };

  /* ---------- Переключатель видимости пароля ---------- */
  document.querySelectorAll('.toggle-visibility').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const input = document.getElementById(targetId);
      const isPassword = input.type === 'password';

      input.type = isPassword ? 'text' : 'password';
      btn.querySelector('.icon-eye').hidden = isPassword;
      btn.querySelector('.icon-eye-off').hidden = !isPassword;
      btn.setAttribute('aria-label', isPassword ? 'Скрыть пароль' : 'Показать пароль');
    });
  });

  /* ---------- Индикатор сложности пароля ---------- */
  const strengthBar = document.getElementById('strength');

  function passwordScore(value) {
    let score = 0;
    if (value.length >= 8) score++;
    if (/[A-ZА-Я]/.test(value) && /[a-zа-я]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-zА-Яа-я0-9]/.test(value)) score++;
    return score;
  }

  fields.password.addEventListener('input', () => {
    const score = passwordScore(fields.password.value);
    strengthBar.className = 'strength' + (fields.password.value ? ' s' + Math.max(score, fields.password.value.length ? 1 : 0) : '');
  });

  /* ---------- Валидация ---------- */
  function setError(name, message) {
    const errorEl = document.getElementById('err-' + name);
    const fieldWrap = fields[name].closest('.field');
    if (errorEl) errorEl.textContent = message || '';
    if (fieldWrap) fieldWrap.classList.toggle('has-error', Boolean(message));
    if (!fieldWrap && name === 'terms') {
      errorEl.textContent = message || '';
    }
  }

  function validateFullName() {
    const value = fields.fullName.value.trim();
    if (!value) return setError('fullName', 'Укажите имя и фамилию'), false;
    if (value.length < 2) return setError('fullName', 'Слишком короткое имя'), false;
    setError('fullName', '');
    return true;
  }

  function validateEmail() {
    const value = fields.email.value.trim();
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value) return setError('email', 'Укажите email'), false;
    if (!re.test(value)) return setError('email', 'Неверный формат email'), false;
    setError('email', '');
    return true;
  }

  function validatePassword() {
    const value = fields.password.value;
    if (!value) return setError('password', 'Придумайте пароль'), false;
    if (value.length < 8) return setError('password', 'Минимум 8 символов'), false;
    setError('password', '');
    return true;
  }

  function validateConfirmPassword() {
    const value = fields.confirmPassword.value;
    if (!value) return setError('confirmPassword', 'Повторите пароль'), false;
    if (value !== fields.password.value) return setError('confirmPassword', 'Пароли не совпадают'), false;
    setError('confirmPassword', '');
    return true;
  }

  function validateTerms() {
    if (!fields.terms.checked) return setError('terms', 'Нужно принять условия'), false;
    setError('terms', '');
    return true;
  }

  [
    ['fullName', validateFullName],
    ['email', validateEmail],
    ['password', validatePassword],
    ['confirmPassword', validateConfirmPassword],
  ].forEach(([name, validator]) => {
    fields[name].addEventListener('blur', validator);
    fields[name].addEventListener('input', () => {
      if (fields[name].closest('.field').classList.contains('has-error')) validator();
    });
  });

  fields.confirmPassword.addEventListener('input', () => {
    if (fields.confirmPassword.value) validateConfirmPassword();
  });
  fields.terms.addEventListener('change', validateTerms);

  /* ---------- Отправка формы регистрации ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const validations = [
      validateFullName(),
      validateEmail(),
      validatePassword(),
      validateConfirmPassword(),
      validateTerms(),
    ];

    const isValid = validations.every(Boolean);

    if (!isValid) {
      note.textContent = 'Проверьте поля, отмеченные красным';
      note.classList.add('is-error');
      const firstError = form.querySelector('.has-error input, #terms:invalid');
      if (firstError) firstError.focus();
      return;
    }

    note.textContent = '';
    note.classList.remove('is-error');
    submitBtn.classList.add('is-loading');
    submitBtn.disabled = true;
    submitBtn.querySelector('.submit-btn__text').textContent = 'Создаём аккаунт…';

    const registeredEmail = fields.email.value.trim();

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fields.fullName.value.trim(),
          email: registeredEmail,
          password: fields.password.value,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        form.reset();
        strengthBar.className = 'strength';
        showModal({
          title: 'Регистрация прошла успешно',
          message: 'Ваш аккаунт успешно создан! Для продолжения войдите в свою учётную запись.',
          isSuccess: true,
          onClose: () => {
            showPanel('login');
            loginFields.loginEmail.value = registeredEmail;
            loginFields.loginPassword.focus();
          },
        });
      } else {
        const errorMsg = data.detail || data.message || 'Ошибка при регистрации пользователя';
        showModal({
          title: 'Ошибка регистрации',
          message: errorMsg,
          isSuccess: false,
        });
      }
    } catch (err) {
      showModal({
        title: 'Ошибка сети',
        message: 'Не удалось связаться с сервером. Попробуйте позже.',
        isSuccess: false,
      });
    } finally {
      submitBtn.classList.remove('is-loading');
      submitBtn.disabled = false;
      submitBtn.querySelector('.submit-btn__text').textContent = 'Создать аккаунт';
    }
  });

  /* ---------- Форма входа ---------- */
  const loginForm = document.getElementById('loginForm');
  const loginNote = document.getElementById('loginNote');
  const loginSubmitBtn = loginForm.querySelector('.submit-btn');

  const loginFields = {
    loginEmail: document.getElementById('loginEmail'),
    loginPassword: document.getElementById('loginPassword'),
  };

  function setLoginError(name, message) {
    const errorEl = document.getElementById('err-' + name);
    const fieldWrap = loginFields[name].closest('.field');
    errorEl.textContent = message || '';
    fieldWrap.classList.toggle('has-error', Boolean(message));
  }

  function validateLoginEmail() {
    const value = loginFields.loginEmail.value.trim();
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value) return setLoginError('loginEmail', 'Укажите email'), false;
    if (!re.test(value)) return setLoginError('loginEmail', 'Неверный формат email'), false;
    setLoginError('loginEmail', '');
    return true;
  }

  function validateLoginPassword() {
    const value = loginFields.loginPassword.value;
    if (!value) return setLoginError('loginPassword', 'Введите пароль'), false;
    setLoginError('loginPassword', '');
    return true;
  }

  loginFields.loginEmail.addEventListener('blur', validateLoginEmail);
  loginFields.loginPassword.addEventListener('blur', validateLoginPassword);
  loginFields.loginEmail.addEventListener('input', () => {
    if (loginFields.loginEmail.closest('.field').classList.contains('has-error')) validateLoginEmail();
  });
  loginFields.loginPassword.addEventListener('input', () => {
    if (loginFields.loginPassword.closest('.field').classList.contains('has-error')) validateLoginPassword();
  });

  /* ---------- Отправка формы входа ---------- */
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const isValid = [validateLoginEmail(), validateLoginPassword()].every(Boolean);

    if (!isValid) {
      loginNote.textContent = 'Проверьте поля, отмеченные красным';
      loginNote.classList.add('is-error');
      const firstError = loginForm.querySelector('.has-error input');
      if (firstError) firstError.focus();
      return;
    }

    loginNote.textContent = '';
    loginNote.classList.remove('is-error');
    loginSubmitBtn.classList.add('is-loading');
    loginSubmitBtn.disabled = true;
    loginSubmitBtn.querySelector('.submit-btn__text').textContent = 'Выполняем вход…';

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginEmail: loginFields.loginEmail.value.trim(),
          loginPassword: loginFields.loginPassword.value,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        window.location.href = data.redirect || '/success.html';
      } else {
        showModal({
          title: 'Вход не удался',
          message: 'Неверный адрес электронной почты или пароль. Попробуйте ещё раз.',
          isSuccess: false,
        });
      }
    } catch (err) {
      showModal({
        title: 'Вход не удался',
        message: 'Произошла ошибка при подключении к серверу. Попробуйте позже.',
        isSuccess: false,
      });
    } finally {
      loginSubmitBtn.classList.remove('is-loading');
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.querySelector('.submit-btn__text').textContent = 'Войти';
    }
  });

});
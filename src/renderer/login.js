// Lokaler Demo-Zugang im Renderer. Verwaltet keine Systemkonten oder Berechtigungen.
const login = document.querySelector('#login');
const loginForm = document.querySelector('#login-form');
const password = document.querySelector('#login-password');
const loginError = document.querySelector('#login-error');

login.addEventListener('cancel', (event) => event.preventDefault());

password.addEventListener('input', () => {
  password.removeAttribute('aria-invalid');
  loginError.textContent = '';
});

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (password.value !== '12345') {
    loginError.textContent = 'Das Passwort stimmt nicht.';
    password.setAttribute('aria-invalid', 'true');
    password.select();
    return;
  }

  loginForm.reset();
  login.close();
  document.querySelector('#desktop').focus();
});

login.showModal();

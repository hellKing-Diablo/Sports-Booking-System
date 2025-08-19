document.addEventListener('DOMContentLoaded', function() {
  
  // --- PASTE YOUR FIREBASE CONFIG OBJECT HERE ---
  const firebaseConfig = {
    apiKey: "AIzaSyBodjRxYqMNJgRzjLLGzmEY75L80MaSygI",
    authDomain: "unispiel.firebaseapp.com",
    projectId: "unispiel",
    storageBucket: "unispiel.firebasestorage.app",
    messagingSenderId: "982206190177",
    appId: "1:982206190177:web:f1d4d000cf660c5edd9020",
    measurementId: "G-PMP7J0YQFQ"
  };
  // ---------------------------------------------

  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();

  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const showSignupLink = document.getElementById('show-signup');
  const showLoginLink = document.getElementById('show-login');
  const loginEmailInput = document.getElementById('login-email');
  const loginPasswordInput = document.getElementById('login-password');
  const loginError = document.getElementById('login-error');
  const signupEmailInput = document.getElementById('signup-email');
  const signupPasswordInput = document.getElementById('signup-password');
  const signupError = document.getElementById('signup-error');

  // Check if a user is already logged in
  auth.onAuthStateChanged(user => {
    if (user) {
      // If logged in, redirect to the main home page
      window.location.href = 'index.html';
    }
  });

  showSignupLink.addEventListener('click', (e) => { e.preventDefault(); loginForm.style.display = 'none'; signupForm.style.display = 'block'; });
  showLoginLink.addEventListener('click', (e) => { e.preventDefault(); signupForm.style.display = 'none'; loginForm.style.display = 'block'; });

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    auth.signInWithEmailAndPassword(loginEmailInput.value, loginPasswordInput.value)
      .catch(error => { loginError.textContent = error.message; });
  });

  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    auth.createUserWithEmailAndPassword(signupEmailInput.value, signupPasswordInput.value)
      .catch(error => { signupError.textContent = error.message; });
  });
});
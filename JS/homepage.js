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

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  const auth = firebase.auth();

  // --- AUTHENTICATION CHECK (THE GATEKEEPER) ---
  auth.onAuthStateChanged(user => {
    if (user) {
      // If user is logged in, run the page's logic
      runApp(user);
    } else {
      // If no user is logged in, redirect to the login page
      window.location.href = 'login.html';
    }
  });

  // --- MAIN PAGE LOGIC ---
  function runApp(user) {
    const badmintonCard = document.getElementById('badminton-card');
    const userInfoDiv = document.getElementById('user-info');
    const userEmailElem = document.getElementById('user-email');
    const logoutBtn = document.getElementById('logout-btn');

    // Show user info in the header
    userEmailElem.textContent = user.email;
    userInfoDiv.style.display = 'flex';

    // Add click listener for the badminton card
    if (badmintonCard) {
      badmintonCard.addEventListener('click', function() {
        window.location.href = 'booking.html'; 
      });
    }

    // Add click listener for the logout button
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        auth.signOut().catch(error => {
          console.error('Sign out error', error);
        });
      });
    }
  }
});
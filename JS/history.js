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

  // Initialize Firebase
  if (!firebase.apps.length) {
     firebase.initializeApp(firebaseConfig);
  }
  const db = firebase.firestore();
  const auth = firebase.auth();

  // --- AUTHENTICATION CHECK (THE GATEKEEPER) ---
  auth.onAuthStateChanged(user => {
    if (user) {
      // If user is logged in, run the history page logic
      runHistoryApp();
    } else {
      // If no user is logged in, redirect to the login page
      window.location.href = 'login.html';
    }
  });

  // --- MAIN HISTORY PAGE LOGIC ---
  function runHistoryApp() {
    const historyTableBody = document.getElementById('history-table-body');
    const historyDateElem = document.getElementById('history-date');
    const playerInfoModal = document.getElementById('player-info-modal');
    const playerInfoContent = document.getElementById('player-info-content');
    const closeModalButton = playerInfoModal.querySelector('.close-button');
    const logoutBtn = document.getElementById('logout-btn');

    const now = new Date();
    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    historyDateElem.textContent = now.toLocaleDateString('en-US', dateOptions);

    function createPlayerBubbles(players) {
      if (!players || players.length === 0) return '';
      let bubblesHtml = '<div class="player-bubbles-container-table">';
      players.forEach(player => {
        const initial = player.name ? player.name.charAt(0).toUpperCase() : '?';
        const playerData = JSON.stringify(player);
        bubblesHtml += `<div class="player-bubble-table" data-player='${playerData}'>${initial}</div>`;
      });
      bubblesHtml += '</div>';
      return bubblesHtml;
    }

    function fetchTodaysHistory() {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      db.collection('bookings')
        .where('startTime', '>=', startOfDay)
        .where('startTime', '<=', endOfDay)
        .orderBy('startTime', 'asc')
        .onSnapshot(snapshot => {
          if (snapshot.empty) {
            historyTableBody.innerHTML = `<tr><td colspan="5" class="no-bookings-message">No bookings have been made for today yet.</td></tr>`;
            return;
          }

          let tableHtml = '';
          snapshot.docs.forEach(doc => {
            const booking = doc.data();
            const firstPlayer = booking.players[0];
            const time = booking.startTime.toDate().getHours();

            tableHtml += `
              <tr>
                <td>Court ${booking.courtId}</td>
                <td>${time}:00 - ${time + 1}:00</td>
                <td>${firstPlayer.name}</td>
                <td>${firstPlayer.enrollment}</td>
                <td>${createPlayerBubbles(booking.players)}</td>
              </tr>
            `;
          });
          historyTableBody.innerHTML = tableHtml;

        }, error => {
          console.error("Error fetching history: ", error);
          historyTableBody.innerHTML = `<tr><td colspan="5" class="no-bookings-message">Could not load booking history.</td></tr>`;
        });
    }

    function openPlayerInfoModal(players) {
        let contentHtml = players.map(player => `
        <div class="player-info-entry">
            <p><strong>Name:</strong> ${player.name}</p>
            <p><strong>Enrollment No:</strong> ${player.enrollment}</p>
            <p><strong>Program:</strong> ${player.program}</p>
        </div>
        `).join('<hr class="player-info-divider">');

        playerInfoContent.innerHTML = contentHtml;
        playerInfoModal.style.display = 'block';
    }

    historyTableBody.addEventListener('click', function(event) {
      const bubble = event.target.closest('.player-bubble-table');
      if (bubble) {
        const playerData = JSON.parse(bubble.dataset.player);
        openPlayerInfoModal([playerData]);
      }
    });

    closeModalButton.addEventListener('click', function() {
      playerInfoModal.style.display = 'none';
    });

    window.addEventListener('click', function(event) {
      if (event.target == playerInfoModal) {
        playerInfoModal.style.display = "none";
      }
    });

    // --- LOGOUT LOGIC ---
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        auth.signOut().catch(error => {
          console.error('Sign out error', error);
        });
      });
    }

    fetchTodaysHistory();
  }
});
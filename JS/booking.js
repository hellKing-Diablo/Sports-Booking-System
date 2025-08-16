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
  const db = firebase.firestore();

  const courtsGrid = document.getElementById('courts-grid-container');
  const liveTimeSlotElem = document.getElementById('live-time-slot');
  const bookingModal = document.getElementById('booking-modal');
  const playerInfoModal = document.getElementById('player-info-modal');
  const confirmBookingButton = document.getElementById('confirm-booking-button');
  const modalFormContent = document.getElementById('modal-form-content');
  const modalFeedbackContent = document.getElementById('modal-feedback-content');
  const playerNameInput = document.getElementById('player-name');
  const enrollmentInput = document.getElementById('enrollment-number');
  const programInput = document.getElementById('program-name');
  const modalTitle = document.getElementById('modal-title');
  const modalTimeDetails = document.getElementById('modal-time-details');
  const modalError = document.getElementById('modal-error');
  const playerInfoContent = document.getElementById('player-info-content');

  let currentHour = new Date().getHours();
  let selectedCourtId = null;
  let currentBookings = [];
  let unsubscribe;

  function updateLiveTimeSlot() {
    const now = new Date();
    currentHour = now.getHours();
    if (currentHour < 9 || currentHour >= 19) {
      liveTimeSlotElem.textContent = "Booking is available from 9 AM to 7 PM.";
    } else {
      liveTimeSlotElem.textContent = `Viewing bookings for: ${currentHour}:00 - ${currentHour + 1}:00`;
    }
  }

  function createPlayerBubbles(players) {
    if (!players) return '';
    // We now pass the index 'i' to give each bubble a unique position class
    return players.map((player, i) => {
      const initial = player.name ? player.name.charAt(0).toUpperCase() : '?';
      const playerData = JSON.stringify(player);
      // Adds a class like "player-1", "player-2", etc.
      const positionClass = `player-${i + 1}`; 
      return `<div class="player-bubble ${positionClass}" data-player='${playerData}'>${initial}</div>`;
    }).join('');
  }

  function renderCourts() {
    const courts = document.querySelectorAll('.court-wrapper');
    courts.forEach(court => {
      const courtId = parseInt(court.dataset.courtId);
      const booking = currentBookings.find(b => b.courtId === courtId && b.startTime.toDate().getHours() === currentHour);
      
      const statusContainer = court.querySelector('.status-button-container');
      const bubblesContainer = court.querySelector('.player-bubbles-container');
      
      let statusButtonHtml = '';
      let bubblesHtml = '';

      if (currentHour < 9 || currentHour >= 19) {
        statusButtonHtml = `<button class="status-button full" disabled>Closed</button>`;
      } else if (booking) {
        const playerCount = booking.players.length;
        bubblesHtml = createPlayerBubbles(booking.players);
        if (playerCount >= 4) {
          statusButtonHtml = `<button class="status-button full" disabled>Full (${playerCount}/4)</button>`;
        } else {
          statusButtonHtml = `<button class="status-button joinable" data-booking-id="${booking.id}">Join Game (${playerCount}/4)</button>`;
        }
      } else {
        statusButtonHtml = `<button class="status-button available">Available</button>`;
      }

      statusContainer.innerHTML = statusButtonHtml;
      bubblesContainer.innerHTML = bubblesHtml;
    });
  }

  function fetchAllBookings() {
    if (unsubscribe) unsubscribe();
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);

    unsubscribe = db.collection('bookings')
      .where('startTime', '>=', startOfDay)
      .where('startTime', '<=', endOfDay)
      .onSnapshot(snapshot => {
        currentBookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderCourts();
      });
  }

  courtsGrid.addEventListener('click', function(event) {
    const button = event.target.closest('.status-button');
    const bubble = event.target.closest('.player-bubble');
    
    if (bubble) {
      const playerData = JSON.parse(bubble.dataset.player);
      openPlayerInfoModal(playerData);
      return;
    }

    if (button) {
      selectedCourtId = parseInt(button.closest('.court-wrapper').dataset.courtId);
      if (button.classList.contains('available')) {
        openBookingModal('book');
      } else if (button.classList.contains('joinable')) {
        openBookingModal('join', button.dataset.bookingId);
      }
    }
  });

  function openBookingModal(mode, bookingId = null) {
    modalTitle.textContent = mode === 'book' ? 'Book This Slot' : 'Join This Game';
    modalTimeDetails.textContent = `You are booking Court ${selectedCourtId} for the ${currentHour}:00 - ${currentHour + 1}:00 slot.`;
    confirmBookingButton.dataset.mode = mode;
    confirmBookingButton.dataset.bookingId = bookingId;
    bookingModal.style.display = 'block';
  }

  function openPlayerInfoModal(playerData) {
    playerInfoContent.innerHTML = `<p><strong>Name:</strong> ${playerData.name}</p><p><strong>Enrollment No:</strong> ${playerData.enrollment}</p><p><strong>Program:</strong> ${playerData.program}</p>`;
    playerInfoModal.style.display = 'block';
  }

  function closeModal(modalElement) {
    modalElement.style.display = 'none';
    if (modalElement.id === 'booking-modal') {
      modalFormContent.style.display = 'block';
      modalFeedbackContent.style.display = 'none';
      modalError.textContent = '';
    }
  }

  document.querySelectorAll('.close-button').forEach(button => {
    button.addEventListener('click', function() { closeModal(button.closest('.modal')); });
  });

  function showFeedbackInModal(message, isSuccess = true) {
    modalFormContent.style.display = 'none';
    modalFeedbackContent.innerHTML = `<h2 class="${isSuccess ? 'success' : 'error'}">${message}</h2>`;
    modalFeedbackContent.style.display = 'block';
    setTimeout(() => { closeModal(bookingModal); }, 1500);
  }

  confirmBookingButton.addEventListener('click', async function() {
    const playerName = playerNameInput.value.trim();
    const enrollment = enrollmentInput.value.trim();
    const program = programInput.value.trim();
    modalError.textContent = '';

    if (!playerName || !enrollment || !program) {
      modalError.textContent = 'Please fill in all fields.';
      return;
    }

    const hasBooked = currentBookings.some(b => b.players.some(p => p.enrollment === enrollment));
    if (hasBooked) {
      modalError.textContent = 'This enrollment number has already booked a slot today.';
      return;
    }

    const newPlayer = { name: playerName, enrollment: enrollment, program: program };
    const mode = confirmBookingButton.dataset.mode;

    try {
      if (mode === 'book') {
        const slotTime = new Date();
        slotTime.setHours(currentHour, 0, 0, 0);
        await db.collection('bookings').add({
          courtId: selectedCourtId,
          startTime: slotTime,
          players: [newPlayer]
        });
      } else if (mode === 'join') {
        const bookingId = confirmBookingButton.dataset.bookingId;
        const bookingRef = db.collection('bookings').doc(bookingId);
        await bookingRef.update({
          players: firebase.firestore.FieldValue.arrayUnion(newPlayer)
        });
      }
      
      showFeedbackInModal('Action Successful!');
      playerNameInput.value = '';
      enrollmentInput.value = '';
      programInput.value = '';

    } catch (error) {
      console.error("Error saving booking: ", error);
      modalError.textContent = 'Could not save booking. Please try again.';
    }
  });

  // Initial Setup
  updateLiveTimeSlot();
  fetchAllBookings();
  setInterval(updateLiveTimeSlot, 60000);
});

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
  const db = firebase.firestore();
  const auth = firebase.auth();

  // --- AUTHENTICATION CHECK (THE GATEKEEPER) ---
  auth.onAuthStateChanged(user => {
    if (user) {
      runApp(user);
    } else {
      window.location.href = 'login.html';
    }
  });

  // --- MAIN APPLICATION LOGIC ---
  function runApp(user) {
    const liveDateElem = document.getElementById('live-date');
    const liveTimeElem = document.getElementById('live-time');
    const courtsGrid = document.getElementById('courts-grid-container');
    const prebookCourtSelection = document.getElementById('prebook-court-selection');
    const prebookTimeSlotStep = document.getElementById('prebook-time-slot-step');
    const dropdownButton = document.getElementById('timeslot-dropdown-button');
    const slotsPanel = document.getElementById('time-slots-panel');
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
    const manualHourInput = document.getElementById('manual-hour');
    const setTimeBtn = document.getElementById('set-time-btn');
    const resetTimeBtn = document.getElementById('reset-time-btn');
    const logoutBtn = document.getElementById('logout-btn');

    let selectedCourtId = null;
    let selectedHour = null;
    let currentBookings = [];
    let unsubscribe;
    let manualHour = null;

    function getCurrentHour() {
      return manualHour !== null ? manualHour : new Date().getHours();
    }

    function updateClock() {
      const now = new Date();
      liveDateElem.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
      liveTimeElem.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    setInterval(updateClock, 1000);
    updateClock();

    function createPlayerBubbles(players) {
      if (!players) return '';
      return players.map((player, i) => {
        const initial = player.name ? player.name.charAt(0).toUpperCase() : '?';
        const playerData = JSON.stringify(player);
        const positionClass = `player-${i + 1}`; 
        return `<div class="player-bubble ${positionClass}" data-player='${playerData}'>${initial}</div>`;
      }).join('');
    }

    function renderLiveView() {
      const courts = courtsGrid.querySelectorAll('.court-wrapper');
      const currentHour = getCurrentHour();
      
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
            statusButtonHtml = `<button class="status-button joinable" data-hour="${currentHour}" data-booking-id="${booking.id}">Join Game (${playerCount}/4)</button>`;
          }
        } else {
          statusButtonHtml = `<button class="status-button available" data-hour="${currentHour}">Available</button>`;
        }
        statusContainer.innerHTML = statusButtonHtml;
        bubblesContainer.innerHTML = bubblesHtml;
      });
    }

    function renderPrebookDropdown(courtId) {
      slotsPanel.innerHTML = '<div class="loader"></div>';
      const currentHour = getCurrentHour();
      const scheduleHtml = [];
      const courtBookings = currentBookings.filter(b => b.courtId === courtId);

      for (let hour = 9; hour < 19; hour++) {
        const booking = courtBookings.find(b => b.startTime.toDate().getHours() === hour);
        let status = '';
        let statusTextHtml = '';
        let bookingId = '';

        if (hour < currentHour) {
          status = 'passed';
          statusTextHtml = `<div class="time-slot-status">Time Passed</div>`;
        } else if (booking) {
          bookingId = booking.id;
          const playerCount = booking.players.length;
          if (playerCount >= 4) {
            status = 'full';
            statusTextHtml = `<div class="time-slot-status full-tag" data-players='${JSON.stringify(booking.players)}'>Full (${playerCount}/4)</div>`;
          } else if (hour === currentHour) {
            status = 'joinable';
            statusTextHtml = `<div class="time-slot-status">Join (${playerCount}/4)</div>`;
          } else {
            status = 'prebooked-joinable';
            statusTextHtml = `<div class="status-tags-container"><span class="status-tag prebooked-tag" data-players='${JSON.stringify(booking.players)}'>Pre-booked</span><span class="status-tag join-tag">Join (${playerCount}/4)</span></div>`;
          }
        } else {
          status = 'available';
          statusTextHtml = `<div class="time-slot-status">Available</div>`;
        }
        const timeString = `${hour}:00 - ${hour + 1}:00`;
        const slotHtml = `<div class="time-slot ${status}" data-hour="${hour}" data-booking-id="${bookingId}"><div class="time-slot-main"><div class="time-slot-time">${timeString}</div>${statusTextHtml}</div></div>`;
        scheduleHtml.push(slotHtml);
      }
      slotsPanel.innerHTML = scheduleHtml.length > 0 ? scheduleHtml.join('') : '<div class="time-slot"><p>No more slots available for pre-booking today.</p></div>';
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
          renderLiveView();
          if (selectedCourtId) {
            renderPrebookDropdown(selectedCourtId);
          }
        });
    }

    courtsGrid.addEventListener('click', function(event) {
      const button = event.target.closest('.status-button');
      const bubble = event.target.closest('.player-bubble');
      
      if (bubble) {
        const playerData = JSON.parse(bubble.dataset.player);
        openPlayerInfoModal([playerData]);
        return;
      }
      if (button) {
        selectedCourtId = parseInt(button.closest('.court-wrapper').dataset.courtId);
        selectedHour = parseInt(button.dataset.hour);
        if (button.classList.contains('available')) openBookingModal('book');
        else if (button.classList.contains('joinable')) openBookingModal('join', button.dataset.bookingId);
      }
    });

    prebookCourtSelection.addEventListener('click', function(event) {
      const courtOption = event.target.closest('.court-option');
      if (courtOption) {
        document.querySelectorAll('#prebook-court-selection .court-option').forEach(opt => opt.classList.remove('selected'));
        courtOption.classList.add('selected');
        selectedCourtId = parseInt(courtOption.dataset.courtId);
        prebookTimeSlotStep.style.display = 'block';
        renderPrebookDropdown(selectedCourtId);
      }
    });

    dropdownButton.addEventListener('click', () => slotsPanel.classList.toggle('show'));

    slotsPanel.addEventListener('click', function(event) {
      const slotElement = event.target.closest('.time-slot');
      const prebookedTag = event.target.closest('.prebooked-tag');
      const fullTag = event.target.closest('.full-tag');

      if (prebookedTag) {
        event.stopPropagation();
        const playersData = JSON.parse(prebookedTag.dataset.players);
        openPlayerInfoModal(playersData);
        return;
      }
      if (fullTag) {
        event.stopPropagation();
        const playersData = JSON.parse(fullTag.dataset.players);
        openPlayerInfoModal(playersData);
        return;
      }
      if (slotElement.classList.contains('available')) {
        selectedHour = parseInt(slotElement.dataset.hour);
        openBookingModal('book');
      } else if (slotElement.classList.contains('joinable') || slotElement.classList.contains('prebooked-joinable')) {
        selectedHour = parseInt(slotElement.dataset.hour);
        openBookingModal('join', slotElement.dataset.bookingId);
      }
      slotsPanel.classList.remove('show');
    });

    setTimeBtn.addEventListener('click', () => {
      const hour = parseInt(manualHourInput.value);
      if (!isNaN(hour) && hour >= 0 && hour <= 23) {
        manualHour = hour;
        renderLiveView();
        if(selectedCourtId) renderPrebookDropdown(selectedCourtId);
      } else {
        alert("Please enter a valid hour (0-23).");
      }
    });

    resetTimeBtn.addEventListener('click', () => {
      manualHour = null;
      manualHourInput.value = '';
      renderLiveView();
      if(selectedCourtId) renderPrebookDropdown(selectedCourtId);
    });

    function openBookingModal(mode, bookingId = null) {
      modalTitle.textContent = mode === 'book' ? 'Book This Slot' : 'Join This Game';
      modalTimeDetails.textContent = `You are booking Court ${selectedCourtId} for the ${selectedHour}:00 - ${selectedHour + 1}:00 slot.`;
      confirmBookingButton.dataset.mode = mode;
      confirmBookingButton.dataset.bookingId = bookingId;
      bookingModal.style.display = 'block';
    }

    function openPlayerInfoModal(players) {
      let contentHtml = players.map(player => `<div class="player-info-entry"><p><strong>Name:</strong> ${player.name}</p><p><strong>Enrollment No:</strong> ${player.enrollment}</p><p><strong>Program:</strong> ${player.program}</p></div>`).join('<hr class="player-info-divider">');
      playerInfoContent.innerHTML = contentHtml;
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
          slotTime.setHours(selectedHour, 0, 0, 0);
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
    
    // --- LOGOUT LOGIC ---
    logoutBtn.addEventListener('click', () => {
      auth.signOut().catch(error => {
        console.error('Sign out error', error);
      });
    });

    fetchAllBookings();
    setInterval(renderLiveView, 5000);
  }
});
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

  // DOM Elements
  const liveDateElem = document.getElementById('live-date');
  const liveTimeElem = document.getElementById('live-time');
  const courtSelectionContainer = document.getElementById('court-selection-container');
  const timeSlotStep = document.getElementById('time-slot-step');
  const dropdownButton = document.getElementById('timeslot-dropdown-button');
  const slotsPanel = document.getElementById('time-slots-panel');
  
  // Modals
  const bookingModal = document.getElementById('booking-modal');
  const playerInfoModal = document.getElementById('player-info-modal');
  const confirmBookingButton = document.getElementById('confirm-booking-button');
  
  // Booking Modal Content
  const modalFormContent = document.getElementById('modal-form-content');
  const modalFeedbackContent = document.getElementById('modal-feedback-content');
  const playerNameInput = document.getElementById('player-name');
  const enrollmentInput = document.getElementById('enrollment-number');
  const programInput = document.getElementById('program-name');
  const modalTitle = document.getElementById('modal-title');
  const modalTimeDetails = document.getElementById('modal-time-details');
  const modalError = document.getElementById('modal-error');
  
  // Player Info Modal Content
  const playerInfoContent = document.getElementById('player-info-content');

  let selectedCourtId = null;
  let selectedTimeSlot = null;
  let currentBookings = [];
  let modalMode = 'book';
  let existingBookingId = null;
  let unsubscribe;

  function updateClock() {
    const now = new Date();
    liveDateElem.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    liveTimeElem.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  setInterval(updateClock, 1000);
  updateClock();

  function createPlayerBubbles(players) {
    if (!players || players.length === 0) return '';
    
    let bubblesHtml = '<div class="player-bubbles-container">';
    players.forEach(player => {
      const initial = player.name ? player.name.charAt(0).toUpperCase() : '?';
      const playerData = JSON.stringify(player);
      bubblesHtml += `<div class="player-bubble" data-player='${playerData}'>${initial}</div>`;
    });
    bubblesHtml += '</div>';
    return bubblesHtml;
  }

  function renderSchedule() {
    slotsPanel.innerHTML = '<div class="loader"></div>';
    const now = new Date();
    const scheduleHtml = [];
    const courtBookings = currentBookings.filter(b => b.courtId === selectedCourtId);

    for (let hour = 9; hour < 19; hour++) {
      const slotTime = new Date();
      slotTime.setHours(hour, 0, 0, 0);
      const booking = courtBookings.find(b => b.startTime.toDate().getHours() === hour);
      const isPassed = now > new Date(slotTime.getTime() + 60 * 60 * 1000);

      let status = 'available';
      let statusText = 'Available';
      let bookingId = '';
      let playerBubbles = '';

      if (isPassed) { status = 'passed'; statusText = 'Time Passed'; } 
      else if (booking) {
        bookingId = booking.id;
        const playerCount = booking.players.length;
        playerBubbles = createPlayerBubbles(booking.players);
        
        if (playerCount >= 4) {
          status = 'full';
          statusText = 'Full (4/4)';
        } else {
          status = 'joinable';
          statusText = `Join (${playerCount}/4)`;
        }
      }

      const timeString = `${hour}:00 - ${hour + 1}:00`;
      const slotHtml = `
        <div class="time-slot ${status}" data-time="${slotTime.toISOString()}" data-booking-id="${bookingId}">
          <div class="time-slot-main">
            <div class="time-slot-time">${timeString}</div>
            <div class="time-slot-status">${statusText}</div>
          </div>
          ${playerBubbles}
        </div>
      `;
      scheduleHtml.push(slotHtml);
    }
    slotsPanel.innerHTML = scheduleHtml.join('');
  }
  
  function fetchAllBookings() {
    if (unsubscribe) unsubscribe();
    unsubscribe = db.collection('bookings').onSnapshot(snapshot => {
      currentBookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (selectedCourtId) {
        renderSchedule();
      }
    });
  }

  courtSelectionContainer.addEventListener('click', function(event) {
    const courtOption = event.target.closest('.court-option');
    if (courtOption) {
      document.querySelectorAll('.court-option').forEach(opt => opt.classList.remove('selected'));
      courtOption.classList.add('selected');
      selectedCourtId = parseInt(courtOption.dataset.courtId);
      timeSlotStep.style.display = 'block';
      renderSchedule();
    }
  });

  dropdownButton.addEventListener('click', function() {
    slotsPanel.classList.toggle('show');
    const arrow = dropdownButton.querySelector('.dropdown-arrow');
    arrow.style.transform = slotsPanel.classList.contains('show') ? 'rotate(180deg)' : 'rotate(0deg)';
  });

  function openBookingModal(mode, slotElement) {
    modalMode = mode;
    selectedTimeSlot = new Date(slotElement.dataset.time);
    const hour = selectedTimeSlot.getHours();
    
    if (mode === 'book') {
      modalTitle.textContent = 'Book This Slot';
      modalTimeDetails.textContent = `You are booking Court ${selectedCourtId} for ${hour}:00 - ${hour + 1}:00.`;
    } else {
      modalTitle.textContent = 'Join This Game';
      existingBookingId = slotElement.dataset.bookingId;
      modalTimeDetails.textContent = `You are joining the game on Court ${selectedCourtId} at ${hour}:00.`;
    }
    bookingModal.style.display = 'block';
  }

  function openPlayerInfoModal(playerData) {
    playerInfoContent.innerHTML = `
      <p><strong>Name:</strong> ${playerData.name}</p>
      <p><strong>Enrollment No:</strong> ${playerData.enrollment}</p>
      <p><strong>Program:</strong> ${playerData.program}</p>
    `;
    playerInfoModal.style.display = 'block';
  }

  slotsPanel.addEventListener('click', function(event) {
    const bubble = event.target.closest('.player-bubble');
    const slotElement = event.target.closest('.time-slot');

    if (bubble) {
      event.stopPropagation();
      const playerData = JSON.parse(bubble.dataset.player);
      openPlayerInfoModal(playerData);
      return;
    }

    if (slotElement.classList.contains('available')) {
      openBookingModal('book', slotElement);
    } else if (slotElement.classList.contains('joinable')) {
      openBookingModal('join', slotElement);
    }
    slotsPanel.classList.remove('show');
  });
  
  function closeModal(modalElement) {
    modalElement.style.display = 'none';
    // Reset the booking modal to its form state when closed
    if (modalElement.id === 'booking-modal') {
      modalFormContent.style.display = 'block';
      modalFeedbackContent.style.display = 'none';
      modalError.textContent = '';
    }
  }

  document.querySelectorAll('.close-button').forEach(button => {
    button.addEventListener('click', function() {
      closeModal(button.closest('.modal'));
    });
  });

  function showFeedbackInModal(message, isSuccess = true) {
    modalFormContent.style.display = 'none';
    modalFeedbackContent.innerHTML = `<h2 class="${isSuccess ? 'success' : 'error'}">${message}</h2>`;
    modalFeedbackContent.style.display = 'block';

    setTimeout(() => {
      closeModal(bookingModal);
    }, 1000); // Close after 1 second
  }

  confirmBookingButton.addEventListener('click', async function() {
    const playerName = playerNameInput.value.trim();
    const enrollment = enrollmentInput.value.trim();
    const program = programInput.value.trim();

    modalError.textContent = ''; // Clear previous errors

    if (!playerName || !enrollment || !program) {
      modalError.textContent = 'Please fill in all fields.';
      return;
    }

    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
    const bookingsToday = currentBookings.filter(b => b.startTime.toDate() >= startOfDay && b.startTime.toDate() <= endOfDay);
    const hasBooked = bookingsToday.some(b => b.players.some(p => p.enrollment === enrollment));

    if (hasBooked) {
      modalError.textContent = 'This enrollment number has already booked a slot today.';
      return;
    }

    const newPlayer = { name: playerName, enrollment: enrollment, program: program };

    try {
      if (modalMode === 'book') {
        await db.collection('bookings').add({
          courtId: selectedCourtId,
          startTime: selectedTimeSlot,
          players: [newPlayer]
        });
      } else if (modalMode === 'join') {
        const bookingRef = db.collection('bookings').doc(existingBookingId);
        await bookingRef.update({
          players: firebase.firestore.FieldValue.arrayUnion(newPlayer)
        });
      }
      
      showFeedbackInModal('Booked Successfully!');
      playerNameInput.value = '';
      enrollmentInput.value = '';
      programInput.value = '';

    } catch (error) {
      console.error("Error saving booking: ", error);
      modalError.textContent = 'Could not save booking. Please try again.';
    }
  });

  fetchAllBookings();
});
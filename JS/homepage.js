// Wait for the entire HTML document to be loaded and parsed
document.addEventListener('DOMContentLoaded', function() {

    // Find the badminton card element by its ID
    const badmintonCard = document.getElementById('badminton-card');

    // Check if the badminton card element exists on the page
    if (badmintonCard) {
        // Add a 'click' event listener to the card
        badmintonCard.addEventListener('click', function() {
            
            window.location.href = 'booking.html';
        });
    }

});

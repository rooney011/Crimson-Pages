let currentIndex = 0;
const carousel = document.getElementById('carousel');
const totalBooks = document.querySelectorAll('.book-card').length;

function showBook(index) {
  if (index < 0) index = totalBooks - 1;
  if (index >= totalBooks) index = 0;
  currentIndex = index;
  carousel.style.transform = `translateX(-${index * 100}%)`;
}

function prevBook() {
  showBook(currentIndex - 1);
}

function nextBook() {
  showBook(currentIndex + 1);
}

// Swipe support for mobile
let startX = 0;
carousel.addEventListener('touchstart', e => startX = e.touches[0].clientX);
carousel.addEventListener('touchend', e => {
  let endX = e.changedTouches[0].clientX;
  if (startX - endX > 50) nextBook(); // swipe left
  if (endX - startX > 50) prevBook(); // swipe right
});

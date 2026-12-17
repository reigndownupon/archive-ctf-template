// Start footage deliberately. Closing a reel stops it and resets the first word.
for (const reel of document.querySelectorAll('details[data-reel]')) {
  const image = reel.querySelector('img');
  reel.addEventListener('toggle', () => {
    if (reel.open) image.src = reel.dataset.reel;
    else image.removeAttribute('src');
    image.hidden = !reel.open;
  });
}

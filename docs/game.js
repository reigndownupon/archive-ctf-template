const exits = [[4, 2], [-4, 3], [2, -2]];
const directions = {north:[0,-1], south:[0,1], west:[-1,0], east:[1,0]};
const buttons = [...document.querySelectorAll('.pad button')];
let floor = 0, x = 0, y = 0;
function openTile(a, b) {
  return Math.abs(a) <= 5 && Math.abs(b) <= 3 &&
    (b === 0 || a === exits[floor][0] || (Math.abs(a) + Math.abs(b)) % 4 !== 2);
}
function draw() {
  const lines = [];
  for (let b = -3; b <= 3; b++) {
    const row = [];
    for (let a = -5; a <= 5; a++) {
      if (a === x && b === y) row.push('@');
      else if (a === exits[floor][0] && b === exits[floor][1]) row.push('>');
      else row.push(openTile(a,b) ? '.' : '#');
    }
    lines.push(row.join(' '));
  }
  document.querySelector('pre').textContent = lines.join('\n');
  document.querySelector('#note').textContent = 'Floor ' + (floor + 1) + ' of ' + exits.length;
}
for (const button of buttons) {
  button.addEventListener('click', () => {
    const [dx,dy] = directions[button.textContent];
    if (!openTile(x + dx, y + dy)) return;
    x += dx; y += dy;
    if (x === exits[floor][0] && y === exits[floor][1]) {
      if (floor === exits.length - 1) {
        draw();
        document.querySelector('#note').textContent = 'End of shift.';
        document.querySelector('#souvenir').hidden = false;
        for (const control of buttons) control.disabled = true;
        return;
      }
      floor++; x = 0; y = 0;
    }
    draw();
  });
}
draw();

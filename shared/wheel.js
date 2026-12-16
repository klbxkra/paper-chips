import { WHEEL, color } from '../games/roulette/engine.js';

// Paint once at high resolution. Only the rotor and ball move during a spin.
function rotor() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 960;
  canvas.className = 'disc';
  const g = canvas.getContext('2d');
  g.translate(480, 480);
  const turn = Math.PI * 2 / WHEEL.length;
  const colors = { green: '#06834b', red: '#c10f21', black: '#11111b' };
  const rim = (radius, width, ink) => {
    g.beginPath();
    g.arc(0, 0, radius, 0, 2 * Math.PI);
    g.strokeStyle = ink;
    g.lineWidth = width;
    g.stroke();
  };
  const metal = g.createLinearGradient(-400, -260, 400, 260);
  ['#94521b', '#fff0b9', '#be852d', '#fff8e0', '#8e5420'].forEach((v,i) => metal.addColorStop(i / 4, v));
  g.font = 'bold 40px Georgia, serif';
  g.textAlign = 'center';
  for (const n of WHEEL) {
    g.save();
    g.beginPath();
    g.arc(0, 0, 475, -Math.PI / 2 - turn / 2, -Math.PI / 2 + turn / 2);
    g.arc(0, 0, 287, -Math.PI / 2 + turn / 2, -Math.PI / 2 - turn / 2, true);
    g.closePath();
    g.fillStyle = colors[color(n)];
    g.fill();
    g.strokeStyle = '#ffe7bc';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#fff';
    g.fillText(n, 0, -414);
    g.rotate(-turn / 2);
    g.fillStyle = '#0008';
    g.fillRect(0, -379, 10, 90);
    g.fillStyle = metal;
    g.fillRect(-3, -381, 6, 94);
    g.restore();
    g.rotate(turn);
  }
  const shade = g.createRadialGradient(0, 0, 284, 0, 0, 390);
  shade.addColorStop(0, '#0009');
  shade.addColorStop(.6, '#0002');
  shade.addColorStop(1, '#000a');
  rim(336, 96, shade);
  rim(289, 11, metal);
  rim(384, 8, metal);
  rim(474, 10, metal);
  return canvas;
}

export function wheelEl() {
  const wheel = document.createElement('div');
  wheel.className = 'wheel';
  wheel.setAttribute('aria-hidden', 'true');
  wheel.innerHTML = `<div class="bowl"></div><div class="hub"><i></i><i></i></div>
    <div class="orbit"><i></i></div>`;
  wheel.querySelector('.bowl').append(rotor());
  return wheel;
}

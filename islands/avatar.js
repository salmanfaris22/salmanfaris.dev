// Island: Avatar with animated ring
// Hydrates on load — adds mouse parallax tilt effect
export default function init(el, props) {
  var ring = el.querySelector('.avatar-ring');
  if (!ring) return;

  // Subtle parallax tilt on mouse move
  el.addEventListener('mousemove', function (e) {
    var rect = ring.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dx = (e.clientX - cx) / rect.width;
    var dy = (e.clientY - cy) / rect.height;
    ring.style.transform = 'perspective(400px) rotateY(' + (dx * 10) + 'deg) rotateX(' + (-dy * 10) + 'deg)';
  });

  el.addEventListener('mouseleave', function () {
    ring.style.transform = 'perspective(400px) rotateY(0deg) rotateX(0deg)';
    ring.style.transition = 'transform 0.3s ease';
    setTimeout(function () { ring.style.transition = ''; }, 300);
  });
}

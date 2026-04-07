export default function init(el, props) {
  var typingEl = el.querySelector('.terminal-typing-island');
  if (!typingEl) return;

  var commands = props.commands || [
    'go build -o portfolio ./...',
    'echo "Welcome to my portfolio!"'
  ];
  var cmdIndex = 0;
  var charIndex = 0;
  var isDeleting = false;

  function type() {
    var current = commands[cmdIndex];
    if (!isDeleting) {
      typingEl.textContent = current.substring(0, charIndex + 1);
      charIndex++;
      if (charIndex === current.length) {
        setTimeout(function () { isDeleting = true; type(); }, 2000);
        return;
      }
      setTimeout(type, 60 + Math.random() * 40);
    } else {
      typingEl.textContent = current.substring(0, charIndex - 1);
      charIndex--;
      if (charIndex === 0) {
        isDeleting = false;
        cmdIndex = (cmdIndex + 1) % commands.length;
        setTimeout(type, 500);
        return;
      }
      setTimeout(type, 30);
    }
  }

  setTimeout(type, 800);
}

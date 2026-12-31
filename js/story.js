// Names and the closing note. Loaded first: it creates the shared G object.
window.G = window.G || {};
(function () {
  // The only place the names are spelled.
  G.NAMES = { him: 'Akuu', her: 'Dhana' };
  G.YEAR = '2027';
  // The only words after the title. One entry per line, shown in this order.
  G.MUSIC_FILE = 'music.mp3';

  G.NOTE = [
    'happy new year, ' + G.NAMES.her.toLowerCase() + '.',
    'you were my favourite part of this one.',
    'save me a seat in the next?'
  ];
})();

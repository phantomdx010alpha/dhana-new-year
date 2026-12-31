// Original pixel characters and the palette they share.
// Every sprite faces right; G.put mirrors it for left.
(function () {
  var PAL = {
    k: '#1a1430',                                   // outline
    h: '#241d36', H: '#3b3155', J: '#66578c',       // black hair, moonlit
    s: '#b97455', S: '#8f4f45', t: '#d5946c',       // her skin
    a: '#c98a62', A: '#9c5c4a', b: '#e3a97c',       // his skin
    w: '#fff6d8', m: '#8c3f52', x: '#e2997a',       // glint, mouth, blush
    p: '#f4c6cd', P: '#cf8fa9', q: '#fde5e2',       // pale pink top
    j: '#44679f', i: '#628bbd', I: '#2e4276',       // jeans
    c: '#2a2638', C: '#443d59', d: '#191524',       // black long sleeve
    o: '#4b523a', O: '#343a30', n: '#69724a',       // olive trousers
    g: '#a8b9c4', G: '#899baa', l: '#d0dee8', v: '#8d849e', z: '#e8e6d6',  // creature
    r: '#f3a0c8', B: '#e862aa', y: '#fcdce8',       // blobs
    e: '#34627f', M: '#e14669', T: '#46b9be', Q: '#3e802d', X: '#ee80aa', f: '#b5db87', F: '#5f9859',       // blob eyes, frog
    Y: '#ffd35c', W: '#ffb05c', u: '#5b4a6e'        // gold, ember, shadow
  };
  G.PAL = PAL;

  // Turn character rows into a canvas, with a 1px outline added around the shape.
  function bake(rows, outline) {
    var h = rows.length, w = 0, j, i;
    for (j = 0; j < h; j++) w = Math.max(w, rows[j].length);
    function at(x, y) {
      var ch = y >= 0 && y < h ? rows[y][x] : null;
      return ch && ch !== '.' ? ch : null;
    }
    var sides = [];
    for (var flip = 0; flip < 2; flip++) {
      var c = document.createElement('canvas');
      c.width = w + 2; c.height = h + 2;
      var ctx = c.getContext('2d');
      for (var y = -1; y <= h; y++) for (var x = -1; x <= w; x++) {
        var ch = at(x, y);
        if (!ch && outline !== false && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) ch = 'k';
        if (!ch) continue;
        ctx.fillStyle = PAL[ch];
        ctx.fillRect(flip ? w - x : x + 1, y + 1, 1, 1);
      }
      sides.push(c);
    }
    return { w: w + 2, h: h + 2, right: sides[0], left: sides[1] };
  }

  // Paste rows over a base grid ('.' is see-through).
  function stack(w, h, parts) {
    var grid = [], x, y;
    for (y = 0; y < h; y++) { grid.push([]); for (x = 0; x < w; x++) grid[y].push('.'); }
    parts.forEach(function (p) {
      var rows = p[0], ox = p[1], oy = p[2];
      for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) {
        var ch = rows[j][i];
        if (ch !== '.' && oy + j >= 0 && oy + j < h && ox + i >= 0 && ox + i < w) grid[oy + j][ox + i] = ch;
      }
    });
    return grid.map(function (r) { return r.join(''); });
  }

  // ---------------- her ----------------
  var HER_HEAD = [
    '......hhhhhhhh......',
    '....hhHHHHHHHhhh....',
    '...hHHJJJHHHHHhhh...',
    '..hHJJHHHHHHHHHhhh..',
    '.hhHJHHHHHHhHHHHhh..',
    '.hHHHHHHhhhtthHHHhh.',
    'hhHHHhhhtttttthhHHh.',
    'hhHHhstttttttttshHhh',
    'hhHhsttkkktttkkkshhh',
    'hhHhstttwktttwktshhh',
    'hhhhstttkktttkkttshh',
    'hHhhsxxtttttttxxtshh',
    'hHHhhstttttmmtttshHh',
    'hHHh.sstttttttssh.Hh',
    'hhHh...sssssss...hHh'
  ];
  var HER_BLINK = [
    'hhHhsttttttttttttshh'.slice(0, 20),
    'hhHhstttttttttttshhh',
    'hhhhstkkkktttkkkktsh'
  ];
  // Long waves that fall behind the shoulders.
  var HER_HAIR = [
    'hHHh............hHHh',
    'hHHhh..........hhHHh',
    '.hHHh..........hHHh.',
    '.hhHHh........hHHhh.',
    'hhHHh..........hHHhh',
    'hHHh............hHHh',
    'hHHhh..........hhHHh',
    '.hhHh..........hHhh.',
    '..hh............hh..'
  ];
  var HER_BODY = [
    '....PpsssssspP....',
    '...PppqswsqqppP...',
    '..PppppqwqqppppP..',
    '..PpPppPqppppPpP..',
    '.ssSPpppPpppPSss..',
    '.tsSPpppqpppPSst..',
    '.ts.PppppppppP.st.',
    '.ts.PpppPpppPP.st.',
    '.rr.iiiiiiiiii.ts.',
    '.tt.jjjIIjjjjj.tt.'
  ];
  var HER_LEGS = {
    stand: ['....jjjjjjjjjj....', '....ijjjIIjjjI....', '....ijjI..ijjI....', '....ijjI..ijjI....',
      '....ijjI..ijjI....', '....ijjI..ijjI....', '....cccc..cccc....', '....ccccc.ccccc...'],
    a: ['....jjjjjjjjjj....', '....ijjjIIjjjI....', '...ijjjI..ijjjI...', '..ijjI......ijjI..',
      '..ijjI......ijjI..', '.ijjI........ijjI.', '.cccc........cccc.', '..cc.........ccccc'],
    b: ['....jjjjjjjjjj....', '....ijjjjjjjjI....', '.....ijjjjjjI.....', '.....ijjIjjI......',
      '.....ijjIjjI......', '....ccjI.jjI......', '....cc...ijI......', '.........ccccc....']
  };
  HER_LEGS.c = ['....jjjjjjjjjj....', '....ijjjIIjjjI....', '...ijjjI..ijjjI...', '..IIII......ijjI..',
    '..IIII......ijjI..', '.IIII........ijjI.', '.dddd........cccc.', '..dd.........ccccc'];

  // Sitting on the ground, knees drawn up.
  var HER_SIT = [
    '....PpsssssspP..........',
    '...PppqswsqqppP.........',
    '..PppppqwqqppppP........',
    '..PpPppPqppppPpP........',
    '..sSPpppqpppPSss........',
    '..tsPppppppppPtss..iii..',
    '..ts.Ppppppppssttrijjji.',
    '..ts.iiiiiiiiissttijjjI.',
    '..tsijjjjjjjjjjjjjjjjjI.',
    '...IjjjjjjjjjjjjjjjIjjI.',
    '....IIIIIIIIIIIIII.Icccc',
    '...................ccccc'
  ];

  // ---------------- him ----------------
  var HIM_HEAD = [
    '....h..hhhh.h.......',
    '...hhhhHHHHhhhh.....',
    '..hhHHJJJHHHHHhhh...',
    '.hhHJJHHHHHHHHHhhh..',
    'hhHHHHHHHHHHHHHHhh..',
    '.hHHHhHHHhHHHhHHHhh.',
    'hhHHhhhHhhhHhhhHhhh.',
    '.hHhhahhhahhhahhhhh.',
    '.hhaakkkaaaakkkahh..',
    '.haaaawkaaaawkaaha..',
    '..AaaakkaaaakkaaaA..',
    '..Aaxaaaaaaaaaxaa...',
    '...Aaaaaammmaaaaa...',
    '....AaaaaaaaaaaA....',
    '......AAaaaaAA......'
  ];
  var HIM_BLINK = [
    '.hhaaaaaaaaaaaaahh..',
    '.haaaaaaaaaaaaaaha..',
    '..AaakkkkaaakkkkaA..'
  ];
  var HIM_BODY = [
    '....cCCaaaaCCc....',
    '..cCCCCCaaCCCCCc..',
    '.cCCcCCCCCCCCcCCc.',
    '.cCcdcCCCCCCcdcCc.',
    '.cCc.cCCCCCCc.cCc.',
    '.cCc.cCCCCcCc.cCc.',
    '.cCc.ccCCCCcc.kkk.',
    '.cCc..ccccccc.cCc.',
    '.bb...OOOOOOO..bb.',
    '.aa...onnoooO..aa.'
  ];
  var HIM_LEGS = {
    stand: ['....oooooooooo....', '....noooOOoooO....', '....nooO..nooO....', '....nooO..nooO....',
      '....nooO..nooO....', '....nooO..nooO....', '....dddd..dddd....', '....ddddd.ddddd...'],
    a: ['....oooooooooo....', '....noooOOoooO....', '...noooO..noooO...', '..nooO......nooO..',
      '..nooO......nooO..', '.nooO........nooO.', '.dddd........dddd.', '..dd.........ddddd'],
    b: ['....oooooooooo....', '....noooooooooO...', '.....noooooooO....', '.....nooOooO......',
      '.....nooOooO......', '....ddoO.ooO......', '....dd...noO......', '.........ddddd....'],
    c: ['....oooooooooo....', '....noooOOoooO....', '...noooO..noooO...', '..OOOO......nooO..',
      '..OOOO......nooO..', '.OOOO........nooO.', '.kkkk........dddd.', '..kk.........ddddd']
  };
  var HIM_SIT = [
    '....cCCaaaaCCc..........',
    '..cCCCCCaaCCCCCc........',
    '.cCCcCCCCCCCCcCCc.......',
    '.cCcdcCCCCCCcdcCc.......',
    '.cCc.cCCCCCCccCCc..nnn..',
    '.cCc.cCCCCcCccCCCanooon.',
    '.cCc.ccCCCCccccCbbnoooO.',
    '.cCc.OOOOOOOOOOaanooooO.',
    '.bbOooooooooooooooooooO.',
    '..aOooooooooooooooOoooO.',
    '....OOOOOOOOOOOOOO.Odddd',
    '...................ddddd'
  ];

  function person(head, blink, hair, body, legs, sit) {
    var W = 20, H = 33, out = {};
    var closed = head.slice(0, 8).concat(blink, head.slice(11));
    function standing(face, legRows, bob) {
      var parts = [];
      if (hair) parts.push([hair, 0, 13 + bob]);
      if (bob < 0) parts.push([legRows.slice(0, 1), 1, 24]);   // no gap at the waist
      parts.push([legRows, 1, 25], [body, 1, 15 + bob], [face, 0, 1 + bob]);
      return bake(stack(W, H, parts));
    }
    function seated(face, bob) {
      var parts = [];
      if (hair) parts.push([hair.slice(0, 8), 0, 12]);
      parts.push([sit, 1, 14], [face, 0, bob || 0]);
      return bake(stack(26, 26, parts));
    }
    out.stand = standing(head, legs.stand, 0);
    out.breathe = standing(head, legs.stand, 1);
    out.blink = standing(closed, legs.stand, 0);
    out.walk = [standing(head, legs.a, 0), standing(head, legs.b, -1), standing(head, legs.c, 0), standing(head, legs.b, -1)];
    out.sit = seated(head);
    out.sitBreathe = seated(head, 1);
    out.sitBlink = seated(closed);
    return out;
  }

  // ---------------- creature, from the artist's drawing ----------------
  var PET = [
    '.........kkkkk..................',
    '........kkkkvkk.................',
    '........klllkgk.................',
    '.......klllvGkkk................',
    '.......kllvvkklk................',
    '.........gvvkvlk................',
    '.......klgvvkvvk................',
    '.......kllkkkkkkk.....kkkkkkkk..',
    '.......klkkggggg.kk..kkgvkkkkkk.',
    '.......kkzgggggggg.kkllvkkvlllk.',
    '......kkkkggggggggglklvvkvvlllk.',
    '......kkggkggggggggglkvkvvvlllk.',
    '.....ggkkkkkgggggkkkgkkkvvgllkk.',
    '....kgkkkwwkggggggggkgkvvglllk..',
    '....kkkkkkkwkgggkkkkgkkgllllk...',
    '...g.kwkkkkkkggkkkwwkgkkllkk....',
    '..kggkwwkkkkkgkkkkkkwkgkkkk.....',
    '..kggkwwwwkkkgkwkkkkkkgk........',
    '.klgggwwkkkkggkwwkkkkkgk........',
    '.kggggglllkgggkwwwwkkkgk........',
    '.kggggggkkgggggwwkkkkggk........',
    '.kgggggggggggggglllkgggk........',
    '.klggggggggggggggkkgggk.........',
    '.kzgggggggggggggggggggk.........',
    '..k.ggggggggggggggggggk.........',
    '..k.ggggggggggggggggglk.........',
    '...klgggggggggggggkggk..........',
    '....kkkggggggggGkkvGgk..........',
    '...kkvkkkkkkkkkkkvGgkk..........',
    '...klgvvvkkkkkvvvGggk...........',
    '...klggGvvvvvvvGggggk...........',
    '...klgggggggggggggggk...........',
    '..kkggggggggggggggggk...........',
    '..k.gggggggggggggGggkk..........',
    '..k.gggkkgggggggkGgggk..........',
    '.k.gggggkgggggggkGgggk..........',
    '.k.gggggkkggggggkGgggkk.........',
    'k.gggggggkgggggkkgggggk.........',
    'k.gggggggkkggggkGgggggkk........',
    '..ggggggggkggggkgggggggk........',
    'kkkkkkkkkkkkkkkkkkkkkk..........'
  ];
  var PET_SHUT = [
    '.........kkkkk..................',
    '........kkkkvkk.................',
    '........klllkgk.................',
    '.......klllvGkkk................',
    '.......kllvvkklk................',
    '.........gvvkvlk................',
    '.......klgvvkvvk................',
    '.......kllkkkkkkk.....kkkkkkkk..',
    '.......klkkggggg.kk..kkgvkkkkkk.',
    '.......kkzgggggggg.kkllvkkvlllk.',
    '......kkzgggggggggglklvvkvvlllk.',
    '......kkgggggggggggglkvkvvvlllk.',
    '.....ggggggggggggggggkkkvvgllkk.',
    '....kgggggggggggggggggkvvglllk..',
    '....kgggggggggggggggggkgllllk...',
    '...g.gggggggggggggggggkkllkk....',
    '..kggkggggggkggggggggggkkkk.....',
    '..kgggkggggkgggggggggggk........',
    '.klggggkkkkgggkggggggkgk........',
    '.kgggggggggggggkggggkggk........',
    '.kggggggggggggggkkkkgggk........',
    '.kgggggggggggggggggggggk........',
    '.klgggggggggggggggggggk.........',
    '.kzgggggggggggggggggggk.........',
    '..k.ggggggggggggggggggk.........',
    '..k.ggggggggggggggggglk.........',
    '...klgggggggggggggkggk..........',
    '....kkkggggggggGkkvGgk..........',
    '...kkvkkkkkkkkkkkvGgkk..........',
    '...klgvvvkkkkkvvvGggk...........',
    '...klggGvvvvvvvGggggk...........',
    '...klgggggggggggggggk...........',
    '..kkggggggggggggggggk...........',
    '..k.gggggggggggggGggkk..........',
    '..k.gggkkgggggggkGgggk..........',
    '.k.gggggkgggggggkGgggk..........',
    '.k.gggggkkggggggkGgggkk.........',
    'k.gggggggkgggggkkgggggk.........',
    'k.gggggggkkggggkGgggggkk........',
    '..ggggggggkggggkgggggggk........',
    'kkkkkkkkkkkkkkkkkkkkkk..........'
  ];

  // ---------------- the two pink blobs, from the artist's drawing ----------------
  var BLOBS = [
    '...........kkkkkkkk.......................',
    '.........kkrrrryyykk......................',
    '........krrrrrryywwyk.....................',
    '.......krrrrrrrryywwyk....kkkkkkk.........',
    '......krrrrrrrrrryyyyk.kkkrrryywwkk.......',
    '.....krrrrrrrrrrrryyykkrrrrrryywwwwkk.....',
    '....kkrrrrrrrrrrrryykkrrrrrrrryyywwwwkk...',
    '....krrrrrrrrrrrrrrkkrrrrrrrrrrryywwwwk...',
    '....krkkkkrrrrrrrrkkkrrrrrrrrrrrrywwwyk...',
    '...krkwwkkrrrrrrrrXkrrrrrrrrrrrrrywwwykk..',
    '...kkkwwekkrrrrrrrkkrrrrrrrkkrrrrrywyyyk..',
    '...kkeeeeekrrrrrrkkkkrrrrkkkkkrrrrryyyrk..',
    '...kkeeeeekrrrrrkkwwkkrrrkwwkkkrrrryyrrrk.',
    '...kkeeeeekrrrrrkkwwkkrrrkwweekrrrrrrrrrk.',
    '...kXXXeekrrrrrrkkeekkrrreeeeeerrrrrrrrrk.',
    '...kXXXXkrrrrrrrkeeeekrrreeeeeerrrrrrrrrk.',
    '...kXXXrrrrrrrkrkeeeekrrreeeeeerrrrrrrrrk.',
    '....krrrrrrkkkkrrkeekrrrrkeeeerrrrrrrrrrk.',
    '....krrrrrrrrrrrrkkkrrrrrrrkXXXrrrrrrrrrk.',
    '.....krrrrrrrrrrrrkrrrrrrrrXXXXXrrrrrrrrk.',
    '.....kkrrrrrrrrkkkkrrrrrrrrrXXXrrrrrrrrk..',
    '.....kQrrrrrrrkMMkkkrkrkrrrrrrrrrrrrrrkk..',
    '....kQQQrrrrrkMTTMkkkrkrrrrrrrrrrrrrrkk...',
    '...krkQQQrrrrMTMMTMkkrrrrrrrrrrrrrrrrk....',
    '..krrrkQQQrrrMTMMTMkrkrrrrrrrrrrrrrrk.....',
    '.kkrrrkkQQrrrkMTTMkkrkkkrrrrrrrrrrkk......',
    '.krrrrrkQQrrrrkMMYYrrkkrkkkkkkkkkkkkk.....',
    '.krrrrrkQQrrrrrkkYYrkkBkrrrrkkrrrrrkk.....',
    'kyrrrkrkQQrrrrrrkYYkkrkBkrrrrrrrrrrkkk....',
    'krrrkkrkQQrrrrrrkYYrrrrkBkrrrrrrrkkBBk....',
    'krrrkkrkQQrrrrrrkYYrrrrrkBkrrrrkkBBBBk....',
    '.krrkkkkQkrrrrrrkYYrrrrrrkBkrkkBBBBYBkk...',
    '.krrkkkQQrrrrrrrrYYkkkrrrrkkkkkkBBBYBBBk..',
    '.krkkkQQQrrrrrrrrrYkkrrrrrrrkkBBBBYBYBBB..',
    '..kkQQQkrrrrrrrrrrYYkkrrrrrrkkBBBBYBYBBBk.',
    '.....QkrrrrrrrrrrrYYXkrrrrrrrkBBBBYBYBBBB.',
    '.....krrrrrrrrrrrrYYXkrrrrrrrkYYYYYYYYYYYY',
    '......krrrrrrrrrrrrXXkrrrrrrrkBYYYBBBYBBYk',
    '......krrrrrrrrrrrrXXkkrrrrkkkBBBYBBBBYYBk',
    '.......krrrrrrrrrrrkXkkkkkkBBkBBBYYYBYYBBk',
    '........krrrrrrrrrkkkkkkkBBrrkBBBYBBYBYBkk',
    '.........kkrrrrrrkkrrrrrrrrrrkBBYBYYBYYYkk',
    '..........krrrrrrkkrrrrrrrrrrkBBYYBBBBBYk.',
    '..........kkrrkkrrkkrrrrrrrrrrBBYYBBBBBkk.',
    '...........kkrkkrrkkkrrrrrrrrrkBBBBBBBBk..',
    '............kkkkkk...kkkrrrkkkkkkkkkkkk...',
    '........................kkkk....kkkkk.....'
  ];

  // ---------------- frog on a skateboard, from the artist's drawing ----------------
  var FROG = [
    '....................kkkk..kkkk........',
    '...................kffffkkffffk.......',
    '..................kffkkffffkkffk......',
    '................kkfffkkffffkkfffk.....',
    '...............kfffffffffffffffffk....',
    '..............kffxxxfkffffkfxxxfk.....',
    '..............kfffxxffkkkkffxxffk.....',
    '..............kfffffffffffffffffk.....',
    '..............kffffffffffffffffk......',
    '...llllll....kkfffffkkkkfffffkkkk.....',
    '...........kkwkkfffffffkfffffkwwwkkk..',
    '..........kwwwwkkfffffkkfffffkwwwwwwk.',
    'llllllll.lkwwwwwwkkkkfkkffkkkkwwwwwwwk',
    '.........kwwwwwwwwwwkkkkkkkkkwwwwwwwwk',
    '.........kkwwwwwwwwwwwwwwkwwwwwwwwwwwk',
    '..lllllll.kwwkkkkkkkkkkkkkkkkkkkkkkkk.',
    '...........kkkkkkkkkkk......kkkkkkk...',
    '...........kkwkk...............kkwk...',
    '............kkk.................kkk...'
  ];
  var FROG_SPIN = [
    '....................kkkk..kkkk........',
    '...................kffffkkffffk.......',
    '..................kffkkffffkkffk......',
    '................kkfffkkffffkkfffk.....',
    '...............kfffffffffffffffffk....',
    '..............kffxxxfkffffkfxxxfk.....',
    '..............kfffxxffkkkkffxxffk.....',
    '..............kfffffffffffffffffk.....',
    '..............kffffffffffffffffk......',
    '...llllll....kkfffffkkkkfffffkkkk.....',
    '...........kkwkkfffffffkfffffkwwwkkk..',
    '..........kwwwwkkfffffkkfffffkwwwwwwk.',
    'llllllll.lkwwwwwwkkkkfkkffkkkkwwwwwwwk',
    '.........kwwwwwwwwwwkkkkkkkkkwwwwwwwwk',
    '.........kkwwwwwwwwwwwwwwkwwwwwwwwwwwk',
    '..lllllll.kwwkkkkkkkkkkkkkkkkkkkkkkkk.',
    '...........kkkkkkkkkkk......kkkkkkk...',
    '...........kwkkk...............kwkk...',
    '............kkk.................kkk...'
  ];

  // ---------------- together ----------------
  // Standing hug, eyes closed: her head rests against him, arms around each other.
  function hug() {
    function shut(head, blink) { return head.slice(0, 8).concat(blink, head.slice(11)); }
    var hisArm = ['........cCCC', '....cCCCCCc.', '.bbCCCCcc...', '.ab.........'];
    var herArm = ['pP..........', '.pPPPp......', '...PPppppss.', '.........ts.'];
    return bake(stack(36, 34, [
      [HIM_LEGS.stand, 15, 26], [HIM_BODY, 15, 16],
      [shut(HIM_HEAD, HIM_BLINK), 15, 0],
      [HER_HAIR, 1, 16], [HER_LEGS.stand, 4, 26], [HER_BODY, 4, 17],
      [shut(HER_HEAD, HER_BLINK), 2, 5],
      [hisArm, 6, 21], [herArm, 15, 22]
    ]));
  }
  // Side by side under one blanket. lean: her head comes to rest on his shoulder.
  function blanket(lean, asleep) {
    function face(head, blink) { return asleep ? head.slice(0, 8).concat(blink, head.slice(11)) : head; }
    var W = 44, rows = [], y, x;
    for (y = 0; y < 17; y++) {
      var inset = y < 6 ? 6 - y : 0, row = '';
      for (x = 0; x < W; x++) {
        if (x < inset || x >= W - inset) row += '.';
        else if (y === 0 || y === 16) row += 'P';
        else if (x === 22 && y > 3) row += 'm';                       // fold
        else row += (x % 9 === 4 || y % 6 === 3) ? 'x' : 'm';          // check pattern
      }
      rows.push(row);
    }
    var hx = lean ? 7 : 2, hy = lean ? 3 : 0;
    return bake(stack(W, 33, [
      [HER_HAIR, hx, 12 + hy],
      [face(HIM_HEAD, HIM_BLINK), 22, 0],
      [rows, 0, 14],
      [face(HER_HEAD, HER_BLINK), hx, 1 + hy],
      [['cccc...cccc', 'ccccc..ccccc'], 8, 31], [['dddd...dddd', 'ddddd..ddddd'], 26, 31]
    ]));
  }

  // Walking side by side, holding hands: her on the left, him on the right.
  // The inner arm of each body is taken off and redrawn so the hands meet.
  var pairs = {};
  function pair(step, bob, herShut, himShut) {
    var key = step + bob + (herShut ? 'h' : '') + (himShut ? 'm' : '');
    if (pairs[key]) return pairs[key];
    var DX = 20;
    function face(head, blink, shut) { return shut ? head.slice(0, 8).concat(blink, head.slice(11)) : head; }
    var herBody = HER_BODY.map(function (r, i) { return i >= 6 ? r.slice(0, 14) : r; });
    var himBody = HIM_BODY.map(function (r, i) { return i >= 5 ? '....' + r.slice(4) : r; });
    var herArm = ['ts.....', '.tts...', '...rts.', '.....tt', '.....s.'], himArm = ['.....cC', '...cCC.', '.cCc...', '.ab....', '.Aa....'];
    var parts = [[HER_HAIR, 0, 13 + bob]];
    if (bob < 0) parts.push([HER_LEGS[step].slice(0, 1), 1, 24], [HIM_LEGS[step].slice(0, 1), 1 + DX, 24]);
    parts.push(
      [HER_LEGS[step], 1, 25], [HIM_LEGS[step], 1 + DX, 25],
      [herBody, 1, 15 + bob], [himBody, 1 + DX, 15 + bob],
      [face(HER_HEAD, HER_BLINK, herShut), 0, 1 + bob], [face(HIM_HEAD, HIM_BLINK, himShut), DX, 1 + bob],
      [herArm, 14, 20 + bob], [himArm, 19, 20 + bob]
    );
    return (pairs[key] = bake(stack(20 + DX, 33, parts)));
  }
  // dist drives the step cycle; x = the point between them.
  G.drawPair = function (ctx, x, y, walking, dist) {
    var n = Math.floor((dist || 0) / 6) & 3;
    var step = walking ? ['a', 'b', 'c', 'b'][n] : 'stand';
    var bob = walking ? (n % 2 ? -1 : 0) : ((G.time % 2.8) < 1.4 ? 0 : 1);
    G.put(ctx, pair(step, bob, blinking(0), blinking(1.9)), x, y, 1);
  };

  var cache = null;
  G.sprites = function () {
    if (cache) return cache;
    cache = {
      her: person(HER_HEAD, HER_BLINK, HER_HAIR, HER_BODY, HER_LEGS, HER_SIT),
      him: person(HIM_HEAD, HIM_BLINK, null, HIM_BODY, HIM_LEGS, HIM_SIT),
      // These drawings carry their own ink lines, so no outline is added.
      pet: { stand: bake(PET, false), blink: bake(PET_SHUT, false) },
      hug: hug(),
      apart: blanket(false, false),
      lean: blanket(true, true),
      blobs: bake(BLOBS, false),
      frog: [bake(FROG, false), bake(FROG_SPIN, false)]
    };
    return cache;
  };

  // x = middle of the sprite, y = the ground line it stands on.
  G.put = function (ctx, sprite, x, y, face) {
    ctx.drawImage(face < 0 ? sprite.left : sprite.right, Math.round(x - sprite.w / 2), Math.round(y - sprite.h + 1));
  };

  function blinking(seed) { return (G.time + seed) % 3.7 < 0.13; }

  // who = 'her' | 'him'; pose = 'stand' | 'walk' | 'sit'. dist drives the step cycle.
  G.drawPerson = function (ctx, who, x, y, face, pose, dist) {
    var set = G.sprites()[who], seed = who === 'her' ? 0 : 1.9;
    var spr;
    if (pose === 'walk') spr = set.walk[Math.floor((dist || 0) / 6) & 3];
    else if (pose === 'sit') spr = blinking(seed) ? set.sitBlink : ((G.time + seed) % 3.2 < 1.7 ? set.sit : set.sitBreathe);
    else spr = blinking(seed) ? set.blink : ((G.time + seed) % 2.8 < 1.4 ? set.stand : set.breathe);
    G.put(ctx, spr, x, y, face);
  };

  // The creature trails its person with a small delay and hops to catch up.
  var DELAY = 0.45, GAP = 29;
  G.follower = function (x) {
    var past = [], clock = 0, pet = { x: x - GAP, face: 1, hop: 0, moving: false };
    pet.update = function (dt, leadX, leadFace) {
      clock += dt;
      past.push({ t: clock, x: leadX, face: leadFace });
      while (past.length > 1 && past[1].t <= clock - DELAY) past.shift();
      var was = past[0], want = was.x - was.face * GAP, d = want - pet.x;
      var move = Math.max(-46 * dt, Math.min(46 * dt, d * Math.min(1, dt * 6)));
      pet.moving = Math.abs(d) > 1;
      if (pet.moving) { pet.x += move; pet.face = d > 0 ? 1 : -1; } else pet.face = was.face;
      // Finish the hop in progress so it never snaps back to the ground.
      if (pet.moving || pet.hop % Math.PI > 0.25) pet.hop = pet.hop + dt * 11; else pet.hop = 0;
    };
    pet.draw = function (ctx, cam, y) {
      var s = G.sprites().pet, up = Math.round(Math.abs(Math.sin(pet.hop)) * 4);
      var spr = blinking(0.8) ? s.blink : s.stand;
      G.put(ctx, spr, pet.x - cam, y - up, pet.face);
    };
    return pet;
  };

  // The two blobs: they appear once. They hop in from the side, land with a
  // bump, then nuzzle while little hearts drift up.
  var WALK = 2.6;
  G.drawBlobs = function (ctx, x, y, age) {
    if (age <= 0) return;
    var s = G.sprites().blobs, k = Math.min(1, age / WALK);
    var px = x + Math.round((1 - k) * 55);
    var up = k < 1 ? Math.round(Math.abs(Math.sin(k * Math.PI * 4)) * 9) : 0;
    var lean = k < 1 ? (up > 4 ? -1 : 0) : Math.round(Math.sin((age - WALK) * 2.6) * 1.4);
    var img = s.right, w = s.w, h = s.h, cut = Math.floor(h * 0.55);
    var left = Math.round(px - w / 2), top = Math.round(y - h + 1 - up);
    ctx.drawImage(img, 0, 0, w, cut, left + lean, top, w, cut);
    ctx.drawImage(img, 0, cut, w, h - cut, left, top + cut, w, h - cut);
    if (k < 1) return;
    for (var i = 0; i < 3; i++) {
      var t = ((age - WALK) * 0.45 + i / 3) % 1;
      var hx = Math.round(px - 10 + i * 10 + Math.sin(t * 6 + i) * 3), hy = Math.round(top + 4 - t * 26);
      ctx.fillStyle = t < 0.6 ? '#f7a8b8' : '#cf8fa9';
      ctx.fillRect(hx - 2, hy, 2, 2); ctx.fillRect(hx + 1, hy, 2, 2);
      ctx.fillRect(hx - 2, hy + 1, 5, 2); ctx.fillRect(hx - 1, hy + 3, 3, 1); ctx.fillRect(hx, hy + 4, 1, 1);
    }
  };

  G.drawFrog = function (ctx, x, y, face) {
    var spin = Math.floor(G.time * 12) & 1;
    G.put(ctx, G.sprites().frog[spin], x, y - (Math.sin(G.time * 9) > 0.7 ? 1 : 0), face);
  };
})();

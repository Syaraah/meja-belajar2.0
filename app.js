document.getElementById('menu').addEventListener('click', e => {
  const b = e.target.closest('[data-p]');
  if (b) page(+b.getAttribute('data-p'));
});

document.getElementById('modes').addEventListener('click', e => {
  const b = e.target.closest('[data-m]');
  if (b) mode(+b.getAttribute('data-m'));
});

document.getElementById('tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-w]');
  if (b) show(+b.getAttribute('data-w'));
});

const $ = id => document.getElementById(id);

const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch (e) {
    return d;
  }
};

const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};

const W = [
  [
    "Tambahkan judul materi",
    ["Tambah tugas/materi"]
  ],
  [
    "Tambahkan judul materi",
    ["Tambah tugas/materi"]
  ],
  [
    "Tambahkan judul materi",
    ["Tambah tugas/materi"]
  ],
  [
    "Tambahkan judul materi",
    ["Tambah tugas/materi"]
  ]
];

let done = load('done', {});
let cur = load('week', 0);
const savedWeeks = load('weeks', null);
const savedTemplateVersion = load('weekTemplateVersion', 0);

if (Array.isArray(savedWeeks) && savedWeeks.length == W.length) {
  const migratedWeeks = savedWeeks.map((week, i) => {
    if (
      !Array.isArray(week) ||
      typeof week[0] != 'string' ||
      !Array.isArray(week[1])
    ) {
      return W[i];
    }

    return [week[0], week[1].filter(task => typeof task == 'string')];
  });
  W.splice(0, W.length, ...migratedWeeks);
} else if (savedTemplateVersion < 1) {
  done = {};
  save('done', done);
}

save('weekTemplateVersion', 1);

function progress() {
  const total = W.reduce((a, w) => a + w[1].length, 0);
  const n = Object.values(done).filter(Boolean).length;
  const p = total ? Math.round(n / total * 100) : 0;

  $('fill').style.width = p + '%';
  $('face').textContent = p == 100
    ? '=^★ω★^='
    : p >= 50
      ? '=^˘ᵕ˘^='
      : '=^･ω･^=';
  $('msg').textContent =
    `${n} dari ${total} topik selesai (${p}%). ` +
    (p == 100
      ? 'Hebat, semua tuntas! 🎉'
      : p
        ? 'Lanjut pelan-pelan, ya 🐾'
        : 'Yuk, centang topik pertamamu 🐾');
}

let edit = false;

const esc = t => String(t).replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

function store() {
  try {
    localStorage.setItem('weeks', JSON.stringify(W));
    localStorage.setItem('done', JSON.stringify(done));
  } catch (e) {
    $('msg').textContent = 'Browser ini tidak bisa menyimpan perubahan.';
  }
}

function show(i) {
  cur = i;
  save('week', i);

  $('tabs').innerHTML = W.map((w, j) =>
    `<button aria-pressed="${i == j}" data-w="${j}">Mgg ${j + 1}</button>`
  ).join('');

  const [t, list] = W[i];
  const field = (k, v, l) =>
    `<input type="text" data-f="${k}" value="${esc(v)}" aria-label="${l}">`;

  $('week').innerHTML = (
    edit
      ? `<p>Judul minggu ${field('t', t, 'Judul minggu')}</p>` +
        list.map((x, j) =>
          `<div class="s4">${field(j, x, 'Tugas ' + (j + 1))}<button data-del="${j}" aria-label="Hapus tugas">🗑️</button></div>`
        ).join('') +
        '<div class="row"><button data-add>➕ Tambah tugas</button></div>'
      : `<h2 class="s5">${esc(t)}</h2>` +
        list.map((x, j) =>
          `<label><input type="checkbox" data-k="${i}-${j}" ${done[i + '-' + j] ? 'checked' : ''}><span>${esc(x)}</span></label>`
        ).join('')
  ) + `<div class="row"><button data-edit>${edit ? '✅ Selesai' : '✏️ Edit tugas'}</button></div>`;
}

$('week').onchange = e => {
  const { k, f } = e.target.dataset;
  const v = e.target.value.trim();

  if (k) {
    done[k] = e.target.checked;
    save('done', done);
  } else if (f) {
    if (f == 't') W[cur][0] = v;
    else W[cur][1][f] = v || 'Tugas tanpa nama';
    store();
  }

  progress();
};

$('week').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;

  const d = b.dataset;
  const list = W[cur][1];

  if ('edit' in d) {
    edit = !edit;
  } else if ('add' in d) {
    list.push('Tugas baru');
    store();
  } else if ('del' in d) {
    if (b.textContent != 'Yakin?') {
      b.textContent = 'Yakin?';
      return;
    }

    const flags = list.map((x, j) => done[cur + '-' + j]);
    flags.push(false);
    flags.splice(+d.del, 1);
    list.splice(+d.del, 1);
    flags.forEach((v, j) => done[cur + '-' + j] = !!v);
    store();
  }

  show(cur);
  progress();
};

const M = [
  ["Review", 15, "Buka catatan atau flashcard istilah teknis dan standar keamanan."],
  ["Pendalaman", 45, "Dalami 1 subtopik, lalu buat ringkasan 1 halaman (diagram alir atau tabel)."],
  ["Latihan", 30, "Kerjakan soal 15–30 menit dan catat alasan jawaban yang salah."]
];

let m = 0;
let left = 900;
let end = 0;
let timer;

const paint = () => {
  $('time').textContent =
    String(Math.floor(left / 60)).padStart(2, '0') + ':' +
    String(left % 60).padStart(2, '0');
};

function stop() {
  clearInterval(timer);
  timer = null;
  $('go').textContent = left ? 'Lanjut' : 'Mulai';
  music(false);
}

function mode(i) {
  m = i;
  left = M[i][1] * 60;
  stop();
  $('go').textContent = 'Mulai';
  paint();
  $('task').textContent = M[i][2];
  $('modes').innerHTML = M.map((x, j) =>
    `<button aria-pressed="${i == j}" data-m="${j}">${x[0]} ${x[1]}′</button>`
  ).join('');
}

$('go').onclick = () => {
  if (timer) {
    stop();
    return;
  }

  if (!left) left = M[m][1] * 60;
  end = Date.now() + left * 1000;
  $('go').textContent = 'Jeda';
  music(true);

  timer = setInterval(() => {
    left = Math.max(0, Math.round((end - Date.now()) / 1000));
    paint();

    if (!left) {
      stop();
      chime();
      $('task').textContent = 'Waktu habis, kerja bagus! 🎀';
    }
  }, 250);
};

$('reset').onclick = () => mode(m);

function drillInfo() {
  const d = load('drill', 0);
  if (!d) {
    $('last').textContent = 'Belum ada catatan drill.';
    return;
  }

  const h = Math.round((new Date().setHours(0, 0, 0, 0) - d) / 864e5);
  $('last').textContent = h <= 0
    ? 'Drill terakhir: hari ini ✨'
    : `Drill terakhir: ${h} hari lalu` + (h >= 2 ? ', saatnya latihan lagi!' : '');
}

$('drill').onclick = () => {
  save('drill', new Date().setHours(0, 0, 0, 0));
  drillInfo();
};

$('reg').value = load('reg', '');
$('reg').oninput = e => save('reg', e.target.value);

let ac;
let master;
let loop;
let wantMusic = true;
let step = 0;

function tone(f, t, d, g) {
  const o = ac.createOscillator();
  const e = ac.createGain();

  o.frequency.value = f;
  e.gain.setValueAtTime(0, t);
  e.gain.linearRampToValueAtTime(g, t + d * 0.3);
  e.gain.linearRampToValueAtTime(0, t + d);
  o.connect(e);
  e.connect(master);
  o.start(t);
  o.stop(t + d);
}

function audio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.connect(ac.destination);
    }

    ac.resume();
    master.gain.value = $('vol').value / 100;
    return true;
  } catch (e) {
    return false;
  }
}

function bar() {
  const t = ac.currentTime + 0.05;
  const C = [
    [130.8, 196, 329.6],
    [110, 164.8, 261.6],
    [87.3, 174.6, 220],
    [98, 146.8, 246.9]
  ][step++ % 4];
  C.forEach(f => tone(f, t, 5, 0.07));

  const N = [523.3, 587.3, 659.3, 784, 880];
  for (let i = 0; i < 3; i++) {
    tone(N[Math.random() * 5 | 0], t + i * 1.3 + Math.random() * 0.4, 1.8, 0.05);
  }
}

function music(on) {
  clearInterval(loop);
  loop = null;
  document.body.classList.remove('playing');
  if (ac) master.gain.value = 0;

  if (on && wantMusic && audio()) {
    document.body.classList.add('playing');
    bar();
    loop = setInterval(bar, 4500);
  }
}

function chime() {
  if (audio()) {
    [659.3, 784, 1046.5].forEach((f, i) =>
      tone(f, ac.currentTime + i * 0.25, 1, 0.2)
    );
  }
}

$('mus').onclick = () => {
  wantMusic = !wantMusic;
  $('mus').setAttribute('aria-pressed', wantMusic);
  $('mus').textContent = '🎵 Musik ' + (wantMusic ? 'nyala' : 'mati');
  music(wantMusic && !!timer);
};

$('vol').oninput = () => {
  if (ac && loop) master.gain.value = $('vol').value / 100;
};

function sub(v) {
  ['quiz', 'rem', 'notes'].forEach((id, j) => $(id).hidden = j != v);
  ['tq', 'tr', 'tn'].forEach((id, j) =>
    $(id).setAttribute('aria-pressed', j == v)
  );
}

$('tq').onclick = () => sub(0);
$('tr').onclick = () => sub(1);
$('tn').onclick = () => sub(2);

let R = load('rem', { every: '2', at: '19:00' });

function link() {
  const d = new Date();
  const z = n => String(n).padStart(2, '0');
  const day = d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate());
  const [h, mi] = R.at.split(':');
  const end = mi < 45
    ? h + z(+mi + 15)
    : z(Math.min(+h + 1, 23)) + '59';

  $('gcal').href =
    'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
    encodeURIComponent('Mini-drill SKD TWK & TKP') +
    `&dates=${day}T${h}${mi}00/${day}T${end}00&recur=` +
    encodeURIComponent('RRULE:FREQ=DAILY;INTERVAL=' + R.every);
}

function check() {
  const last = load('drill', 0);
  const n = new Date();
  const now = String(n.getHours()).padStart(2, '0') + ':' +
    String(n.getMinutes()).padStart(2, '0');
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - last) / 864e5);

  $('alarm').hidden = !(now >= R.at && (!last || days >= +R.every));
}

$('every').value = R.every;
$('at').value = R.at;
$('every').onchange = $('at').onchange = () => {
  R = {
    every: $('every').value,
    at: $('at').value || '19:00'
  };
  save('rem', R);
  link();
  check();
};

$('doit').onclick = () => {
  page(2);
  sub(0);
};

$('drill').addEventListener('click', () => setTimeout(check));

const F = [
  ["Port HTTPS?", "443"],
  ["Port HTTP?", "80"],
  ["Port SSH?", "22"],
  ["Port DNS?", "53 (UDP/TCP)", ["53 UDP TCP", "53 TCP UDP"]],
  ["Port SMTP?", "25"],
  ["Port DHCP?", "67 (server) dan 68 (klien), UDP", ["67 dan 68 UDP", "67 server dan 68 klien UDP"]],
  ["Port RDP?", "3389"],
  ["Fungsi VLAN?", "Memisahkan jaringan secara logis"],
  ["CIA triad?", "Confidentiality, Integrity, Availability"],
  ["Kepanjangan DRP?", "Disaster Recovery Plan"]
];

const CPNS_F = [
  ["Musyawarah untuk mencapai mufakat mencerminkan sila ke…", "Sila keempat."],
  ["Lembaga yang memeriksa pengelolaan dan tanggung jawab keuangan negara?", "Badan Pemeriksa Keuangan (BPK)."],
  ["Kapan Sumpah Pemuda diikrarkan?", "28 Oktober 1928."],
  ["Apa sikap terbaik saat aplikasi kantor terganggu menjelang tenggat?", "Menelusuri penyebab, mengabari pengguna, dan menyiapkan solusi sementara."],
  ["Apa yang dilakukan saat rekan meminta meminjam akun Anda?", "Menolak dengan sopan dan membantunya mengurus akses resmi."]
];

const savedStudyCards = load('studyCards', []);
let customCards = Array.isArray(savedStudyCards)
  ? savedStudyCards.filter(item =>
    item && typeof item.front == 'string' && typeof item.back == 'string'
  )
  : [];

let studyTrack = load('studyTrack', 'cpns');
if (!['cpns', 'it', 'custom'].includes(studyTrack)) studyTrack = 'cpns';

function activeFlashcards() {
  if (studyTrack == 'cpns') return CPNS_F;
  if (studyTrack == 'it') return F;
  return customCards.map(item => [item.front, item.back]);
}

let deck = [...activeFlashcards().keys()];
let back = false;

function card() {
  const flashcards = activeFlashcards();

  if (!flashcards.length) {
    $('flip').textContent = 'Belum ada kartu hafalan.';
    $('count').textContent = 'Tambahkan materi sendiri di bawah ini untuk mulai belajar.';
    return;
  }

  $('flip').textContent = deck.length
    ? flashcards[deck[0]][back ? 1 : 0]
    : 'Semua kartu sudah hafal! 🎉';
  $('count').textContent = deck.length
    ? `Ketuk kartu untuk membalik. Sisa ${deck.length} kartu.`
    : 'Tekan "Ulangi nanti" untuk mulai lagi.';
}

$('flip').onclick = () => {
  back = !back;
  card();
};

$('got').onclick = () => {
  if (deck.length) {
    deck.shift();
    pop($('got'), '⭐');
  }
  back = false;
  card();
};

$('again2').onclick = () => {
  if (deck.length) deck.push(deck.shift());
  else deck = [...activeFlashcards().keys()];
  back = false;
  card();
};

let notes = load('notes', []);
let editing = null;

function keep(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    return false;
  }
}

function renderCustomMaterials() {
  const list = $('custom-material-list');
  list.replaceChildren();

  if (!customCards.length) {
    const empty = document.createElement('p');
    empty.className = 'center';
    empty.textContent = 'Belum ada materi. Tambahkan pertanyaan dan jawaban di atas.';
    list.append(empty);
    return;
  }

  customCards.forEach((item, index) => {
    const entry = document.createElement('div');
    const front = document.createElement('p');
    const back = document.createElement('p');
    const remove = document.createElement('button');

    entry.className = 'note custom-material-item';
    front.textContent = item.front;
    back.textContent = item.back;
    remove.type = 'button';
    remove.textContent = 'Hapus';
    remove.onclick = () => {
      if (remove.dataset.confirm != 'true') {
        remove.dataset.confirm = 'true';
        remove.textContent = 'Yakin hapus?';
        return;
      }

      const nextCards = customCards.filter((card, i) => i != index);
      if (!keep('studyCards', nextCards)) {
        $('material-status').textContent = 'Browser ini tidak bisa menyimpan perubahan.';
        return;
      }

      customCards = nextCards;
      resetStudyState();
      renderCustomMaterials();
      $('material-status').textContent = 'Materi dihapus.';
    };

    entry.append(front, back, remove);
    list.append(entry);
  });
}

function list() {
  $('nl').replaceChildren(...notes.map((n, i) => {
    const d = document.createElement('details');
    const h = document.createElement('summary');
    const p = document.createElement('p');
    const r = document.createElement('div');
    const e = document.createElement('button');
    const x = document.createElement('button');

    d.className = 'note';
    d.style.marginTop = '8px';
    h.textContent = n.t;
    p.textContent = n.b;
    p.style.whiteSpace = 'pre-wrap';
    r.className = 'row';
    e.textContent = 'Ubah';
    x.textContent = 'Hapus';

    e.onclick = () => {
      editing = n;
      $('nt').value = n.t;
      $('nb').value = n.b;
      draft();
      $('nb').focus();
    };

    x.onclick = () => {
      if (x.textContent == 'Hapus') {
        x.textContent = 'Yakin hapus?';
        return;
      }
      notes.splice(i, 1);
      if (editing == n) editing = null;
      keep('notes', notes);
      list();
    };

    r.append(e, x);
    d.append(h, p, r);
    return d;
  }));
}

function draft() {
  keep('draft', [$('nt').value, $('nb').value]);
}

[$('nt').value, $('nb').value] = load('draft', ['', '']);
$('nt').oninput = $('nb').oninput = draft;

$('ns').onclick = () => {
  const t = $('nt').value.trim();
  const b = $('nb').value.trim();
  if (!t && !b) {
    $('nm').textContent = 'Isi judul atau catatan dulu.';
    return;
  }

  const n = { t: t || 'Tanpa judul', b };
  const i = notes.indexOf(editing);
  if (i < 0) notes.unshift(n);
  else notes[i] = n;
  editing = null;

  const ok = keep('notes', notes);
  $('nm').textContent = ok
    ? 'Catatan tersimpan ✨'
    : 'Browser ini tidak bisa menyimpan. Salin catatanmu dulu.';

  if (ok) {
    $('nt').value = $('nb').value = '';
    draft();
    pop($('ns'), '📌');
  }
  list();
};

const head = load('head', '');
if (head) $('sub').textContent = head;
$('sub').style.touchAction = 'manipulation';
$('sub').tabIndex = 0;
$('sub').title = 'Klik dua kali untuk mengubah';

function editHead() {
  const p = $('sub');
  p.contentEditable = true;
  p.style.outline = '2px dashed var(--line)';
  p.focus();
}

$('sub').ondblclick = editHead;
$('sub').onkeydown = e => {
  if ($('sub').contentEditable != 'true' && e.key == 'Enter') {
    e.preventDefault();
    editHead();
  } else if (e.key == 'Escape') {
    $('sub').blur();
  }
};

$('sub').onblur = () => {
  const p = $('sub');
  if (p.contentEditable != 'true') return;

  p.contentEditable = false;
  p.style.outline = '';
  if (!keep('head', p.innerText.trim())) {
    $('msg').textContent = 'Browser ini tidak bisa menyimpan perubahan.';
  }
  if (!p.innerText.trim()) p.textContent = 'Tulis targetmu di sini 🌸';
};

list();

function theme(mode) {
  const button = $('theme');
  const next = {
    light: ['🌙', 'Aktifkan tema gelap'],
    dark: ['◐', 'Aktifkan tema hitam putih'],
    bw: ['☀️', 'Aktifkan tema terang']
  }[mode];

  document.documentElement.dataset.theme = mode;
  button.textContent = next[0];
  button.setAttribute('aria-label', next[1]);
  button.title = next[1];
}

$('theme').onclick = () => {
  const modes = ['light', 'dark', 'bw'];
  const current = document.documentElement.dataset.theme;
  const next = modes[(modes.indexOf(current) + 1) % modes.length];
  theme(next);
  save('theme', next);
};

const savedTheme = load('theme', null);
theme(['light', 'dark', 'bw'].includes(savedTheme)
  ? savedTheme
  : load('dark', false) ? 'dark' : 'light');
card();
link();
setInterval(check, 30000);
setTimeout(check);

const pop = (el, c) => {
  const b = el.getBoundingClientRect();
  const d = document.createElement('span');

  d.className = 'pop';
  d.textContent = c;
  d.style.left = b.left + b.width / 2 + 'px';
  d.style.top = b.top + 'px';
  document.body.append(d);
  setTimeout(() => d.remove(), 1000);
};

$('cat').onclick = () => {
  pop($('cat'), '💗');
  $('msg').textContent = [
    'Purr... semangat, ya!',
    'Satu topik lagi, yuk!',
    'Jangan lupa minum air 🥤'
  ][Math.random() * 3 | 0];
};

$('week').addEventListener('change', e => {
  if (e.target.checked) pop(e.target, '🎉');
});

function page(i) {
  document.querySelectorAll('.page').forEach((x, j) => x.hidden = i != j);
  $('menu').innerHTML = ['🗺️ Tugas', '⏰ Sesi', '🎯 Drill', '🃏 Kartu', '📮 Info']
    .map((x, j) => `<button aria-pressed="${i == j}" data-p="${j}">${x}</button>`)
    .join('');
}

const Q = [
  [
    "TWK: Musyawarah untuk mencapai mufakat mencerminkan sila ke…",
    ["Dua", "Tiga", "Empat", "Lima"],
    2,
    "Sila keempat menekankan permusyawaratan/perwakilan."
  ],
  [
    "TWK: Lembaga yang memeriksa pengelolaan dan tanggung jawab keuangan negara adalah…",
    ["BPK", "BPKP", "KPK", "Mahkamah Agung"],
    0,
    "Diatur dalam Pasal 23E UUD 1945."
  ],
  [
    "TWK: Sumpah Pemuda diikrarkan pada…",
    ["20 Mei 1908", "28 Oktober 1928", "1 Juni 1945", "18 Agustus 1945"],
    1,
    "Hasil Kongres Pemuda II."
  ],
  [
    "TKP: Aplikasi kantor terganggu menjelang tenggat laporan. Sikap terbaik?",
    [
      "Menunggu atasan memberi perintah",
      "Melapor lalu pulang",
      "Menelusuri penyebab, mengabari pengguna, dan menyiapkan solusi sementara",
      "Menyalahkan vendor"
    ],
    2,
    "Proaktif, komunikatif, dan berorientasi pelayanan."
  ],
  [
    "TKP: Rekan meminta meminjam akun Anda agar pekerjaannya cepat selesai. Anda…",
    [
      "Meminjamkan sebentar",
      "Menolak dengan sopan dan membantunya mengurus akses resmi",
      "Mengabaikannya",
      "Mengetikkan kata sandi lalu mengawasinya"
    ],
    1,
    "Menjaga integritas dan keamanan sambil tetap membantu."
  ]
];

let q = 0;
let score = 0;
let recallQuizCards = [];
let recallQuizIndex = 0;
let recallQuizScore = 0;
let recallAnswerShown = false;
let recallTypedAnswer = '';
let recallChecked = false;
let recallIsCorrect = false;

function resetStudyState() {
  deck = [...activeFlashcards().keys()];
  back = false;
  q = 0;
  score = 0;
  recallQuizCards = activeFlashcards().map(item => [...item]);
  recallQuizIndex = 0;
  recallQuizScore = 0;
  recallAnswerShown = false;
  recallTypedAnswer = '';
  recallChecked = false;
  recallIsCorrect = false;
  card();
  quiz();
}

function normalizeAnswer(value) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function typedAnswerQuiz(answer, acceptedAnswers) {
  const box = $('quiz');

  if (recallChecked) {
    const feedback = document.createElement('p');
    const next = document.createElement('button');
    feedback.className = recallIsCorrect ? 'note' : 'note recall-wrong';
    feedback.textContent = recallIsCorrect
      ? `Benar! Jawaban: ${answer}`
      : `Belum tepat. Jawaban yang benar: ${answer}`;
    next.textContent = 'Lanjut';
    next.onclick = () => {
      recallQuizIndex++;
      recallTypedAnswer = '';
      recallChecked = false;
      recallIsCorrect = false;
      quiz();
    };
    box.append(feedback, next);
    return;
  }

  const input = document.createElement('input');
  const status = document.createElement('p');
  const check = document.createElement('button');

  input.type = 'text';
  input.setAttribute('aria-label', 'Jawaban Anda');
  input.placeholder = 'Ketik jawabanmu di sini';
  input.value = recallTypedAnswer;
  status.className = 'center';
  status.setAttribute('aria-live', 'polite');
  check.textContent = 'Periksa jawaban';
  check.onclick = () => {
    const userAnswer = input.value.trim();
    if (!userAnswer) {
      status.textContent = 'Tulis jawaban terlebih dahulu.';
      input.focus();
      return;
    }

    recallTypedAnswer = userAnswer;
    const accepted = [answer, ...acceptedAnswers]
      .map(normalizeAnswer);
    recallIsCorrect = accepted.includes(normalizeAnswer(userAnswer));
    if (recallIsCorrect) recallQuizScore++;
    recallChecked = true;
    quiz();
  };

  box.append(input, check, status);
  input.addEventListener('keydown', event => {
    if (event.key == 'Enter') check.click();
  });
}

function recallQuiz() {
  const box = $('quiz');

  if (!recallQuizCards.length) {
    box.textContent = 'Belum ada materi untuk kuis. Tambahkan kartu di halaman Kartu Hafalan.';
    return;
  }

  if (recallQuizIndex == recallQuizCards.length) {
    box.innerHTML =
      `<p class="note center">Skor kamu ${recallQuizScore} dari ${recallQuizCards.length} 🏆</p>` +
      '<div class="row"><button id="again">Main lagi</button></div>';
    $('again').onclick = () => {
      recallQuizIndex = 0;
      recallQuizScore = 0;
      recallAnswerShown = false;
      recallTypedAnswer = '';
      recallChecked = false;
      recallIsCorrect = false;
      quiz();
    };
    return;
  }

  const [question, answer, acceptedAnswers = []] = recallQuizCards[recallQuizIndex];
  box.replaceChildren();

  const prompt = document.createElement('p');
  const number = document.createElement('b');
  number.textContent = `Soal ${recallQuizIndex + 1}/${recallQuizCards.length}. `;
  prompt.append(number, document.createTextNode(question));
  box.append(prompt);

  if (studyTrack == 'it') {
    typedAnswerQuiz(answer, acceptedAnswers);
    return;
  }

  if (!recallAnswerShown) {
    const row = document.createElement('div');
    const reveal = document.createElement('button');
    row.className = 'row';
    reveal.textContent = 'Tampilkan jawaban';
    reveal.onclick = () => {
      recallAnswerShown = true;
      quiz();
    };
    row.append(reveal);
    box.append(row);
    return;
  }

  const answerText = document.createElement('p');
  const row = document.createElement('div');
  const remembered = document.createElement('button');
  const review = document.createElement('button');

  answerText.className = 'note';
  answerText.textContent = answer;
  row.className = 'row';
  remembered.textContent = 'Saya ingat';
  review.textContent = 'Perlu diulang';
  remembered.onclick = () => {
    recallQuizScore++;
    recallQuizIndex++;
    recallAnswerShown = false;
    quiz();
  };
  review.onclick = () => {
    recallQuizIndex++;
    recallAnswerShown = false;
    quiz();
  };
  row.append(remembered, review);
  box.append(answerText, row);
}

function quiz() {
  if (studyTrack != 'cpns') {
    recallQuiz();
    return;
  }

  const box = $('quiz');

  if (q == Q.length) {
    box.innerHTML =
      `<p class="note center">Skor kamu ${score} dari ${Q.length} 🏆</p>` +
      '<div class="row"><button id="again">Main lagi</button></div>';
    $('drill').click();
    $('again').onclick = () => {
      q = score = 0;
      quiz();
    };
    return;
  }

  const [t, o, a, why] = Q[q];
  box.innerHTML =
    `<p><b>Soal ${q + 1}/${Q.length}.</b> ${t}</p>` +
    o.map(x => `<button class="opt">${x}</button>`).join('') +
    '<div id="fb" aria-live="polite"></div>';

  const btns = box.querySelectorAll('.opt');
  btns.forEach((b, j) => b.onclick = () => {
    btns.forEach(x => x.disabled = true);
    btns[a].classList.add('ok');

    if (j == a) {
      score++;
      pop(b, '⭐');
    } else {
      b.classList.add('no');
    }

    $('fb').innerHTML =
      `<p class="note">${j == a ? 'Benar!' : 'Belum tepat.'} ${why}</p>` +
      '<div class="row"><button id="next">Lanjut</button></div>';
    $('next').onclick = () => {
      q++;
      quiz();
    };
  });
}

function setStudyTrack(track, persist = true) {
  if (!['cpns', 'it', 'custom'].includes(track)) return;

  studyTrack = track;
  $('study-track-drill').value = track;
  $('study-track-cards').value = track;
  $('custom-material').hidden = track != 'custom';
  $('material-status').textContent = '';

  if (persist && !keep('studyTrack', track)) {
    $('msg').textContent = 'Browser ini tidak bisa menyimpan pilihan materi.';
  }

  renderCustomMaterials();
  resetStudyState();
}

$('study-track-drill').onchange = e => setStudyTrack(e.target.value);
$('study-track-cards').onchange = e => setStudyTrack(e.target.value);

$('add-material').onclick = () => {
  const front = $('material-front').value.trim();
  const back = $('material-back').value.trim();

  if (!front || !back) {
    $('material-status').textContent = 'Isi pertanyaan dan jawaban terlebih dahulu.';
    return;
  }

  const nextCards = [...customCards, { front, back }];
  if (!keep('studyCards', nextCards)) {
    $('material-status').textContent = 'Browser ini tidak bisa menyimpan materi.';
    return;
  }

  customCards = nextCards;
  $('material-front').value = '';
  $('material-back').value = '';
  $('material-status').textContent = 'Materi tersimpan dan siap dipelajari.';
  renderCustomMaterials();
  resetStudyState();
};

setStudyTrack(studyTrack, false);
page(0);
show(cur);
mode(0);
progress();
drillInfo();

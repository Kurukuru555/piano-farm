export interface PinomaruNote {
  midi: number; // 21..108
  startSec: number; // seconds from start
  durSec: number; // note duration in seconds
  vel: number; // 1..127
}

export interface PinomaruSong {
  stage: number; // 1..8 (matches MASCOT_STAGES)
  minLevel: number; // 1, 10, 25, 40, 55, 70, 85, 100
  title: string;
  subtitle: string;
  difficultyStars: string;
  durationSec: number;
  notes: PinomaruNote[];
}

// Helper to build musical phrases cleanly in beats
function buildSong(
  bpm: number,
  builder: (add: (midi: number | number[], startBeat: number, durBeats: number, vel?: number) => void) => void
): { notes: PinomaruNote[]; durationSec: number } {
  const secPerBeat = 60 / bpm;
  const notes: PinomaruNote[] = [];
  let maxEnd = 0;

  const add = (midi: number | number[], startBeat: number, durBeats: number, vel = 82) => {
    const startSec = startBeat * secPerBeat;
    const durSec = Math.max(0.05, durBeats * secPerBeat);
    const list = Array.isArray(midi) ? midi : [midi];
    for (const m of list) {
      if (m < 21 || m > 108) continue;
      notes.push({ midi: m, startSec, durSec, vel: Math.max(20, Math.min(125, Math.round(vel))) });
    }
    if (startSec + durSec > maxEnd) maxEnd = startSec + durSec;
  };

  builder(add);
  notes.sort((a, b) => a.startSec - b.startSec);
  return { notes, durationSec: Math.round((maxEnd + 0.35) * 10) / 10 };
}

// =========================================================================
// Stage 1 (Lv.1): ふたばのワルツ (~14秒・やさしい単音＋ぽつぽつ左手)
// =========================================================================
const song1 = buildSong(108, (add) => {
  // 8 measures of 3/4 (24 beats -> ~13.3s)
  const lh: Array<[number, number[]]> = [
    [48, [60, 64]], // C
    [48, [60, 64]], // C
    [53, [60, 65]], // F
    [55, [59, 62]], // G
    [48, [60, 64]], // C
    [57, [60, 64]], // Am
    [53, [57, 60]], // F
    [55, [59, 62]], // G -> C
  ];
  lh.forEach(([bass, chord], m) => {
    const b = m * 3;
    add(bass, b, 1.4, 62);
    add(chord[0], b + 1, 0.8, 52);
    add(chord[1], b + 2, 0.8, 52);
  });
  // Sweet right-hand melody
  const mel: Array<[number, number, number]> = [
    [64, 0, 1], [67, 1, 1], [72, 2, 1],
    [71, 3, 1.5], [69, 4.5, 0.5], [67, 5, 1],
    [69, 6, 1], [65, 7, 1], [69, 8, 1],
    [67, 9, 2.5],
    [64, 12, 1], [67, 13, 1], [72, 14, 1],
    [76, 15, 1.5], [74, 16.5, 0.5], [72, 17, 1],
    [69, 18, 1], [72, 19, 1], [74, 20, 1],
    [72, 21, 2.8],
  ];
  mel.forEach(([n, s, d]) => add(n, s, d, 84));
  add([48, 60, 64, 72], 24, 2.5, 76);
});

// =========================================================================
// Stage 2 (Lv.10): むぎわら散歩道 (~16秒・明るいアルベルティバス＋スキップ)
// =========================================================================
const song2 = buildSong(120, (add) => {
  // 8 measures of 4/4 (32 beats -> ~16s)
  const prog: Array<[number, number, number]> = [
    [48, 55, 52], // C
    [55, 62, 59], // G
    [57, 64, 60], // Am
    [53, 60, 57], // F
    [48, 55, 52], // C
    [53, 60, 57], // F
    [50, 57, 53], // Dm
    [55, 62, 59], // G
  ];
  prog.forEach(([a, b, c], m) => {
    const s = m * 4;
    for (let i = 0; i < 2; i++) {
      add(a, s + i * 2, 0.45, 66);
      add(b, s + i * 2 + 0.5, 0.45, 56);
      add(c, s + i * 2 + 1.0, 0.45, 60);
      add(b, s + i * 2 + 1.5, 0.45, 56);
    }
  });
  const mel: Array<[number, number, number]> = [
    [64, 0, 0.75], [67, 0.75, 0.25], [72, 1, 1], [74, 2, 0.75], [72, 2.75, 0.25], [67, 3, 1],
    [71, 4, 0.75], [74, 4.75, 0.25], [79, 5, 1.5], [74, 6.5, 1.5],
    [76, 8, 0.75], [72, 8.75, 0.25], [69, 9, 1], [72, 10, 0.75], [76, 10.75, 0.25], [74, 11, 1],
    [72, 12, 1.5], [69, 13.5, 0.5], [65, 14, 1.8],
    [64, 16, 0.75], [67, 16.75, 0.25], [72, 17, 1], [76, 18, 1], [79, 19, 1],
    [77, 20, 0.75], [76, 20.75, 0.25], [74, 21, 1], [72, 22, 1], [69, 23, 1],
    [74, 24, 0.75], [72, 24.75, 0.25], [69, 25, 1], [71, 26, 1], [74, 27, 1],
    [76, 28, 1], [74, 29, 1], [71, 30, 1], [74, 31, 1],
  ];
  mel.forEach(([n, s, d]) => add(n, s, d, 88));
  add([48, 55, 64, 72], 32, 2.5, 86);
});

// =========================================================================
// Stage 3 (Lv.25): おんぷの雨あがり (~18秒・3度/6度重音＋流れる8分アルペジオ)
// =========================================================================
const song3 = buildSong(116, (add) => {
  // G major (F#=66/54) bright flowing arpeggios
  const chords = [
    [43, 50, 55, 59], // G
    [40, 47, 52, 55], // Em
    [48, 55, 60, 64], // C
    [50, 57, 62, 66], // D
    [43, 50, 55, 59], // G
    [47, 54, 59, 62], // Bm
    [48, 55, 60, 64], // C
    [50, 57, 62, 66], // D7
  ];
  chords.forEach((ch, m) => {
    const s = m * 4;
    const seq = [ch[0], ch[1], ch[2], ch[3], ch[2], ch[3], ch[1], ch[2]];
    seq.forEach((n, i) => add(n, s + i * 0.5, 0.7, i === 0 ? 74 : 60));
  });
  // Harmonized right-hand melody (thirds & sixths)
  const mel: Array<[number[], number, number]> = [
    [[71, 74], 0, 1], [[74, 79], 1, 1.5], [[71, 76], 2.5, 0.5], [[69, 74], 3, 1],
    [[67, 71], 4, 1.5], [[64, 67], 5.5, 0.5], [[67, 71], 6, 2],
    [[67, 72], 8, 1], [[72, 76], 9, 1], [[71, 74], 10, 1], [[67, 72], 11, 1],
    [[66, 69], 12, 1.5], [[69, 74], 13.5, 2.2],
    [[71, 74], 16, 1], [[74, 79], 17, 1], [[78, 81], 18, 1], [[79, 83], 19, 1],
    [[74, 78], 20, 1.5], [[71, 74], 21.5, 0.5], [[74, 78], 22, 1.8],
    [[72, 76], 24, 1], [[74, 79], 25, 1], [[76, 81], 26, 1], [[72, 76], 27, 1],
    [[74, 78], 28, 1.5], [[72, 76], 29.5, 0.5], [[69, 74], 30, 1.8],
  ];
  mel.forEach(([ns, s, d]) => add(ns, s, d, 88));
  add([43, 50, 59, 67, 71, 79], 32, 3.0, 90);
});

// =========================================================================
// Stage 4 (Lv.40): 夕焼けマーチング楽団 (~20秒・堂々とした和音＆オクターブ行進)
// =========================================================================
const song4 = buildSong(124, (add) => {
  const marchChords: Array<[number, number[]]> = [
    [48, [60, 64, 67]], // C
    [43, [59, 62, 67]], // G/B
    [45, [57, 60, 64]], // Am
    [40, [55, 59, 64]], // Em
    [41, [57, 60, 65]], // F
    [48, [55, 60, 64]], // C
    [41, [57, 62, 65]], // Dm7/F
    [43, [55, 59, 62, 65]], // G7
  ];
  marchChords.forEach(([bass, ch], m) => {
    const s = m * 4;
    add([bass, bass - 12], s, 0.8, 86);
    add(ch, s + 1, 0.6, 72);
    add([bass + 7, bass - 5], s + 2, 0.8, 80);
    add(ch, s + 3, 0.6, 74);
  });
  const mel: Array<[number | number[], number, number, number]> = [
    [[72, 76], 0, 0.75, 95], [76, 0.75, 0.25, 86], [[79, 84], 1, 1, 98], [76, 2, 1, 90], [72, 3, 1, 88],
    [[74, 79], 4, 1.5, 94], [71, 5.5, 0.5, 84], [[74, 79], 6, 1.8, 92],
    [[72, 76], 8, 0.75, 92], [74, 8.75, 0.25, 86], [76, 9, 1, 94], [[72, 81], 10, 1, 96], [76, 11, 1, 90],
    [[71, 79], 12, 2.5, 94], [76, 15, 0.8, 86],
    [[72, 77], 16, 1, 94], [76, 17, 0.5, 86], [77, 17.5, 0.5, 88], [[76, 81], 18, 1, 96], [77, 19, 1, 90],
    [[72, 79], 20, 1.5, 96], [76, 21.5, 0.5, 88], [72, 22, 1.8, 92],
    [[69, 74], 24, 0.75, 92], [74, 24.75, 0.25, 88], [[72, 77], 25, 1, 96], [[74, 81], 26, 1, 98], [77, 27, 1, 92],
    [[74, 79], 28, 1, 98], [76, 29, 0.5, 92], [77, 29.5, 0.5, 94], [[79, 83], 30, 1.8, 102],
  ];
  mel.forEach(([n, s, d, v]) => add(n, s, d, v));
  // Triumphant cadence
  add([36, 48, 55, 60, 64, 72, 79, 84], 32, 0.9, 104);
  add([43, 55, 59, 62, 74, 79], 33, 0.9, 98);
  add([36, 48, 60, 64, 67, 72, 76, 84], 34, 3.2, 110);
});

// =========================================================================
// Stage 5 (Lv.55): 黄金ハーベスト・ダンス (~22秒・シンコペーション＋広いアルペジオ)
// =========================================================================
const song5 = buildSong(136, (add) => {
  // F major (Bb=70/58) energetic syncopated dance
  const prog = [
    [41, 48, 53, 57, 60], // F
    [36, 43, 48, 52, 55], // C
    [38, 45, 50, 53, 57], // Dm
    [46, 53, 58, 62, 65], // Bb
    [41, 48, 53, 57, 60], // F
    [46, 53, 58, 62, 65], // Bb
    [43, 50, 55, 58, 62], // Gm7
    [36, 43, 48, 52, 58], // C7
  ];
  // 2 cycles (16 measures = 48 beats at 3/4? Let's do 12 measures of 4/4 = 48 beats -> ~21.2s)
  for (let m = 0; m < 12; m++) {
    const ch = prog[m % prog.length];
    const s = m * 4;
    // Syncopated wide arpeggio left hand
    add(ch[0], s, 0.6, 84);
    add(ch[1], s + 0.5, 0.5, 70);
    add(ch[2], s + 1.0, 0.5, 72);
    add(ch[3], s + 1.5, 0.7, 78);
    add(ch[4], s + 2.25, 0.5, 74);
    add(ch[2], s + 2.75, 0.5, 70);
    add(ch[3], s + 3.25, 0.6, 76);

    // Sparkling right-hand motif with grace-note runs
    const root = ch[3] + 12;
    const third = ch[4] + 12;
    add([root, third], s, 0.75, 94);
    add(third + 2, s + 0.75, 0.25, 86);
    add(third + 5, s + 1.0, 0.5, 96);
    add(third + 3, s + 1.5, 0.5, 88);
    add(third, s + 2.0, 0.75, 92);
    // Quick 16th-note ornament flourish on beat 3
    add(root + 2, s + 2.75, 0.25, 84);
    add(root + 4, s + 3.0, 0.25, 88);
    add(root + 5, s + 3.25, 0.25, 92);
    add(root + 7, s + 3.5, 0.5, 96);
  }
  add([41, 53, 60, 65, 69, 77, 81], 48, 2.5, 108);
});

// =========================================================================
// Stage 6 (Lv.70): 星空のノクターン (~24秒・ショパン風の広い分散和音＆装飾パッセージ)
// =========================================================================
const song6 = buildSong(86, (add) => {
  // Eb major dreamy nocturnal accompaniment (8 measures of 4/4 = 32 beats -> ~22.3s + coda)
  const nocChords = [
    [39, 46, 51, 55, 58, 63], // Eb
    [36, 43, 48, 51, 55, 60], // Cm
    [44, 51, 56, 60, 63, 68], // Ab
    [46, 53, 58, 62, 65, 70], // Bb7
    [39, 46, 51, 55, 58, 63], // Eb
    [43, 50, 55, 58, 62, 67], // Gm
    [44, 51, 56, 60, 63, 68], // Ab
    [46, 53, 58, 62, 65, 68], // Bb7
  ];
  nocChords.forEach((ch, m) => {
    const s = m * 4;
    // Flowing 16th-note triplet / sextuplet nocturnal wave in left hand (12 notes per bar)
    const wave = [ch[0], ch[1], ch[2], ch[3], ch[4], ch[3], ch[2], ch[4], ch[5], ch[4], ch[3], ch[2]];
    wave.forEach((n, i) => {
      add(n, s + i * (1 / 3), 0.55, i === 0 ? 74 : 52 + (i % 4) * 4);
    });
  });

  // Singing rubato-like right hand with Chopinesque fioritura runs
  const mel: Array<[number, number, number, number]> = [
    [70, 0, 1.5, 84], [75, 1.5, 1.5, 92], [74, 3, 0.5, 82], [75, 3.5, 0.5, 86],
    [79, 4, 2.0, 96], [77, 6, 0.5, 84], [75, 6.5, 0.5, 82], [74, 7, 1.0, 80],
    [72, 8, 1.5, 88], [75, 9.5, 0.5, 84], [80, 10, 1.5, 96], [79, 11.5, 0.5, 86],
    [77, 12, 2.2, 92],
    // Delicate 11-note Chopin run connecting bar 4 to bar 5!
    [70, 14.2, 0.16, 72], [72, 14.36, 0.16, 75], [74, 14.52, 0.16, 78], [75, 14.68, 0.16, 80],
    [77, 14.84, 0.16, 82], [79, 15.0, 0.16, 85], [80, 15.16, 0.16, 88], [82, 15.32, 0.16, 90],
    [84, 15.48, 0.16, 92], [86, 15.64, 0.16, 94], [87, 15.8, 0.2, 96],
    // Climax bar 5..8
    [87, 16, 1.8, 98], [86, 17.8, 0.4, 88], [84, 18.2, 0.4, 86], [82, 18.6, 1.4, 92],
    [79, 20, 1.5, 90], [82, 21.5, 0.5, 86], [86, 22, 1.8, 94],
    [84, 24, 1.2, 96], [82, 25.2, 0.4, 88], [80, 25.6, 0.4, 86], [79, 26, 1.0, 90], [77, 27, 1.0, 86],
    [75, 28, 1.5, 88], [77, 29.5, 0.5, 84], [79, 30, 0.5, 86], [77, 30.5, 0.5, 82], [74, 31, 1.0, 80],
  ];
  mel.forEach(([n, s, d, v]) => add(n, s, d, v));
  // Soft rolled Eb major 9 chord finale
  [39, 46, 51, 55, 58, 63, 65, 70, 75, 79].forEach((n, i) => add(n, 32 + i * 0.08, 3.0, 68 + i * 2));
});

// =========================================================================
// Stage 7 (Lv.85): 太陽のグランド・エチュード (~26秒・高速16分音符アルペジオ＆駆け上がりスケール)
// =========================================================================
const song7 = buildSong(142, (add) => {
  // Dramatic A minor -> C major -> F major -> E7 Etude (14 measures of 4/4 = 56 beats -> ~23.6s + finale)
  const etudeProg = [
    { bass: 33, arp: [57, 60, 64, 69, 72, 76, 81, 76] }, // Am
    { bass: 36, arp: [60, 64, 67, 72, 76, 79, 84, 79] }, // C
    { bass: 38, arp: [57, 62, 65, 69, 74, 77, 81, 77] }, // Dm
    { bass: 40, arp: [56, 59, 64, 68, 71, 76, 80, 76] }, // E7
    { bass: 41, arp: [57, 60, 65, 69, 72, 77, 81, 77] }, // F
    { bass: 36, arp: [55, 60, 64, 67, 72, 76, 79, 76] }, // C/G
    { bass: 38, arp: [53, 57, 62, 65, 69, 74, 77, 74] }, // Dm
    { bass: 40, arp: [56, 59, 64, 68, 71, 76, 83, 80] }, // E7 climax
  ];

  for (let m = 0; m < 12; m++) {
    const p = etudeProg[m % etudeProg.length];
    const s = m * 4;
    // Thunderous left-hand octave pulse
    add([p.bass, p.bass + 12], s, 1.5, 98);
    add([p.bass + 7, p.bass + 19], s + 2, 1.5, 90);

    // Blazing 16th-note right-hand Etude arpeggio (16 notes per bar!)
    for (let i = 0; i < 16; i++) {
      const idx = i < 8 ? i : 15 - i;
      const note = p.arp[idx];
      const accent = i === 0 || i === 6 || i === 8 ? 104 : 78 + (idx * 2);
      add(note, s + i * 0.25, 0.32, accent);
    }
  }

  // Virtuoso 2-octave A harmonic minor scale run up to A6!
  const scale = [57, 59, 60, 62, 64, 65, 68, 69, 71, 72, 74, 76, 77, 80, 81, 83, 84, 86, 88, 89, 92, 93];
  scale.forEach((n, i) => add(n, 48 + i * 0.16, 0.25, 86 + i));
  add([33, 45, 52, 57, 64, 69, 76, 81, 93], 52, 3.2, 114);
});

// =========================================================================
// Stage 8 (Lv.100): 伝説のピアノ農園神・超絶技巧ラプソディ (~28秒・最強レベル！)
// =========================================================================
const song8 = buildSong(148, (add) => {
  // Part 1: Grand heroic octave fanfare (beats 0..8)
  const fanfare: Array<[number[], number, number, number]> = [
    [[36, 48, 60, 64, 67, 72, 76, 84], 0, 1.2, 112],
    [[36, 48, 72, 84], 1.5, 0.4, 102],
    [[43, 55, 74, 86], 2.0, 0.4, 104],
    [[48, 60, 76, 88], 2.5, 1.2, 110],
    [[41, 53, 65, 69, 72, 77, 81, 89], 4.0, 1.2, 112],
    [[43, 55, 67, 71, 74, 79, 83, 91], 6.0, 1.6, 114],
  ];
  fanfare.forEach(([ns, s, d, v]) => add(ns, s, d, v));

  // Part 2: Liszt-style cascading 32nd-note harp-like cross-hand arpeggios (beats 8..40)
  const rhapsodyChords = [
    [36, 43, 48, 52, 55, 60, 64, 67, 72, 76, 79, 84], // C
    [33, 40, 45, 48, 52, 57, 60, 64, 69, 72, 76, 81], // Am
    [41, 48, 53, 57, 60, 65, 69, 72, 77, 81, 84, 89], // F
    [43, 50, 55, 59, 62, 67, 71, 74, 79, 83, 86, 91], // G
    [40, 47, 52, 56, 59, 64, 68, 71, 76, 80, 83, 88], // E7
    [33, 40, 45, 48, 52, 57, 60, 64, 69, 72, 76, 81], // Am
    [38, 45, 50, 53, 57, 62, 65, 69, 74, 77, 81, 86], // Dm
    [43, 50, 55, 59, 62, 65, 71, 74, 77, 83, 86, 91], // G7
  ];

  rhapsodyChords.forEach((ch, m) => {
    const s = 8 + m * 4;
    // Booming bass + soaring melody octave on beats 0 & 2
    add([ch[0], ch[2]], s, 1.6, 106);
    add([ch[8], ch[11]], s, 1.4, 112);
    add([ch[1], ch[4]], s + 2, 1.4, 96);
    add([ch[7], ch[10]], s + 2, 1.2, 108);

    // 24 dazzling fast notes sweeping up and down across 4 octaves!
    for (let i = 0; i < 24; i++) {
      const idx = i < 12 ? i : 23 - i;
      add(ch[idx], s + i * (4 / 24), 0.24, 72 + idx * 3);
    }
  });

  // Part 3: Blazing chromatic + octave cadenza finale (beats 40..56)
  // Fast alternating octave runs
  const octRun = [72, 74, 76, 77, 79, 81, 83, 84, 83, 81, 79, 77, 76, 74, 72, 74, 76, 79, 84, 88, 91, 96];
  octRun.forEach((n, i) => {
    add([n, n - 12], 40 + i * 0.35, 0.32, 100 + Math.min(18, i));
    if (i % 2 === 0) {
      add([36 + (i % 4) * 2, 48 + (i % 4) * 2], 40 + i * 0.35, 0.5, 96);
    }
  });

  // Sparkling high trill (beats 48..52)
  for (let i = 0; i < 20; i++) {
    add(i % 2 === 0 ? 83 : 84, 48 + i * 0.18, 0.16, 92 + i);
  }
  add([31, 43, 55, 59, 62, 67, 71, 74], 48, 3.6, 104);

  // Monumental C major 5-octave glissando & finale chords (beats 52..60)
  const whiteGliss = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 91, 96];
  whiteGliss.forEach((n, i) => add(n, 52 + i * 0.08, 0.3, 84 + i));

  add([24, 36, 48, 55, 60, 64, 67, 72, 76, 84, 96], 54.5, 1.0, 118);
  add([31, 43, 55, 59, 62, 71, 74, 79, 86], 55.8, 0.8, 112);
  add([24, 36, 48, 60, 64, 67, 72, 76, 79, 84, 96], 57.0, 3.8, 122);
});

export const PINOMARU_SONGS: PinomaruSong[] = [
  {
    stage: 1,
    minLevel: 1,
    title: '🌱 ふたばのワルツ',
    subtitle: '素朴でやさしい3拍子のワルツ',
    difficultyStars: '★☆☆☆☆☆☆☆',
    ...song1,
  },
  {
    stage: 2,
    minLevel: 10,
    title: '👒 むぎわら散歩道',
    subtitle: '軽やかなアルベルティバスとスキップ',
    difficultyStars: '★★☆☆☆☆☆☆',
    ...song2,
  },
  {
    stage: 3,
    minLevel: 25,
    title: '🎵 おんぷの雨あがり',
    subtitle: '美しい3度・6度の重音とアルペジオ',
    difficultyStars: '★★★☆☆☆☆☆',
    ...song3,
  },
  {
    stage: 4,
    minLevel: 40,
    title: '🎼 夕焼けマーチング楽団',
    subtitle: '堂々とした和音とオクターブ行進曲',
    difficultyStars: '★★★★☆☆☆☆',
    ...song4,
  },
  {
    stage: 5,
    minLevel: 55,
    title: '🌾 黄金ハーベスト・ダンス',
    subtitle: '躍動するシンコペーション＆装飾音',
    difficultyStars: '★★★★★☆☆☆',
    ...song5,
  },
  {
    stage: 6,
    minLevel: 70,
    title: '🌌 星空のノクターン',
    subtitle: 'ショパン風の優美な分散和音と高速パッセージ',
    difficultyStars: '★★★★★★☆☆',
    ...song6,
  },
  {
    stage: 7,
    minLevel: 85,
    title: '☀️ 太陽のグランド・エチュード',
    subtitle: '16分音符の嵐！超高速練習曲と駆け上がりスケール',
    difficultyStars: '★★★★★★★☆',
    ...song7,
  },
  {
    stage: 8,
    minLevel: 100,
    title: '👑 伝説のピアノ農園神・超絶技巧ラプソディ',
    subtitle: '4オクターブ32分音符・トリル・オクターブ連打の究極奥義！',
    difficultyStars: '★★★★★★★★',
    ...song8,
  },
];

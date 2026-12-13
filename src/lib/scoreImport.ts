import { SavedScore, ScoreHand, ScoreNote } from '../types/game';

/**
 * Parses a Standard MIDI File (.mid / .midi, Format 0 or 1) into a SavedScore.
 */
export function parseMidiFile(buffer: ArrayBuffer, fileName: string): SavedScore {
  const bytes = new Uint8Array(buffer);
  let pos = 0;

  const readStr = (len: number) => {
    let s = '';
    for (let i = 0; i < len && pos < bytes.length; i++) {
      s += String.fromCharCode(bytes[pos++]);
    }
    return s;
  };
  const readU16 = () => ((bytes[pos++] << 8) | bytes[pos++]) >>> 0;
  const readU32 = () =>
    (((bytes[pos++] << 24) | (bytes[pos++] << 16) | (bytes[pos++] << 8) | bytes[pos++]) >>> 0);
  const readVarLen = () => {
    let val = 0;
    for (let i = 0; i < 4 && pos < bytes.length; i++) {
      const b = bytes[pos++];
      val = (val << 7) | (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
    return val;
  };

  if (readStr(4) !== 'MThd') {
    throw new Error('有効なMIDIファイル（.mid）ではありません。');
  }
  const headerLen = readU32();
  const _format = readU16();
  const trackCount = readU16();
  const division = readU16();
  pos = 8 + headerLen;

  const tpqn = division & 0x7fff || 480;
  let bpm = 100;
  let beatsPerMeasure = 4;
  let timeSignature = '4/4';

  const rawNotes: Array<{
    midi: number;
    startTick: number;
    endTick: number;
    velocity: number;
    trackIdx: number;
  }> = [];

  for (let t = 0; t < trackCount && pos + 8 <= bytes.length; t++) {
    const chunkId = readStr(4);
    const chunkLen = readU32();
    const chunkEnd = Math.min(bytes.length, pos + chunkLen);
    if (chunkId !== 'MTrk') {
      pos = chunkEnd;
      continue;
    }

    let tick = 0;
    let runningStatus = 0;
    const active = new Map<number, { startTick: number; velocity: number }>();

    while (pos < chunkEnd) {
      tick += readVarLen();
      if (pos >= chunkEnd) break;

      let status = bytes[pos];
      if ((status & 0x80) !== 0) {
        pos++;
        if (status < 0xf0) runningStatus = status;
      } else {
        status = runningStatus;
      }

      if (status === 0xff) {
        const metaType = bytes[pos++];
        const len = readVarLen();
        if (metaType === 0x51 && len === 3 && pos + 3 <= chunkEnd) {
          const usPerQuarter = (bytes[pos] << 16) | (bytes[pos + 1] << 8) | bytes[pos + 2];
          if (usPerQuarter > 0) {
            bpm = Math.max(40, Math.min(220, Math.round(60_000_000 / usPerQuarter)));
          }
        } else if (metaType === 0x58 && len >= 2 && pos + 2 <= chunkEnd) {
          const num = bytes[pos];
          const den = Math.pow(2, bytes[pos + 1]);
          timeSignature = `${num}/${den}`;
          beatsPerMeasure = den === 8 ? num / 2 : num;
        }
        pos += len;
      } else if (status === 0xf0 || status === 0xf7) {
        const len = readVarLen();
        pos += len;
      } else {
        const type = status & 0xf0;
        const channel = status & 0x0f;
        if (type === 0x90 || type === 0x80) {
          const note = bytes[pos++];
          const vel = bytes[pos++];
          if (channel === 9) continue; // skip percussion channel
          if (type === 0x90 && vel > 0) {
            if (active.has(note)) {
              const prev = active.get(note)!;
              rawNotes.push({
                midi: note,
                startTick: prev.startTick,
                endTick: Math.max(prev.startTick + tpqn * 0.25, tick),
                velocity: prev.velocity,
                trackIdx: t,
              });
            }
            active.set(note, { startTick: tick, velocity: vel });
          } else if (active.has(note)) {
            const prev = active.get(note)!;
            active.delete(note);
            rawNotes.push({
              midi: note,
              startTick: prev.startTick,
              endTick: Math.max(prev.startTick + tpqn * 0.2, tick),
              velocity: prev.velocity,
              trackIdx: t,
            });
          }
        } else if (type === 0xa0 || type === 0xb0 || type === 0xe0) {
          pos += 2;
        } else if (type === 0xc0 || type === 0xd0) {
          pos += 1;
        }
      }
    }

    for (const [note, info] of active.entries()) {
      rawNotes.push({
        midi: note,
        startTick: info.startTick,
        endTick: info.startTick + tpqn,
        velocity: info.velocity,
        trackIdx: t,
      });
    }

    pos = chunkEnd;
  }

  if (rawNotes.length === 0) {
    throw new Error('MIDIファイルに音符データが見つかりませんでした。');
  }

  // Decide hand assignment: if multiple tracks have notes, use average pitch per track
  const tracksWithNotes = Array.from(new Set(rawNotes.map((n) => n.trackIdx)));
  const trackAvgPitch = new Map<number, number>();
  for (const tid of tracksWithNotes) {
    const subset = rawNotes.filter((n) => n.trackIdx === tid);
    const avg = subset.reduce((s, n) => s + n.midi, 0) / subset.length;
    trackAvgPitch.set(tid, avg);
  }

  let maxMeasure = 1;
  const notes: ScoreNote[] = rawNotes.map((n) => {
    const startBeat = n.startTick / tpqn;
    const durationBeats = Math.max(0.125, (n.endTick - n.startTick) / tpqn);
    const measure = Math.floor(startBeat / beatsPerMeasure) + 1;
    if (measure > maxMeasure) maxMeasure = measure;

    let hand: ScoreHand = n.midi >= 60 ? 'right' : 'left';
    if (tracksWithNotes.length === 2) {
      const avg = trackAvgPitch.get(n.trackIdx) ?? 60;
      const other = trackAvgPitch.get(tracksWithNotes.find((x) => x !== n.trackIdx)!) ?? 60;
      if (Math.abs(avg - other) >= 5) {
        hand = avg >= other ? 'right' : 'left';
      }
    }

    return {
      midi: Math.max(21, Math.min(108, n.midi)),
      startBeat,
      durationBeats,
      velocity: Math.max(30, Math.min(120, n.velocity)),
      hand,
      measure,
      page: Math.floor((measure - 1) / 16) + 1,
    };
  });

  notes.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

  return {
    id: `score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: fileName.replace(/\.(mid|midi)$/i, ''),
    source: 'midi',
    bpm,
    timeSignature,
    beatsPerMeasure,
    keySignature: 'MIDI',
    totalMeasures: maxMeasure,
    totalPages: Math.max(1, Math.ceil(maxMeasure / 16)),
    createdAt: Date.now(),
    notes,
  };
}

const STEP_TO_SEMITONE: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/**
 * Parses an uncompressed MusicXML (.xml / .musicxml) file into a SavedScore.
 */
export function parseMusicXmlFile(xmlText: string, fileName: string): SavedScore {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('MusicXMLファイルの解析に失敗しました。');
  }

  const titleEl =
    doc.querySelector('work-title') ||
    doc.querySelector('movement-title') ||
    doc.querySelector('credit-words');
  const title = titleEl?.textContent?.trim() || fileName.replace(/\.(xml|musicxml)$/i, '');

  const soundEl = doc.querySelector('sound[tempo]');
  const bpm = soundEl?.getAttribute('tempo')
    ? Math.max(40, Math.min(220, Math.round(Number(soundEl.getAttribute('tempo')))))
    : 100;

  let divisions = 1;
  let beatsPerMeasure = 4;
  let timeSignature = '4/4';
  const notes: ScoreNote[] = [];

  const parts = Array.from(doc.querySelectorAll('part'));
  let maxMeasure = 1;

  for (let pIdx = 0; pIdx < parts.length; pIdx++) {
    const measures = Array.from(parts[pIdx].querySelectorAll('measure'));
    let measureStartBeat = 0;

    for (let mIdx = 0; mIdx < measures.length; mIdx++) {
      const measureEl = measures[mIdx];
      const measureNum = mIdx + 1;
      if (measureNum > maxMeasure) maxMeasure = measureNum;

      const divEl = measureEl.querySelector('attributes > divisions');
      if (divEl?.textContent) {
        divisions = Math.max(1, Number(divEl.textContent));
      }
      const beatsEl = measureEl.querySelector('attributes > time > beats');
      const beatTypeEl = measureEl.querySelector('attributes > time > beat-type');
      if (beatsEl?.textContent && beatTypeEl?.textContent) {
        const b = Number(beatsEl.textContent);
        const bt = Number(beatTypeEl.textContent);
        timeSignature = `${b}/${bt}`;
        beatsPerMeasure = bt === 8 ? b / 2 : b;
      }

      let cursorBeats = measureStartBeat;
      let lastNoteStartBeat = measureStartBeat;

      for (const child of Array.from(measureEl.children)) {
        const tag = child.tagName.toLowerCase();
        if (tag === 'backup') {
          const dur = Number(child.querySelector('duration')?.textContent || 0);
          cursorBeats = Math.max(measureStartBeat, cursorBeats - dur / divisions);
        } else if (tag === 'forward') {
          const dur = Number(child.querySelector('duration')?.textContent || 0);
          cursorBeats += dur / divisions;
        } else if (tag === 'note') {
          const isChord = Boolean(child.querySelector('chord'));
          const isRest = Boolean(child.querySelector('rest'));
          const durDivs = Number(child.querySelector('duration')?.textContent || divisions);
          const durationBeats = Math.max(0.125, durDivs / divisions);

          const startBeat = isChord ? lastNoteStartBeat : cursorBeats;
          if (!isChord) {
            lastNoteStartBeat = startBeat;
            cursorBeats += durationBeats;
          }

          if (!isRest) {
            const step = child.querySelector('pitch > step')?.textContent?.trim() || 'C';
            const alter = Number(child.querySelector('pitch > alter')?.textContent || 0);
            const octave = Number(child.querySelector('pitch > octave')?.textContent || 4);
            const midi = (octave + 1) * 12 + (STEP_TO_SEMITONE[step] ?? 0) + alter;
            const staff = Number(child.querySelector('staff')?.textContent || 0);
            const hand: ScoreHand =
              staff === 2 ? 'left' : staff === 1 ? 'right' : pIdx === 1 || midi < 60 ? 'left' : 'right';

            notes.push({
              midi: Math.max(21, Math.min(108, Math.round(midi))),
              startBeat,
              durationBeats,
              velocity: 80,
              hand,
              measure: measureNum,
              page: Math.floor((measureNum - 1) / 16) + 1,
            });
          }
        }
      }

      measureStartBeat += beatsPerMeasure;
    }
  }

  if (notes.length === 0) {
    throw new Error('MusicXMLファイルに音符データが見つかりませんでした。');
  }

  notes.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

  return {
    id: `score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    source: 'musicxml',
    bpm,
    timeSignature,
    beatsPerMeasure,
    keySignature: 'MusicXML',
    totalMeasures: maxMeasure,
    totalPages: Math.max(1, Math.ceil(maxMeasure / 16)),
    createdAt: Date.now(),
    notes,
  };
}

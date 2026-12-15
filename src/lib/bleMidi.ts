import { MidiEvent } from '../types/game';

export const BLE_MIDI_SERVICE_UUID = '03b80e5a-ede8-4b33-a751-6ce34ec4c700';
export const BLE_MIDI_CHARACTERISTIC_UUID = '7772e5db-3868-4112-a1a9-f2669d106bf3';

export type ConnectionStep =
  | 'idle'
  | 'scanning'
  | 'gatt'
  | 'service'
  | 'characteristic'
  | 'notify'
  | 'connected'
  | 'error';

export interface ConnectionProgress {
  step: ConnectionStep;
  message: string;
}

export interface BleMidiConnection {
  deviceName: string;
  mode: 'ble' | 'webmidi' | 'ws-bridge';
  sendMidi: (bytes: number[]) => void;
  disconnect: () => void;
}

/**
 * Encodes a 2- or 3-byte MIDI message into a BLE-MIDI GATT packet.
 */
export function encodeBleMidiPacket(midiBytes: number[]): Uint8Array<ArrayBuffer> {
  return encodeBleMidiBatch([midiBytes]);
}

/**
 * Encodes 1..4 MIDI messages into a single BLE-MIDI GATT packet (<= 20-byte MTU).
 * Prevents Android Chrome "GATT operation already in progress" errors on chords & fast runs!
 */
export function encodeBleMidiBatch(messages: number[][]): Uint8Array<ArrayBuffer> {
  const ts = Date.now() & 0x1fff;
  const header = 0x80 | ((ts >> 7) & 0x3f);
  const tsLow = 0x80 | (ts & 0x7f);

  let totalLen = 1;
  for (const m of messages) {
    totalLen += 1 + m.length;
  }

  const arr = new Uint8Array(new ArrayBuffer(totalLen));
  arr[0] = header;
  let offset = 1;
  for (const m of messages) {
    arr[offset++] = tsLow;
    for (let i = 0; i < m.length; i++) {
      arr[offset++] = m[i] & 0xff;
    }
  }
  return arr;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function getExpectedDataLength(status: number): number {
  const highNibble = status & 0xf0;
  switch (highNibble) {
    case 0x80:
    case 0x90:
    case 0xa0:
    case 0xb0:
    case 0xe0:
      return 2;
    case 0xc0:
    case 0xd0:
      return 1;
    default:
      return -1;
  }
}

/**
 * Parses a BLE-MIDI GATT notification packet according to the MIDI over BLE spec.
 */
export function parseBleMidiPacket(data: DataView | Uint8Array, nowMs = Date.now()): MidiEvent[] {
  const bytes =
    data instanceof Uint8Array
      ? data
      : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

  if (bytes.length < 2) return [];

  const events: MidiEvent[] = [];
  const header = bytes[0];
  if ((header & 0x80) === 0) return [];

  let timestampHigh = header & 0x3f;
  let lastTimestampLow = -1;
  let currentBleTimestamp = timestampHigh << 7;

  let runningStatus = 0;
  let inSysEx = false;
  let i = 1;

  while (i < bytes.length) {
    const b = bytes[i];

    if (inSysEx) {
      if (b === 0xf7) {
        inSysEx = false;
      } else if ((b & 0x80) !== 0 && i + 1 < bytes.length && bytes[i + 1] === 0xf7) {
        inSysEx = false;
        i += 2;
        continue;
      }
      i++;
      continue;
    }

    if ((b & 0x80) !== 0) {
      const tsLow = b & 0x7f;
      if (lastTimestampLow !== -1 && tsLow < lastTimestampLow) {
        timestampHigh = (timestampHigh + 1) & 0x3f;
      }
      lastTimestampLow = tsLow;
      currentBleTimestamp = (timestampHigh << 7) | tsLow;
      i++;

      if (i >= bytes.length) break;

      const next = bytes[i];
      if ((next & 0x80) !== 0) {
        if (next >= 0xf8) {
          i++;
          continue;
        }
        if (next === 0xf0) {
          inSysEx = true;
          runningStatus = 0;
          i++;
          continue;
        }
        if (next >= 0xf1 && next <= 0xf7) {
          runningStatus = 0;
          if (next === 0xf1 || next === 0xf3) i += 2;
          else if (next === 0xf2) i += 3;
          else i += 1;
          continue;
        }
        runningStatus = next;
        i++;
      }
    }

    if (runningStatus === 0) {
      i++;
      continue;
    }

    const expectedLen = getExpectedDataLength(runningStatus);
    if (expectedLen <= 0 || i + expectedLen > bytes.length) {
      i++;
      continue;
    }

    const d1 = bytes[i];
    if ((d1 & 0x80) !== 0) continue;

    let d2 = 0;
    if (expectedLen === 2) {
      d2 = bytes[i + 1];
      if ((d2 & 0x80) !== 0) {
        i++;
        continue;
      }
    }

    i += expectedLen;

    const statusType = runningStatus & 0xf0;
    if (statusType === 0x90) {
      if (d2 > 0) {
        events.push({
          type: 'noteOn',
          note: d1,
          velocity: d2,
          timestamp: nowMs,
          bleTimestamp: currentBleTimestamp,
        });
      } else {
        events.push({
          type: 'noteOff',
          note: d1,
          velocity: 0,
          timestamp: nowMs,
          bleTimestamp: currentBleTimestamp,
        });
      }
    } else if (statusType === 0x80) {
      events.push({
        type: 'noteOff',
        note: d1,
        velocity: d2,
        timestamp: nowMs,
        bleTimestamp: currentBleTimestamp,
      });
    } else if (statusType === 0xb0 && d1 === 64) {
      events.push({
        type: 'damper',
        value: d2,
        pressed: d2 >= 64,
        timestamp: nowMs,
        bleTimestamp: currentBleTimestamp,
      });
    }
  }

  return events;
}

/**
 * Parses a standard raw MIDI message (from Web MIDI API).
 */
export function parseRawMidiMessage(data: Uint8Array, nowMs = Date.now()): MidiEvent[] {
  if (data.length < 2) return [];
  const statusType = data[0] & 0xf0;
  const d1 = data[1];
  const d2 = data.length > 2 ? data[2] : 0;

  if (statusType === 0x90) {
    return [
      d2 > 0
        ? { type: 'noteOn', note: d1, velocity: d2, timestamp: nowMs, bleTimestamp: 0 }
        : { type: 'noteOff', note: d1, velocity: 0, timestamp: nowMs, bleTimestamp: 0 },
    ];
  }
  if (statusType === 0x80) {
    return [{ type: 'noteOff', note: d1, velocity: d2, timestamp: nowMs, bleTimestamp: 0 }];
  }
  if (statusType === 0xb0 && d1 === 64) {
    return [
      {
        type: 'damper',
        value: d2,
        pressed: d2 >= 64,
        timestamp: nowMs,
        bleTimestamp: 0,
      },
    ];
  }
  return [];
}

// Minimal Web Bluetooth & Web MIDI TypeScript interfaces
interface WebBluetoothCharacteristic extends EventTarget {
  value?: DataView;
  readValue?: () => Promise<DataView>;
  startNotifications: () => Promise<unknown>;
  stopNotifications: () => Promise<unknown>;
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  writeValue?: (value: BufferSource) => Promise<void>;
}

interface WebBluetoothServer {
  connected: boolean;
  connect: () => Promise<WebBluetoothServer>;
  disconnect: () => void;
  getPrimaryService: (uuid: string) => Promise<{
    getCharacteristic: (uuid: string) => Promise<WebBluetoothCharacteristic>;
  }>;
}

interface WebBluetoothDevice extends EventTarget {
  name?: string;
  gatt?: WebBluetoothServer;
}

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      filters?: Array<{ services?: string[]; namePrefix?: string }>;
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<WebBluetoothDevice>;
  };
}

export interface MidiEnvironmentStatus {
  isSecureContext: boolean;
  hasWebBluetooth: boolean;
  hasWebMidi: boolean;
  origin: string;
}

export function getMidiEnvironmentStatus(): MidiEnvironmentStatus {
  if (typeof window === 'undefined') {
    return {
      isSecureContext: false,
      hasWebBluetooth: false,
      hasWebMidi: false,
      origin: '',
    };
  }
  const nav = navigator as NavigatorWithBluetooth;
  return {
    isSecureContext: window.isSecureContext,
    hasWebBluetooth: Boolean(nav.bluetooth),
    hasWebMidi: typeof navigator.requestMIDIAccess === 'function',
    origin: window.location.origin,
  };
}

export function isWebBluetoothSupported(): boolean {
  return getMidiEnvironmentStatus().hasWebBluetooth;
}

export function formatBleError(err: unknown): string {
  if (!(err instanceof Error)) return '不明なエラーが発生しました。';

  if (err.name === 'NotFoundError') {
    return 'デバイス選択がキャンセルされました。一覧に「WU-BT10 MIDI」が出ない場合は「全Bluetoothデバイスから探す」をお試しください。';
  }
  if (err.name === 'SecurityError') {
    return 'セキュリティ制限によりBluetoothを使えません。HTTPSまたはlocalhostで開いているか確認してください。';
  }
  if (err.name === 'NetworkError') {
    return 'GATT接続に失敗しました。スマホやPCのOS設定で「WU-BT10」を一度ペアリング解除してから再試行するか、ピアノの電源を入れ直してください。';
  }
  if (err.name === 'NotSupportedError') {
    return '選択したデバイスにBLE-MIDIサービスが見つかりません。「WU-BT10 Audio」ではなく「WU-BT10 MIDI」を選択してください。';
  }
  return `${err.name}: ${err.message}`;
}

/**
 * Connects to a BLE-MIDI device with CASIO WU-BT10 friendly filters and automatic retry.
 */
export async function connectBleMidi(
  onEvents: (events: MidiEvent[]) => void,
  onDisconnect: () => void,
  options?: {
    acceptAllDevices?: boolean;
    onProgress?: (progress: ConnectionProgress) => void;
  }
): Promise<BleMidiConnection> {
  const env = getMidiEnvironmentStatus();
  if (!env.isSecureContext) {
    throw new Error(
      `現在のURL (${env.origin}) はHTTPSではないため、Web Bluetoothがブロックされています。localhostまたはHTTPS URLで開いてください。`
    );
  }
  const nav = navigator as NavigatorWithBluetooth;
  if (!nav.bluetooth) {
    throw new Error(
      'このブラウザはWeb Bluetooth非対応です。Android版またはPC版のGoogle Chromeをご利用ください。'
    );
  }

  const report = (step: ConnectionStep, message: string) => {
    options?.onProgress?.({ step, message });
  };

  const useAcceptAll = options?.acceptAllDevices !== false;

  report(
    'scanning',
    useAcceptAll
      ? 'Bluetoothデバイスを検索中…「WU-BT10 MIDI」を選んでください'
      : 'BLE-MIDIフィルタ検索中…「WU-BT10 MIDI」を選んでください'
  );

  const device = await nav.bluetooth.requestDevice(
    useAcceptAll
      ? {
          acceptAllDevices: true,
          optionalServices: [BLE_MIDI_SERVICE_UUID],
        }
      : {
          filters: [
            { services: [BLE_MIDI_SERVICE_UUID] },
            { namePrefix: 'WU-BT10' },
            { namePrefix: 'CASIO' },
            { namePrefix: 'Privia' },
            { namePrefix: 'MIDI' },
          ],
          optionalServices: [BLE_MIDI_SERVICE_UUID],
        }
  );

  const deviceName = device.name || 'BLE-MIDI ピアノ';
  if (!device.gatt) {
    throw new Error('Bluetooth GATTサーバーに接続できませんでした。');
  }

  // Retry GATT connect + service + notify up to 3 times (fixes Android/Windows BLE-MIDI race)
  let lastError: unknown = null;
  let characteristic: WebBluetoothCharacteristic | null = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      report(
        'gatt',
        `${deviceName} にGATT接続中…${attempt > 1 ? `（リトライ ${attempt}/3）` : ''}`
      );
      if (device.gatt.connected) {
        device.gatt.disconnect();
        await sleep(200);
      }

      const server = await device.gatt.connect();
      await sleep(180);

      report('service', 'BLE-MIDIサービスを取得中…');
      const service = await server.getPrimaryService(BLE_MIDI_SERVICE_UUID);

      report('characteristic', 'MIDIキャラクタリスティックを取得中…');
      const char = await service.getCharacteristic(BLE_MIDI_CHARACTERISTIC_UUID);

      // Optional warmup read (some CASIO/Android stacks stabilize notifications after read)
      if (typeof char.readValue === 'function') {
        try {
          await char.readValue();
        } catch {
          // Ignore if read is not permitted
        }
      }
      await sleep(120);

      report('notify', 'MIDI受信（通知）を開始中…');
      await char.startNotifications();
      characteristic = char;
      break;
    } catch (err) {
      lastError = err;
      if (attempt < 3) {
        await sleep(400 * attempt);
      }
    }
  }

  if (!characteristic) {
    throw lastError || new Error('BLE-MIDIの通知開始に失敗しました。');
  }

  const handleCharacteristicValueChanged = (event: Event) => {
    const target = event.target as { value?: DataView } | null;
    if (!target?.value) return;
    const parsed = parseBleMidiPacket(target.value, Date.now());
    if (parsed.length > 0) {
      onEvents(parsed);
    }
  };

  const handleDisconnected = () => {
    onDisconnect();
  };

  characteristic.addEventListener('characteristicvaluechanged', handleCharacteristicValueChanged);
  device.addEventListener('gattserverdisconnected', handleDisconnected);

  report('connected', `${deviceName} に接続しました！鍵盤を弾いてみてください`);

  // Serialized + microtask-batched BLE-MIDI GATT writer:
  // Coalesces simultaneous chord notes into 1 BLE packet and prevents Android Chrome
  // "GATT operation already in progress" rejections!
  const writeQueue: number[][] = [];
  let isWriting = false;
  let flushScheduled = false;

  const flushWriteQueue = async () => {
    flushScheduled = false;
    if (isWriting || !characteristic || !device.gatt?.connected) return;
    isWriting = true;
    try {
      while (writeQueue.length > 0 && device.gatt?.connected) {
        // Pack up to 4 messages (<= 17 bytes, safely within 20-byte default BLE MTU)
        const batch: number[][] = [];
        let bytesUsed = 1;
        while (writeQueue.length > 0 && batch.length < 4) {
          const next = writeQueue[0];
          if (bytesUsed + 1 + next.length > 20) break;
          writeQueue.shift();
          batch.push(next);
          bytesUsed += 1 + next.length;
        }
        if (batch.length === 0) break;
        const pkt = encodeBleMidiBatch(batch);
        try {
          if (typeof characteristic.writeValueWithoutResponse === 'function') {
            await characteristic.writeValueWithoutResponse(pkt);
          } else if (typeof characteristic.writeValue === 'function') {
            await characteristic.writeValue(pkt);
          }
        } catch {
          // Brief backoff if GATT stack was momentarily busy
          await sleep(12);
        }
      }
    } finally {
      isWriting = false;
      if (writeQueue.length > 0 && device.gatt?.connected && !flushScheduled) {
        flushScheduled = true;
        queueMicrotask(() => {
          void flushWriteQueue();
        });
      }
    }
  };

  const sendMidi = (midiBytes: number[]) => {
    if (!characteristic || !device.gatt?.connected) return;
    // Cap queue to prevent runaway lag if disconnected mid-song
    if (writeQueue.length > 120) {
      writeQueue.splice(0, writeQueue.length - 80);
    }
    writeQueue.push(midiBytes);
    if (!isWriting && !flushScheduled) {
      flushScheduled = true;
      queueMicrotask(() => {
        void flushWriteQueue();
      });
    }
  };

  return {
    deviceName,
    mode: 'ble',
    sendMidi,
    disconnect: () => {
      try {
        characteristic?.removeEventListener(
          'characteristicvaluechanged',
          handleCharacteristicValueChanged
        );
        device.removeEventListener('gattserverdisconnected', handleDisconnected);
        if (device.gatt?.connected) {
          device.gatt.disconnect();
        }
      } catch {
        // Ignore cleanup errors
      }
    },
  };
}

/**
 * Connects via standard Web MIDI API (works when PX-S1100 is paired via OS Bluetooth MIDI or USB).
 */
export async function connectWebMidi(
  onEvents: (events: MidiEvent[]) => void,
  onProgress?: (progress: ConnectionProgress) => void
): Promise<BleMidiConnection> {
  if (typeof navigator.requestMIDIAccess !== 'function') {
    throw new Error('このブラウザはWeb MIDI APIに対応していません。');
  }

  onProgress?.({ step: 'scanning', message: 'OSに接続済みのMIDIデバイスを検索中…' });
  const access = await navigator.requestMIDIAccess({ sysex: false });
  const inputs = Array.from(access.inputs.values());

  if (inputs.length === 0) {
    throw new Error(
      'OS側で認識されているMIDI入力が見つかりませんでした。USB接続またはBLE-MIDI標準接続をお試しください。'
    );
  }

  const names: string[] = [];
  for (const input of inputs) {
    names.push(input.name || 'MIDI Input');
    input.onmidimessage = (e) => {
      if (!e.data) return;
      const parsed = parseRawMidiMessage(e.data, Date.now());
      if (parsed.length > 0) {
        onEvents(parsed);
      }
    };
  }

  const label = names.find((n) => /wu-bt10|casio|privia/i.test(n)) || names[0];
  onProgress?.({ step: 'connected', message: `Web MIDI (${label}) に接続しました！` });

  const outputs = Array.from(access.outputs.values());
  const sendMidi = (midiBytes: number[]) => {
    for (const out of outputs) {
      try {
        out.send(midiBytes);
      } catch {
        // Ignore output send errors
      }
    }
  };

  return {
    deviceName: label,
    mode: 'webmidi',
    sendMidi,
    disconnect: () => {
      for (const input of inputs) {
        input.onmidimessage = null;
      }
    },
  };
}

/**
 * Connects to the local Python BLE-MIDI WebSocket Bridge (ws://localhost:8765) for Windows PC dev/testing.
 */
export async function connectWsBridge(
  onEvents: (events: MidiEvent[]) => void,
  onDisconnect: () => void,
  options?: {
    url?: string;
    onProgress?: (progress: ConnectionProgress) => void;
    onDeviceNameChange?: (name: string) => void;
  }
): Promise<BleMidiConnection> {
  const url = options?.url || 'ws://localhost:8765';
  options?.onProgress?.({
    step: 'gatt',
    message: `ローカルPythonブリッジ (${url}) に接続中…`,
  });

  return new Promise<BleMidiConnection>((resolve, reject) => {
    let settled = false;
    let manualClose = false;
    const ws = new WebSocket(url);

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        ws.close();
        reject(
          new Error(
            `Pythonブリッジ (${url}) に接続できませんでした。PCで "python bridge/ble_midi_bridge.py" を起動してから再度お試しください。`
          )
        );
      }
    }, 4500);

    ws.onopen = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      options?.onProgress?.({
        step: 'connected',
        message: 'Pythonブリッジ接続完了！WU-BT10のMIDI受信を待機中…',
      });
      resolve({
        deviceName: 'Python Bridge (WU-BT10)',
        mode: 'ws-bridge',
        sendMidi: (midiBytes: number[]) => {
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: 'send_midi', bytes: midiBytes }));
            } catch {
              // ignore
            }
          }
        },
        disconnect: () => {
          manualClose = true;
          try {
            ws.close();
          } catch {
            // ignore
          }
        },
      });
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data)) as
          | { type: 'midi'; events: MidiEvent[] }
          | { type: 'status'; connected: boolean; deviceName?: string | null; address?: string | null };

        if (msg.type === 'midi' && Array.isArray(msg.events) && msg.events.length > 0) {
          onEvents(msg.events);
        } else if (msg.type === 'status') {
          if (msg.connected) {
            const label = msg.deviceName ? `${msg.deviceName} (Bridge)` : 'WU-BT10 (Bridge)';
            options?.onDeviceNameChange?.(label);
            options?.onProgress?.({
              step: 'connected',
              message: `ブリッジ経由で ${msg.deviceName || 'WU-BT10 MIDI'} に接続中！鍵盤を弾いてみてください`,
            });
          } else {
            options?.onProgress?.({
              step: 'scanning',
              message: 'Pythonブリッジ接続済み：WU-BT10 MIDI の検出・再接続を待機中…',
            });
          }
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        reject(
          new Error(
            `Pythonブリッジ (${url}) に接続できませんでした。PCで "python bridge/ble_midi_bridge.py" を起動してください。`
          )
        );
      }
    };

    ws.onclose = () => {
      if (settled && !manualClose) {
        onDisconnect();
      }
    };
  });
}

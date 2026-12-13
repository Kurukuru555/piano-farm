#!/usr/bin/env python3
"""
CASIO PX-S1100 (WU-BT10) BLE-MIDI -> WebSocket Bridge (ws://localhost:8765)

Features:
1. Direct connect via cached MAC address first (.wu_bt10_cache.json) for instant reconnection
2. Continuous BleakScanner(detection_callback) checking both device.name and advertisement_data.local_name
3. Full BLE-MIDI packet parser (multi-event, running status, Note On/Off, CC#64 damper)
4. Explicit await client.disconnect() on Ctrl+C / SIGTERM so WU-BT10 is never left locked
"""

from __future__ import annotations

import asyncio
import json
import signal
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Set

from bleak import BleakClient, BleakScanner
from bleak.backends.device import BLEDevice
from bleak.backends.scanner import AdvertisementData
import websockets

BLE_MIDI_SERVICE_UUID = "03b80e5a-ede8-4b33-a751-6ce34ec4c700"
BLE_MIDI_CHAR_UUID = "7772e5db-3868-4112-a1a9-f2669d106bf3"
WS_HOST = "localhost"
WS_PORT = 8765
CACHE_FILE = Path(__file__).parent / ".wu_bt10_cache.json"


def get_expected_data_len(status: int) -> int:
    high = status & 0xF0
    if high in (0x80, 0x90, 0xA0, 0xB0, 0xE0):
        return 2
    if high in (0xC0, 0xD0):
        return 1
    return -1


def parse_ble_midi_packet(data: bytearray, now_ms: int) -> List[Dict[str, Any]]:
    if len(data) < 2:
        return []
    header = data[0]
    if (header & 0x80) == 0:
        return []

    events: List[Dict[str, Any]] = []
    ts_high = header & 0x3F
    last_ts_low = -1
    ble_ts = ts_high << 7
    running_status = 0
    in_sysex = False
    i = 1
    n = len(data)

    while i < n:
        b = data[i]

        if in_sysex:
            if b == 0xF7:
                in_sysex = False
            elif (b & 0x80) != 0 and i + 1 < n and data[i + 1] == 0xF7:
                in_sysex = False
                i += 2
                continue
            i += 1
            continue

        if (b & 0x80) != 0:
            ts_low = b & 0x7F
            if last_ts_low != -1 and ts_low < last_ts_low:
                ts_high = (ts_high + 1) & 0x3F
            last_ts_low = ts_low
            ble_ts = (ts_high << 7) | ts_low
            i += 1

            if i >= n:
                break

            nxt = data[i]
            if (nxt & 0x80) != 0:
                if nxt >= 0xF8:
                    i += 1
                    continue
                if nxt == 0xF0:
                    in_sysex = True
                    running_status = 0
                    i += 1
                    continue
                if 0xF1 <= nxt <= 0xF7:
                    running_status = 0
                    if nxt in (0xF1, 0xF3):
                        i += 2
                    elif nxt == 0xF2:
                        i += 3
                    else:
                        i += 1
                    continue
                running_status = nxt
                i += 1

        if running_status == 0:
            i += 1
            continue

        expected_len = get_expected_data_len(running_status)
        if expected_len <= 0 or i + expected_len > n:
            i += 1
            continue

        d1 = data[i]
        if (d1 & 0x80) != 0:
            continue

        d2 = 0
        if expected_len == 2:
            d2 = data[i + 1]
            if (d2 & 0x80) != 0:
                i += 1
                continue

        i += expected_len
        status_type = running_status & 0xF0

        if status_type == 0x90:
            if d2 > 0:
                events.append({
                    "type": "noteOn",
                    "note": d1,
                    "velocity": d2,
                    "timestamp": now_ms,
                    "bleTimestamp": ble_ts,
                })
            else:
                events.append({
                    "type": "noteOff",
                    "note": d1,
                    "velocity": 0,
                    "timestamp": now_ms,
                    "bleTimestamp": ble_ts,
                })
        elif status_type == 0x80:
            events.append({
                "type": "noteOff",
                "note": d1,
                "velocity": d2,
                "timestamp": now_ms,
                "bleTimestamp": ble_ts,
            })
        elif status_type == 0xB0 and d1 == 64:
            events.append({
                "type": "damper",
                "value": d2,
                "pressed": d2 >= 64,
                "timestamp": now_ms,
                "bleTimestamp": ble_ts,
            })

    return events


def load_cached_device() -> Optional[Dict[str, str]]:
    if not CACHE_FILE.exists():
        return None
    try:
        data = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        if isinstance(data, dict) and data.get("address"):
            return data
    except Exception:
        pass
    return None


def save_cached_device(address: str, name: str) -> None:
    try:
        CACHE_FILE.write_text(
            json.dumps({"address": address, "name": name}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception as exc:
        print(f"[Cache] 保存に失敗しました: {exc}")


class BleMidiBridge:
    def __init__(self) -> None:
        self.ws_clients: Set[Any] = set()
        self.client: Optional[BleakClient] = None
        self.connected_name: Optional[str] = None
        self.connected_address: Optional[str] = None
        self.stop_event = asyncio.Event()

    async def broadcast(self, payload: Dict[str, Any]) -> None:
        if not self.ws_clients:
            return
        message = json.dumps(payload, ensure_ascii=False)
        dead: List[Any] = []
        for ws in list(self.ws_clients):
            try:
                await ws.send(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.ws_clients.discard(ws)

    def current_status_payload(self) -> Dict[str, Any]:
        return {
            "type": "status",
            "connected": bool(self.client and self.client.is_connected),
            "deviceName": self.connected_name,
            "address": self.connected_address,
        }

    async def send_midi_to_piano(self, midi_bytes: List[int]) -> None:
        if not self.client or not self.client.is_connected or not midi_bytes:
            return
        ts = int(time.time() * 1000) & 0x1FFF
        header = 0x80 | ((ts >> 7) & 0x3F)
        ts_low = 0x80 | (ts & 0x7F)
        packet = bytearray([header, ts_low] + [int(b) & 0xFF for b in midi_bytes])
        try:
            await self.client.write_gatt_char(BLE_MIDI_CHAR_UUID, packet, response=False)
        except Exception as exc:
            print(f"[BLE] MIDI送信エラー: {exc}")

    async def ws_handler(self, websocket: Any) -> None:
        self.ws_clients.add(websocket)
        print(f"[WS] ブラウザ接続 (接続数: {len(self.ws_clients)})")
        try:
            await websocket.send(json.dumps(self.current_status_payload(), ensure_ascii=False))
            async for raw_msg in websocket:
                try:
                    data = json.loads(raw_msg)
                    if data.get("type") == "send_midi" and isinstance(data.get("bytes"), list):
                        await self.send_midi_to_piano(data["bytes"])
                except Exception:
                    pass
        except Exception:
            pass
        finally:
            self.ws_clients.discard(websocket)
            print(f"[WS] ブラウザ切断 (接続数: {len(self.ws_clients)})")

    async def scan_for_wu_bt10(self) -> Optional[BLEDevice]:
        found_device: Optional[BLEDevice] = None
        found_event = asyncio.Event()

        def detection_callback(device: BLEDevice, adv: AdvertisementData) -> None:
            nonlocal found_device
            if found_event.is_set():
                return

            name = (device.name or "").strip()
            local_name = (adv.local_name or "").strip()
            service_uuids = [u.lower() for u in (adv.service_uuids or [])]

            is_wu_bt10 = "WU-BT10" in name.upper() or "WU-BT10" in local_name.upper()
            has_midi_service = BLE_MIDI_SERVICE_UUID in service_uuids

            if is_wu_bt10 or has_midi_service:
                # Ignore pure AUDIO-only advertisement if name explicitly says AUDIO without MIDI
                combined = f"{name} {local_name}".upper()
                if "AUDIO" in combined and "MIDI" not in combined and not has_midi_service:
                    return
                found_device = device
                display = local_name or name or device.address
                print(f"[BLE] 発見: {display} ({device.address})")
                found_event.set()

        print("[BLE] 連続スキャン開始 (detection_callback)… WU-BT10 MIDI を待機中")
        scanner = BleakScanner(detection_callback=detection_callback)
        await scanner.start()
        try:
            stop_task = asyncio.create_task(self.stop_event.wait())
            found_task = asyncio.create_task(found_event.wait())
            done, pending = await asyncio.wait(
                {stop_task, found_task},
                return_when=asyncio.FIRST_COMPLETED,
            )
            for task in pending:
                task.cancel()
        finally:
            await scanner.stop()

        return found_device

    async def connect_and_listen(self, address: str, name: str, timeout: float = 10.0) -> bool:
        disconnected_event = asyncio.Event()

        def on_disconnected(_client: BleakClient) -> None:
            print(f"[BLE] 切断を検知しました ({name})")
            disconnected_event.set()

        client = BleakClient(
            address,
            timeout=timeout,
            disconnected_callback=on_disconnected,
        )

        try:
            print(f"[BLE] 接続試行中: {name} ({address}) …")
            await client.connect()
            if not client.is_connected:
                return False

            self.client = client
            self.connected_name = name
            self.connected_address = address
            save_cached_device(address, name)

            loop = asyncio.get_running_loop()

            def notification_handler(_sender: Any, data: bytearray) -> None:
                now_ms = int(time.time() * 1000)
                events = parse_ble_midi_packet(data, now_ms)
                if events:
                    loop.create_task(self.broadcast({"type": "midi", "events": events}))

            await client.start_notify(BLE_MIDI_CHAR_UUID, notification_handler)
            print(f"[BLE] 接続完了！MIDI受信開始 ({name})")
            await self.broadcast(self.current_status_payload())

            # Wait until either stop requested or device disconnects
            stop_task = asyncio.create_task(self.stop_event.wait())
            disc_task = asyncio.create_task(disconnected_event.wait())
            _, pending = await asyncio.wait(
                {stop_task, disc_task},
                return_when=asyncio.FIRST_COMPLETED,
            )
            for task in pending:
                task.cancel()

            return True
        except Exception as exc:
            print(f"[BLE] 接続エラー ({address}): {exc}")
            return False
        finally:
            if client.is_connected:
                try:
                    print("[BLE] 明示的に切断中 (client.disconnect) …")
                    await client.stop_notify(BLE_MIDI_CHAR_UUID)
                except Exception:
                    pass
                try:
                    await client.disconnect()
                    print("[BLE] 安全に切断しました")
                except Exception as exc:
                    print(f"[BLE] 切断時エラー: {exc}")

            self.client = None
            self.connected_name = None
            self.connected_address = None
            await self.broadcast(self.current_status_payload())

    async def ble_loop(self) -> None:
        # 1. Try cached MAC address first for instant startup
        cached = load_cached_device()
        if cached and not self.stop_event.is_set():
            print(
                f"[BLE] キャッシュ済みアドレスへ直接接続を試行: "
                f"{cached.get('name', 'WU-BT10 MIDI')} ({cached['address']})"
            )
            ok = await self.connect_and_listen(
                cached["address"],
                cached.get("name", "WU-BT10 MIDI"),
                timeout=6.0,
            )
            if not ok and not self.stop_event.is_set():
                print("[BLE] 直接接続タイムアウト/失敗 → 連続スキャンへフォールバックします")

        # 2. Continuous scan + reconnect loop
        while not self.stop_event.is_set():
            device = await self.scan_for_wu_bt10()
            if not device or self.stop_event.is_set():
                break
            display_name = device.name or "WU-BT10 MIDI"
            await self.connect_and_listen(device.address, display_name, timeout=10.0)
            if not self.stop_event.is_set():
                print("[BLE] 2秒後に再接続を試みます…")
                try:
                    await asyncio.wait_for(self.stop_event.wait(), timeout=2.0)
                except asyncio.TimeoutError:
                    pass

    async def run(self) -> None:
        print(f"==========================================")
        print(f" ぴあの農園 BLE-MIDI Bridge Server")
        print(f" WebSocket: ws://{WS_HOST}:{WS_PORT}")
        print(f" 終了: Ctrl+C (自動でBLE切断します)")
        print(f"==========================================")

        async with websockets.serve(self.ws_handler, WS_HOST, WS_PORT):
            await self.ble_loop()


async def main() -> None:
    bridge = BleMidiBridge()
    loop = asyncio.get_running_loop()

    def request_shutdown() -> None:
        if not bridge.stop_event.is_set():
            print("\n[Bridge] 終了シグナルを受信しました。ピアノを切断して終了します…")
            bridge.stop_event.set()

    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, request_shutdown)
        except NotImplementedError:
            # Windows event loop does not implement add_signal_handler
            signal.signal(sig, lambda *_args: loop.call_soon_threadsafe(request_shutdown))

    try:
        await bridge.run()
    except asyncio.CancelledError:
        pass
    finally:
        if bridge.client and bridge.client.is_connected:
            try:
                await bridge.client.disconnect()
            except Exception:
                pass


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        sys.exit(0)

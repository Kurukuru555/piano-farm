import React, { useEffect, useState } from 'react';
import { BarChart3, Gamepad2, Gift, Home, Shirt, Sparkles } from 'lucide-react';
import { BleConnectModal } from './components/BleConnectModal';
import { CoinJumpGame } from './components/CoinJumpGame';
import { DebugPanel } from './components/DebugPanel';
import { DecoTab } from './components/DecoTab';
import { DopagakiThiefModal } from './components/DopagakiThiefModal';
import { GachaTab } from './components/GachaTab';
import { GameTab } from './components/GameTab';
import { Header } from './components/Header';
import { HouseTab } from './components/HouseTab';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LogTab } from './components/LogTab';
import { MarioAdventureGame } from './components/MarioAdventureGame';
import { MascotCard } from './components/MascotCard';
import { MetronomePanel } from './components/MetronomePanel';
import { PianoBounceGame } from './components/PianoBounceGame';
import { PianoReplayModal } from './components/PianoReplayModal';
import { SkyBackdrop } from './components/SkyBackdrop';
import { SpiritsTab } from './components/SpiritsTab';
import { UpdateNoticeModal } from './components/UpdateNoticeModal';
import {
  dismissUpdateNoticeForeverForCurrentVersion,
  shouldShowUpdateNotice,
} from './data/releaseNotes';
import { usePianoFarm } from './hooks/usePianoFarm';
import { useWakeLock } from './hooks/useWakeLock';
import { isSfxEnabled, playSfx, setSfxEnabled } from './lib/sfx';
import { PracticeRecording, TabId } from './types/game';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'house', label: 'ハウス', icon: Home },
  { id: 'spirits', label: '精霊', icon: Sparkles },
  { id: 'gacha', label: 'ガチャ', icon: Gift },
  { id: 'deco', label: 'コーデ', icon: Shirt },
  { id: 'game', label: 'ゲーム', icon: Gamepad2 },
  { id: 'log', label: 'ログ', icon: BarChart3 },
];

const DOPAGAKI_HEIST_KEY = 'piano_farm_dopagaki_heist_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('house');
  const [bleModalOpen, setBleModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [dopagakiEventOpen, setDopagakiEventOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DOPAGAKI_HEIST_KEY) !== 'done';
    } catch {
      return false;
    }
  });
  const [bounceGameOpen, setBounceGameOpen] = useState(false);
  const [marioMode, setMarioMode] = useState<'closed' | 'adventure' | 'coin'>('closed');
  const [replayRecording, setReplayRecording] = useState<PracticeRecording | null>(null);
  const [updateNoticeOpen, setUpdateNoticeOpen] = useState<boolean>(() =>
    shouldShowUpdateNotice()
  );
  const [sfxOn, setSfxOn] = useState<boolean>(() => isSfxEnabled());

  const handleCloseUpdateNotice = (dontShowAgain: boolean) => {
    if (dontShowAgain) {
      dismissUpdateNoticeForeverForCurrentVersion();
    }
    setUpdateNoticeOpen(false);
  };

  const handleToggleSfx = () => {
    const next = !sfxOn;
    setSfxEnabled(next);
    setSfxOn(next);
    if (next) playSfx('tap');
  };

  const farm = usePianoFarm();
  const wakeLock = useWakeLock(true);
  const isNight = farm.timePower.isSleepTime;
  const isGameTime = farm.timePower.isGameTime;

  // Automatically close any open mini-game when outside 06:00..20:30
  useEffect(() => {
    if (!isGameTime) {
      setBounceGameOpen(false);
      setMarioMode('closed');
    }
  }, [isGameTime]);

  const readyEggCount = farm.state.eggs
    .slice(0, farm.state.unlockedEggSlots)
    .filter((e) => e.progress >= e.requiredPoints).length;

  return (
    <div className="min-h-dvh relative pb-24">
      <SkyBackdrop phase={farm.timePower.skyPhase} />

      <div className="mx-auto max-w-md min-h-dvh flex flex-col">
        <Header
          bleConnected={farm.bleConnected}
          bleConnecting={farm.bleConnecting}
          bleDeviceName={farm.bleDeviceName}
          micConnected={farm.micConnected}
          onConnectBle={() => setBleModalOpen(true)}
          onDisconnectBle={() => setBleModalOpen(true)}
          timePower={farm.timePower}
          coins={farm.state.coins}
          streakDays={farm.state.streakDays}
          isDebugTime={farm.debugMinutes !== null}
          wakeLockEnabled={wakeLock.enabled}
          wakeLockActive={wakeLock.isActive}
          wakeLockSupported={wakeLock.isSupported}
          onToggleWakeLock={wakeLock.toggle}
          sfxEnabled={sfxOn}
          onToggleSfx={handleToggleSfx}
          onOpenHelp={() => {
            playSfx('tap');
            setHelpModalOpen(true);
          }}
        />

        {/* Toast Notification */}
        {farm.toast && (
          <div className="fixed top-20 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
            <div className="max-w-sm rounded-2xl bg-stone-900/92 text-amber-100 px-4 py-2.5 text-xs font-extrabold shadow-lg border border-amber-400/40 animate-bounce-in text-center">
              {farm.toast}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-3 pt-1 pb-4">
          {activeTab === 'house' && (
            <div className="space-y-3">
              <MascotCard
                progress={farm.mascotProgress}
                skyPhase={farm.timePower.skyPhase}
                health="healthy"
                qualityRank={farm.expressiveness.rank}
                isReacting={farm.mascotReacting}
                outfit={farm.state.pinomaruOutfit}
                currentDestination={farm.state.currentDestination}
                bleConnected={farm.bleConnected}
                playingSongStage={farm.playingPinomaruStage}
                songLoading={farm.pinomaruSongLoading}
                songProgress={farm.pinomaruSongProgress}
                onPlaySong={farm.playPinomaruSong}
                onStopSong={farm.stopPinomaruSong}
              />

              <MetronomePanel
                isNight={isNight}
                running={farm.metronomeRunning}
                bpm={farm.metronomeBpm}
                beatsPerMeasure={farm.metronomeBeats}
                subdivision={farm.metronomeSubdivision}
                currentBeat={farm.metronomeCurrentBeat}
                lastHit={farm.lastRhythmHit}
                combo={farm.rhythmCombo}
                liveHitCount={farm.liveRhythmCount}
                lastResult={farm.lastMetronomeResult}
                onChangeBpm={farm.updateMetronomeBpm}
                onChangeBeats={farm.updateMetronomeBeats}
                onChangeSubdivision={farm.setMetronomeSubdivision}
                onStart={farm.startMetronome}
                onStop={farm.stopMetronome}
                onDismissResult={farm.dismissMetronomeResult}
              />

              <HouseTab
                state={farm.state}
                timePower={farm.timePower}
                mascotProgress={farm.mascotProgress}
                mascotReacting={farm.mascotReacting}
                expressiveness={farm.expressiveness}
                damperPressed={farm.damperPressed}
                isSpamming={farm.isSpamming}
                lastNoteInfo={farm.lastNoteInfo}
                particles={farm.particles}
                todayPracticeSeconds={farm.todayLog.practiceSeconds ?? 0}
                isRecording={farm.isRecording}
                recordingElapsedMs={farm.recordingElapsedMs}
                recordingNoteCount={farm.recordingNoteCount}
                recordingCount={farm.state.recordings.length}
                onStartRecording={farm.startRecording}
                onStopRecording={farm.stopRecording}
                onGoToLog={() => setActiveTab('log')}
                onGoToDeco={() => setActiveTab('deco')}
                onGoToGacha={() => setActiveTab('gacha')}
                micConnected={farm.micConnected}
                micLevel={farm.micLevel}
                micSensitivity={farm.micSensitivity}
                onChangeMicSensitivity={farm.updateMicSensitivity}
                onDisconnectMic={farm.disconnectAcousticMic}
                onHatchEgg={farm.hatchEgg}
                onUnlockEggSlot={farm.unlockEggSlot}
                onFeedResident={farm.feedResident}
              />
            </div>
          )}

          {activeTab === 'spirits' && (
            <SpiritsTab
              spirits={farm.state.spirits}
              roomSpirits={farm.state.roomSpirits}
              foods={farm.state.foods}
              onToggleRoomSpirit={farm.toggleRoomSpirit}
              onRenameSpirit={farm.renameSpirit}
              onFeedResident={farm.feedResident}
            />
          )}

          {activeTab === 'gacha' && (
            <GachaTab
              coins={farm.state.coins}
              gachaTickets={farm.state.gachaTickets}
              dailyCoinGachaRemaining={Math.max(
                0,
                10 -
                  (farm.state.dailyCoinGachaDate === farm.todayKey
                    ? farm.state.dailyCoinGachaPulls
                    : 0)
              )}
              pinomaruLevel={farm.mascotProgress.level}
              todayKey={farm.todayKey}
              ownedHouseItems={farm.state.ownedHouseItems}
              ownedOutfits={farm.state.ownedOutfits}
              foods={farm.state.foods}
              hasWarmingEggs={farm.state.eggs
                .slice(0, farm.state.unlockedEggSlots)
                .some((e) => e.progress < e.requiredPoints)}
              onPullGacha={farm.pullGacha}
              onBuySelectShopItem={farm.buySelectShopItem}
              onBuyFood={farm.buyFood}
              shinyBoostActive={farm.state.shinyBoostActive}
              onHostParty={farm.hostParty}
              onBuyEggWarmer={farm.buyEggWarmer}
              onBuyShinyPowder={farm.buyShinyPowder}
            />
          )}

          {activeTab === 'deco' && (
            <DecoTab
              coins={farm.state.coins}
              mascotProgress={farm.mascotProgress}
              roomLevel={farm.state.roomLevel}
              roomConfig={farm.state.roomConfig}
              pinomaruOutfit={farm.state.pinomaruOutfit}
              ownedHouseItems={farm.state.ownedHouseItems}
              ownedOutfits={farm.state.ownedOutfits}
              onSetWallpaper={farm.setRoomWallpaper}
              onSetFloor={farm.setRoomFloor}
              onSetFurniture={farm.setRoomFurniture}
              onUpgradeRoom={farm.upgradeRoom}
              onSetOutfitSlot={farm.setPinomaruOutfitSlot}
              onGoToGacha={() => setActiveTab('gacha')}
            />
          )}

          {activeTab === 'game' && (
            <GameTab
              isNight={isNight}
              isGameTime={isGameTime}
              gameTimeStatusText={farm.timePower.gameTimeStatusText}
              formattedTime={farm.timePower.formattedTime}
              bleConnected={farm.bleConnected}
              bounceHighScore={farm.state.bounceHighScore}
              coinJumpHighScore={farm.state.coinJumpHighScore}
              marioClearedCodes={farm.state.marioClearedCodes}
              onOpenBounce={() => {
                if (isGameTime) setBounceGameOpen(true);
              }}
              onOpenMarioAdventure={() => {
                if (isGameTime) setMarioMode('adventure');
              }}
              onOpenCoinJump={() => {
                if (isGameTime) setMarioMode('coin');
              }}
            />
          )}

          {activeTab === 'log' && (
            <LogTab
              todayLog={farm.todayLog}
              todayKey={farm.todayKey}
              dailyLogs={farm.state.dailyLogs}
              totalKeystrokes={farm.state.totalKeystrokes}
              streakDays={farm.state.streakDays}
              expressiveness={farm.expressiveness}
              encyclopedia={farm.state.encyclopedia}
              mascotProgress={farm.mascotProgress}
              recordings={farm.state.recordings}
              rhythmHistory={farm.state.rhythmHistory}
              playingRecordingId={farm.playingRecordingId}
              playbackProgress={farm.playbackProgress}
              playbackTone={farm.playbackTone}
              recordingOutputTarget={farm.recordingOutputTarget}
              bleConnected={farm.bleConnected}
              onChangePlaybackTone={farm.setPlaybackTone}
              onChangeRecordingOutputTarget={farm.setRecordingOutputTarget}
              onPlayRecording={(id) => {
                const rec = farm.state.recordings.find((r) => r.id === id);
                if (rec) {
                  farm.stopPlayback();
                  setReplayRecording(rec);
                }
              }}
              onDeleteRecording={farm.deleteRecording}
              onRenameRecording={farm.renameRecording}
              onResetData={farm.resetGameData}
            />
          )}

          {/* Collapsible Debug Panel */}
          <DebugPanel
            debugMinutes={farm.debugMinutes}
            currentMinutesOfDay={farm.timePower.minutesOfDay}
            damperPressed={farm.damperPressed}
            onSetDebugMinutes={farm.setDebugMinutes}
            onSimulateNote={farm.simulateNote}
            onSimulateChord={farm.simulateChord}
            onSimulateDamper={farm.simulateDamper}
            onSimulate100={farm.simulateHundredKeystrokes}
            onAdvance24Hours={farm.advance24Hours}
            onAddDebugExp={farm.addDebugMascotExp}
            onAddDebugCoins={farm.addDebugCoins}
          />
        </main>

        {/* Bottom 6-Tab Navigation */}
        <nav className="fixed bottom-0 inset-x-0 z-30 pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto max-w-md px-2 pb-2.5 pt-1">
            <div
              className={`grid grid-cols-6 gap-0.5 rounded-2xl border p-1 shadow-lg backdrop-blur-md ${
                isNight
                  ? 'bg-slate-900/92 border-indigo-700/70'
                  : 'bg-amber-50/95 border-amber-200'
              }`}
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                const badgeCount =
                  tab.id === 'house'
                    ? readyEggCount
                    : tab.id === 'gacha'
                      ? farm.state.gachaTickets
                      : 0;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (activeTab !== tab.id) playSfx('tap');
                      setActiveTab(tab.id);
                    }}
                    className={`relative flex flex-col items-center justify-center py-2 rounded-xl text-[10px] font-extrabold transition-all ${
                      active
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : isNight
                          ? 'text-indigo-200 hover:bg-slate-800'
                          : 'text-stone-600 hover:bg-amber-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-0.5" />
                    <span>{tab.label}</span>
                    {badgeCount > 0 && (
                      <span className="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      {/* BLE-MIDI Connection & Diagnostics Modal */}
      {bleModalOpen && (
        <BleConnectModal
          connected={farm.bleConnected}
          connecting={farm.bleConnecting}
          deviceName={farm.bleDeviceName}
          progress={farm.bleProgress}
          error={farm.bleError}
          midiPacketCount={farm.midiPacketCount}
          lastNoteInfo={farm.lastNoteInfo}
          onConnectAndroidBle={() => farm.connectBluetooth({ acceptAllDevices: true })}
          onConnectWsBridge={() => farm.connectViaWsBridge('ws://localhost:8765')}
          onConnectWebMidi={farm.connectViaWebMidi}
          onDisconnect={farm.disconnectBluetooth}
          micConnected={farm.micConnected}
          micError={farm.micError}
          onConnectMic={farm.connectAcousticMic}
          onDisconnectMic={farm.disconnectAcousticMic}
          onClose={() => setBleModalOpen(false)}
        />
      )}

      {/* Piano Bounce Mini-Game Modal */}
      {isGameTime && bounceGameOpen && (
        <PianoBounceGame
          bleConnected={farm.bleConnected}
          highScore={farm.state.bounceHighScore}
          subscribeNoteOn={farm.subscribeNoteOn}
          sendMidi={farm.bleConnected ? farm.sendBleMidi : undefined}
          onFinishScore={farm.recordBounceHighScore}
          onClose={() => setBounceGameOpen(false)}
        />
      )}

      {/* Mario 15-Stage Adventure / Coin Jump Modals */}
      {isGameTime && marioMode === 'adventure' && (
        <MarioAdventureGame
          bleConnected={farm.bleConnected}
          clearedCodes={farm.state.marioClearedCodes}
          subscribeNoteOn={farm.subscribeNoteOn}
          onClearStage={farm.recordMarioStageClear}
          onSwitchToCoinJump={() => setMarioMode('coin')}
          onClose={() => setMarioMode('closed')}
        />
      )}

      {isGameTime && marioMode === 'coin' && (
        <CoinJumpGame
          bleConnected={farm.bleConnected}
          highScore={farm.state.coinJumpHighScore}
          subscribeNoteOn={farm.subscribeNoteOn}
          onFinishScore={farm.recordCoinJumpHighScore}
          onSwitchToAdventure={() => setMarioMode('adventure')}
          onClose={() => setMarioMode('closed')}
        />
      )}

      {/* Realistic Grand Piano / Glowing Piano Roll Replay Modal */}
      {replayRecording && (
        <PianoReplayModal
          recording={replayRecording}
          tone={farm.playbackTone}
          bleConnected={farm.bleConnected}
          outputTarget={farm.recordingOutputTarget}
          onChangeOutputTarget={farm.setRecordingOutputTarget}
          sendMidi={farm.bleConnected ? farm.sendBleMidi : undefined}
          onClose={() => setReplayRecording(null)}
        />
      )}

      {/* One-Time Story Event: Dopagaki Thief Heist & Rebalance Restart */}
      {dopagakiEventOpen && (
        <DopagakiThiefModal
          onConfirmReset={() => {
            try {
              localStorage.setItem(DOPAGAKI_HEIST_KEY, 'done');
            } catch {
              // ignore
            }
            farm.applyDopagakiHeistReset();
            setDopagakiEventOpen(false);
          }}
        />
      )}

      {/* How to Play Guide Modal */}
      {helpModalOpen && <HowToPlayModal onClose={() => setHelpModalOpen(false)} />}

      {/* Update Notice Modal */}
      {!dopagakiEventOpen && updateNoticeOpen && (
        <UpdateNoticeModal onClose={handleCloseUpdateNotice} />
      )}
    </div>
  );
}

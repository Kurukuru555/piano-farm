import React, { useState } from 'react';
import { BarChart3, Gamepad2, Globe, ShoppingBag, Sprout, Store } from 'lucide-react';
import { BleConnectModal } from './components/BleConnectModal';
import { CoinJumpGame } from './components/CoinJumpGame';
import { DebugPanel } from './components/DebugPanel';
import { FarmTab } from './components/FarmTab';
import { Header } from './components/Header';
import { LogTab } from './components/LogTab';
import { MarioAdventureGame } from './components/MarioAdventureGame';
import { MarketTab } from './components/MarketTab';
import { MascotCard } from './components/MascotCard';
import { MetronomePanel } from './components/MetronomePanel';
import { PianoBounceGame } from './components/PianoBounceGame';
import { SeedModal } from './components/SeedModal';
import { ShopTab } from './components/ShopTab';
import { SkyBackdrop } from './components/SkyBackdrop';
import { UpdateNoticeModal } from './components/UpdateNoticeModal';
import { WorldTab } from './components/WorldTab';
import {
  dismissUpdateNoticeForeverForCurrentVersion,
  shouldShowUpdateNotice,
} from './data/releaseNotes';
import { usePianoFarm } from './hooks/usePianoFarm';
import { useWakeLock } from './hooks/useWakeLock';
import { isSfxEnabled, playSfx, setSfxEnabled } from './lib/sfx';
import { CropId, TabId } from './types/game';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'farm', label: '畑', icon: Sprout },
  { id: 'market', label: 'マルシェ', icon: ShoppingBag },
  { id: 'shop', label: 'ショップ', icon: Store },
  { id: 'world', label: '世界旅', icon: Globe },
  { id: 'log', label: 'ログ', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('farm');
  const [seedModalPlot, setSeedModalPlot] = useState<number | null>(null);
  const [bleModalOpen, setBleModalOpen] = useState(false);
  const [bounceGameOpen, setBounceGameOpen] = useState(false);
  const [marioMode, setMarioMode] = useState<'closed' | 'adventure' | 'coin'>('closed');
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

  const handleSelectSeed = (cropId: CropId) => {
    if (seedModalPlot === null) return;
    farm.plantSeed(seedModalPlot, cropId);
    setSeedModalPlot(null);
  };

  const handleQuickBuyAndPlant = (cropId: CropId) => {
    if (seedModalPlot === null) return;
    farm.buySeed(cropId, 1);
    // Defer plant slightly so state update commits cleanly
    window.setTimeout(() => {
      farm.plantSeed(seedModalPlot, cropId);
      setSeedModalPlot(null);
    }, 0);
  };

  return (
    <div className="min-h-dvh relative pb-24">
      <SkyBackdrop phase={farm.timePower.skyPhase} />

      <div className="mx-auto max-w-md min-h-dvh flex flex-col">
        <Header
          bleConnected={farm.bleConnected}
          bleConnecting={farm.bleConnecting}
          bleDeviceName={farm.bleDeviceName}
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
          {activeTab === 'farm' && (
            <div className="space-y-3">
              <MascotCard
                progress={farm.mascotProgress}
                skyPhase={farm.timePower.skyPhase}
                health={farm.farmHealth.status}
                qualityRank={farm.expressiveness.rank}
                isReacting={farm.mascotReacting}
                currentDestination={farm.state.currentDestination}
              />

              {/* Mini-Game Launchers (2-column compact cards) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setBounceGameOpen(true);
                  }}
                  className="rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white p-2.5 shadow-sm text-left active:scale-[0.98] transition-all"
                >
                  <div className="flex items-center justify-between">
                    <Gamepad2 className="w-4 h-4 text-amber-200" />
                    <span className="text-[10px] font-bold text-amber-200 tabular-nums">
                      🏆 {farm.state.bounceHighScore.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-xs font-black mt-1">ぴあのポン！</div>
                  <div className="text-[9.5px] text-indigo-100 leading-tight mt-0.5">
                    全16曲・練習・🥁ドラム
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setMarioMode('adventure');
                  }}
                  className="rounded-2xl bg-gradient-to-br from-rose-500 via-red-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white p-2.5 shadow-sm text-left active:scale-[0.98] transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm leading-none">🏰</span>
                    <span className="text-[10px] font-bold text-amber-100 tabular-nums">
                      {farm.state.marioClearedCodes.includes('3-5')
                        ? '👑 大魔王撃破'
                        : `STAGE ${farm.state.marioClearedCodes.length}/15`}
                    </span>
                  </div>
                  <div className="text-xs font-black mt-1">マリオ・コード冒険</div>
                  <div className="text-[9.5px] text-amber-100 leading-tight mt-0.5">
                    コード学習15面＆🪙コイン
                  </div>
                </button>
              </div>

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

              <FarmTab
                state={farm.state}
                timePower={farm.timePower}
                farmHealth={farm.farmHealth}
                expressiveness={farm.expressiveness}
                damperPressed={farm.damperPressed}
                isSpamming={farm.isSpamming}
                lastNoteInfo={farm.lastNoteInfo}
                particles={farm.particles}
                onOpenSeedModal={(idx) => setSeedModalPlot(idx)}
                onHarvest={farm.harvestPlot}
                onClearWithered={farm.clearWitheredPlot}
                onApplyNutritionDrink={farm.applyNutritionDrink}
                onGoToShop={() => setActiveTab('shop')}
                isRecording={farm.isRecording}
                recordingElapsedMs={farm.recordingElapsedMs}
                recordingNoteCount={farm.recordingNoteCount}
                recordingCount={farm.state.recordings.length}
                onStartRecording={farm.startRecording}
                onStopRecording={farm.stopRecording}
                onGoToLog={() => setActiveTab('log')}
              />
            </div>
          )}

          {activeTab === 'market' && (
            <MarketTab
              basket={farm.state.basket}
              boomingCrops={farm.boomingCrops}
              todayKey={farm.todayKey}
              worldSellMult={farm.worldBonuses.sellMult}
              worldSellPct={farm.worldBonuses.sellPct}
              onSellItem={farm.sellBasketItem}
              onSellAll={farm.sellAllBasket}
            />
          )}

          {activeTab === 'world' && (
            <WorldTab
              coins={farm.state.coins}
              unlockedDestinations={farm.state.unlockedDestinations}
              currentDestination={farm.state.currentDestination}
              worldBonuses={farm.worldBonuses}
              onTravel={farm.travelToDestination}
            />
          )}

          {activeTab === 'shop' && (
            <ShopTab
              coins={farm.state.coins}
              unlockedPlots={farm.state.unlockedPlots}
              nextPlotPrice={farm.nextPlotPrice}
              seeds={farm.state.seeds}
              nutritionDrinksOwned={farm.state.nutritionDrinksOwned}
              onBuySeed={farm.buySeed}
              onExpandPlot={farm.expandPlot}
              onBuyProtection={farm.buyProtection}
              onBuyNutritionDrink={farm.buyNutritionDrink}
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
              onPlayRecording={farm.playRecording}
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

        {/* Bottom 5-Tab Navigation */}
        <nav className="fixed bottom-0 inset-x-0 z-30 pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto max-w-md px-3 pb-2.5 pt-1">
            <div
              className={`grid grid-cols-5 gap-1 rounded-2xl border p-1.5 shadow-lg backdrop-blur-md ${
                isNight
                  ? 'bg-slate-900/92 border-indigo-700/70'
                  : 'bg-amber-50/95 border-amber-200'
              }`}
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                const badgeCount =
                  tab.id === 'market' ? farm.state.basket.length : 0;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (activeTab !== tab.id) playSfx('tap');
                      setActiveTab(tab.id);
                    }}
                    className={`relative flex flex-col items-center justify-center py-2 rounded-xl text-[11px] font-extrabold transition-all ${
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
          onClose={() => setBleModalOpen(false)}
        />
      )}

      {/* Piano Bounce Mini-Game Modal */}
      {bounceGameOpen && (
        <PianoBounceGame
          bleConnected={farm.bleConnected}
          highScore={farm.state.bounceHighScore}
          subscribeNoteOn={farm.subscribeNoteOn}
          onFinishScore={farm.recordBounceHighScore}
          onClose={() => setBounceGameOpen(false)}
        />
      )}

      {/* Mario 15-Stage Adventure / Coin Jump Modals */}
      {marioMode === 'adventure' && (
        <MarioAdventureGame
          bleConnected={farm.bleConnected}
          clearedCodes={farm.state.marioClearedCodes}
          subscribeNoteOn={farm.subscribeNoteOn}
          onClearStage={farm.recordMarioStageClear}
          onSwitchToCoinJump={() => setMarioMode('coin')}
          onClose={() => setMarioMode('closed')}
        />
      )}

      {marioMode === 'coin' && (
        <CoinJumpGame
          bleConnected={farm.bleConnected}
          highScore={farm.state.coinJumpHighScore}
          subscribeNoteOn={farm.subscribeNoteOn}
          onFinishScore={farm.recordCoinJumpHighScore}
          onSwitchToAdventure={() => setMarioMode('adventure')}
          onClose={() => setMarioMode('closed')}
        />
      )}

      {/* Seed Picker Modal */}
      {seedModalPlot !== null && (
        <SeedModal
          plotIndex={seedModalPlot}
          seeds={farm.state.seeds}
          coins={farm.state.coins}
          onSelectSeed={handleSelectSeed}
          onQuickBuyAndPlant={handleQuickBuyAndPlant}
          onClose={() => setSeedModalPlot(null)}
        />
      )}

      {/* Update Notice Modal */}
      {updateNoticeOpen && <UpdateNoticeModal onClose={handleCloseUpdateNotice} />}
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { TopTab, MarketBreadthResponse } from './types';
import { SECTORAL_INDICES } from './data/sectoralIndices';
import { TerminalHeader } from './components/TerminalHeader';
import { TerminalSidebar } from './components/TerminalSidebar';
import { TerminalTickerBar } from './components/TerminalTickerBar';
import { TerminalFooter } from './components/TerminalFooter';
import { Level1Homepage } from './components/Level1Homepage';
import { Level3IndexDetail } from './components/Level3IndexDetail';
import { RRGView } from './components/RRGView';
import { NiftyReturnScatterView } from './components/NiftyReturnScatterView';
import { TerminalNewsReaderView } from './components/TerminalNewsReaderView';
import { TerminalSettingsModal } from './components/TerminalSettingsModal';
import { Loader2, AlertCircle } from 'lucide-react';

export default function App() {
  const [topTab, setTopTab] = useState<TopTab>('HUB');
  const [selectedIndexId, setSelectedIndexId] = useState<string>('NIFTY_50');
  const [breadthData, setBreadthData] = useState<MarketBreadthResponse | null>(null);
  const [loadingBreadth, setLoadingBreadth] = useState<boolean>(false);
  const [breadthError, setBreadthError] = useState<string | null>(null);
  const [commandValue, setCommandValue] = useState<string>('');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [refreshRate, setRefreshRate] = useState<number>(5);

  // Fetch breadth data for the selected index
  const fetchBreadth = useCallback(async (indexId: string, forceRefresh = false) => {
    setLoadingBreadth(true);
    setBreadthError(null);
    try {
      const res = await axios.get(`/api/breadth?index=${indexId}${forceRefresh ? '&refresh=true' : ''}`, {
        timeout: 15000,
      });
      if (res.data?.success && res.data?.data) {
        setBreadthData(res.data.data);
      } else {
        throw new Error(res.data?.error || 'Failed to fetch index breadth data');
      }
    } catch (err: any) {
      console.error(`Error loading breadth for ${indexId}:`, err);
      setBreadthError(err.message || 'Error communicating with quantitative engine');
    } finally {
      setLoadingBreadth(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchBreadth('NIFTY_50');
  }, [fetchBreadth]);

  // Index selector handler
  const handleSelectIndex = (indexId: string) => {
    setSelectedIndexId(indexId);
    fetchBreadth(indexId);
  };

  // Global header refresh handler
  const handleGlobalRefresh = () => {
    if (topTab === 'BREADTH') {
      fetchBreadth(selectedIndexId, true);
    } else {
      fetchBreadth(selectedIndexId, true);
    }
  };

  // Command prompt handler for Bloomberg/Koyfin style fast navigation
  const handleCommandSubmit = (cmd: string) => {
    const raw = cmd.trim().toUpperCase();
    if (!raw) return;

    if (raw === 'HUB' || raw === 'HOME') {
      setTopTab('HUB');
    } else if (raw === 'BREADTH' || raw === 'MB' || raw === 'MARKET BREADTH') {
      setTopTab('BREADTH');
    } else if (raw === 'ROTATION' || raw === 'RRG' || raw === 'SECTOR ROTATION') {
      setTopTab('ROTATION');
    } else if (raw === 'SCATTER' || raw === 'PLOT' || raw === 'RETURN SCATTER') {
      setTopTab('SCATTER');
    } else if (raw === 'NEWS' || raw === 'WIRE') {
      setTopTab('NEWS');
    } else if (raw === 'SETTINGS' || raw === 'CONFIG') {
      setIsSettingsModalOpen(true);
    } else {
      // Check if command matches any index name or keyword
      const matched = SECTORAL_INDICES.find(
        (idx) =>
          idx.id === raw ||
          idx.name.toUpperCase().includes(raw) ||
          idx.shortName.toUpperCase().includes(raw) ||
          idx.ticker.toUpperCase().replace('^', '').includes(raw)
      );

      if (matched) {
        setSelectedIndexId(matched.id);
        fetchBreadth(matched.id);
        setTopTab('BREADTH');
      }
    }

    setCommandValue('');
  };

  const currentIndexDef =
    SECTORAL_INDICES.find((s) => s.id === selectedIndexId) || SECTORAL_INDICES[0];

  return (
    <div className="h-screen w-screen bg-[#000000] text-[#e3e2e2] font-mono flex flex-col overflow-hidden select-none">
      {/* 1. Institutional Brutalist Header */}
      <TerminalHeader
        currentTab={topTab}
        onTabChange={setTopTab}
        commandValue={commandValue}
        onCommandChange={setCommandValue}
        onCommandSubmit={handleCommandSubmit}
        onRefresh={handleGlobalRefresh}
        loading={loadingBreadth}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
      />

      {/* 2. Indian Market Continuous Ticker Marquee */}
      <TerminalTickerBar />

      {/* 3. Main Dynamic Terminal Canvas with Vertical Sidebar (Matching screen.png) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Brutalist Navigation Sidebar */}
        <TerminalSidebar
          currentTab={topTab}
          onTabChange={setTopTab}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
        />

        {/* Dynamic Main Workspace */}
        <main className="flex-1 overflow-y-auto bg-[#000000] flex flex-col relative">
          {topTab === 'HUB' && (
            <Level1Homepage
              onEnterBreadth={() => setTopTab('BREADTH')}
              onEnterRotation={() => setTopTab('ROTATION')}
              onEnterScatter={() => setTopTab('SCATTER')}
              onEnterNews={() => setTopTab('NEWS')}
            />
          )}

          {topTab === 'BREADTH' && (
            <>
              {breadthData ? (
                <Level3IndexDetail
                  data={breadthData}
                  loading={loadingBreadth}
                  onRefresh={() => fetchBreadth(selectedIndexId, true)}
                  onBackHome={() => setTopTab('HUB')}
                  onSelectIndex={handleSelectIndex}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4 text-center">
                  {loadingBreadth ? (
                    <div className="space-y-3">
                      <Loader2 className="w-8 h-8 text-[#ffb800] animate-spin mx-auto" />
                      <p className="text-xs text-[#ffb800] font-mono tracking-wider">
                        &gt; INITIALIZING QUANTITATIVE BREADTH ENGINE // SYNCHRONIZING {currentIndexDef.name}...
                      </p>
                      <p className="text-[10px] text-[#808080]">
                        Calculating EMA 9, 20, 50, 100, 200 & Advance/Decline across {currentIndexDef.stocks.length} constituents
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-w-md bg-[#0a0a0a] border border-[#ff3b30] p-6">
                      <AlertCircle className="w-6 h-6 text-[#ff3b30] mx-auto" />
                      <p className="text-xs text-[#ff3b30] font-bold uppercase">
                        TELEMETRY_SYNC_TIMEOUT: {breadthError || 'Data unavailable for this index.'}
                      </p>
                      <button
                        onClick={() => fetchBreadth(selectedIndexId, true)}
                        className="px-4 py-2 bg-[#ffb800] text-black font-bold text-xs uppercase hover:bg-[#ffdca1] transition-colors cursor-pointer"
                      >
                        [ RETRY SYNC ]
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {topTab === 'ROTATION' && (
            <RRGView onBack={() => setTopTab('HUB')} />
          )}

          {topTab === 'SCATTER' && (
            <NiftyReturnScatterView onBack={() => setTopTab('HUB')} />
          )}

          {topTab === 'NEWS' && (
            <TerminalNewsReaderView onSelectStock={handleSelectIndex} />
          )}
        </main>
      </div>

      {/* 4. Terminal Bottom Telemetry Footer */}
      <TerminalFooter
        currentIndexName={currentIndexDef.name}
        totalStocks={currentIndexDef.stocks.length}
      />

      {/* 5. Terminal Settings Modal */}
      <TerminalSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        refreshRate={refreshRate}
        onRefreshRateChange={setRefreshRate}
      />
    </div>
  );
}

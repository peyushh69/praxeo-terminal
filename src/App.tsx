import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { TopTab, MarketBreadthResponse } from './types';
import { SECTORAL_INDICES } from './data/sectoralIndices';
import { TerminalHeader } from './components/TerminalHeader';
import { TerminalTickerBar } from './components/TerminalTickerBar';
import { Level1Homepage } from './components/Level1Homepage';
import { Level3IndexDetail } from './components/Level3IndexDetail';
import { RRGView } from './components/RRGView';
import { NiftyReturnScatterView } from './components/NiftyReturnScatterView';
import { TerminalNewsReaderView } from './components/TerminalNewsReaderView';
import { QuantScreenerView } from './components/QuantScreenerView';
import { Loader2, AlertCircle } from 'lucide-react';

export default function App() {
  const [topTab, setTopTab] = useState<TopTab>('HUB');
  const [selectedIndexId, setSelectedIndexId] = useState<string>('NIFTY_50');
  const [breadthData, setBreadthData] = useState<MarketBreadthResponse | null>(null);
  const [loadingBreadth, setLoadingBreadth] = useState<boolean>(false);
  const [breadthError, setBreadthError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState<number>(0);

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
        throw new Error(res.data?.error || 'Failed to load breadth data');
      }
    } catch (err: any) {
      setBreadthError(err.message || 'Unable to load breadth data');
    } finally {
      setLoadingBreadth(false);
    }
  }, []);

  useEffect(() => {
    fetchBreadth('NIFTY_50');
  }, [fetchBreadth]);

  const handleSelectIndex = (indexId: string) => {
    setSelectedIndexId(indexId);
    fetchBreadth(indexId);
  };

  const handleGlobalRefresh = () => {
    setRefreshNonce((n) => n + 1);
    if (topTab === 'BREADTH') {
      fetchBreadth(selectedIndexId, true);
    }
  };

  const currentIndexDef =
    SECTORAL_INDICES.find((s) => s.id === selectedIndexId) || SECTORAL_INDICES[0];

  return (
    <div className="h-screen w-screen bg-[#09090b] text-[#f4f4f5] flex flex-col overflow-hidden">
      {/* Single-Row Minimal Navigation Header */}
      <TerminalHeader
        currentTab={topTab}
        onTabChange={setTopTab}
        onRefresh={handleGlobalRefresh}
        loading={loadingBreadth}
      />

      {/* Live Index Ticker Tape */}
      <TerminalTickerBar />

      {/* Main Content Canvas */}
      <main className="flex-1 overflow-y-auto bg-[#09090b] flex flex-col relative">
        {topTab === 'HUB' && (
          <Level1Homepage
            key={`hub-${refreshNonce}`}
            onEnterBreadth={() => setTopTab('BREADTH')}
            onEnterRotation={() => setTopTab('ROTATION')}
            onEnterScatter={() => setTopTab('SCATTER')}
            onEnterNews={() => setTopTab('NEWS')}
          />
        )}

        {topTab === 'SCREENER' && <QuantScreenerView key={`scr-${refreshNonce}`} />}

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
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                {loadingBreadth ? (
                  <div className="space-y-3">
                    <Loader2 className="w-6 h-6 text-[#f59e0b] animate-spin mx-auto" />
                    <p className="text-xs text-[#a1a1aa]">
                      Loading {currentIndexDef.name} breadth...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-w-sm bg-[#111114] border border-[#27272a] p-6">
                    <AlertCircle className="w-5 h-5 text-[#ef4444] mx-auto" />
                    <p className="text-xs text-[#d4d4d8]">
                      {breadthError || 'Data unavailable for this index.'}
                    </p>
                    <button
                      onClick={() => fetchBreadth(selectedIndexId, true)}
                      className="px-4 py-1.5 bg-[#f59e0b] text-black font-semibold text-xs hover:bg-[#fbbf24] transition-colors cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {topTab === 'ROTATION' && <RRGView onBack={() => setTopTab('HUB')} />}

        {topTab === 'SCATTER' && <NiftyReturnScatterView onBack={() => setTopTab('HUB')} />}

        {topTab === 'NEWS' && <TerminalNewsReaderView onSelectStock={handleSelectIndex} />}
      </main>
    </div>
  );
}

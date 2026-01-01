
import React, { useState, useEffect, useCallback } from 'react';
import { Card, SimulationResult, Rank, Suit } from './pokerTypes';
import { runMonteCarlo } from './pokerEngine';
import { GoogleGenAI } from "@google/genai";

const RANKS: Rank[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
const SUITS: {id: Suit, symbol: string, color: string, name: string}[] = [
  { id: 's', symbol: '♠', color: 'text-gray-900', name: 'Spades' },
  { id: 'h', symbol: '♥', color: 'text-red-600', name: 'Hearts' },
  { id: 'd', symbol: '♦', color: 'text-blue-600', name: 'Diamonds' },
  { id: 'c', symbol: '♣', color: 'text-green-700', name: 'Clubs' }
];

const App: React.FC = () => {
  const [hand, setHand] = useState<[Card | null, Card | null]>([null, null]);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string>("");
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);

  const calculate = useCallback(async () => {
    if (!hand[0] || !hand[1]) return;
    
    setIsSimulating(true);
    // Use a short timeout to let the UI update before heavy calc
    setTimeout(async () => {
      const result = runMonteCarlo([hand[0]!, hand[1]!], 1, 1500);
      setSimResult(result);
      setIsSimulating(false);
      
      // Get AI Advice
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `你是德州撲克大師。玩家目前手牌是 ${hand[0]!.rank}${hand[0]!.suit} 和 ${hand[1]!.rank}${hand[1]!.suit}。蒙地卡羅模擬勝率為 ${result.winRate.toFixed(1)}%。請提供簡短且專業的策略建議（加注、跟注或棄牌），並解釋原因。繁體中文。`;
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: prompt
        });
        setAiAdvice(response.text || "無法獲取 AI 建議。");
      } catch (err) {
        setAiAdvice("AI 教練暫時離線。基於數據：勝率過低建議棄牌，高於 60% 建議激進加注。");
      }
    }, 100);
  }, [hand]);

  const selectCard = (rank: Rank, suit: Suit) => {
    const newHand = [...hand] as [Card | null, Card | null];
    newHand[activeSlot] = { rank, suit };
    setHand(newHand);
    if (activeSlot === 0) setActiveSlot(1);
  };

  const clearHand = () => {
    setHand([null, null]);
    setSimResult(null);
    setAiAdvice("");
    setActiveSlot(0);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 lg:p-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-yellow-500 drop-shadow-md mb-2">AceCoach Poker</h1>
        <p className="text-gray-400">專業德州撲克蒙地卡羅模擬器與 AI 教練</p>
      </header>

      <main className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Table & Interaction */}
        <div className="poker-felt rounded-[3rem] p-8 border-8 border-amber-900 shadow-2xl flex flex-col items-center justify-between min-h-[500px]">
          <div className="text-white/30 font-bold text-2xl tracking-widest uppercase mb-12">Poker Table</div>
          
          <div className="flex gap-6 mb-12">
            {[0, 1].map(idx => (
              <div 
                key={idx}
                onClick={() => setActiveSlot(idx as 0 | 1)}
                className={`w-24 h-36 rounded-xl border-4 flex flex-col items-center justify-center cursor-pointer transition-all ${
                  activeSlot === idx ? 'border-yellow-400 scale-105 shadow-yellow-400/50 shadow-lg' : 'border-white/20 bg-black/20 hover:border-white/40'
                } ${hand[idx] ? 'bg-white' : ''}`}
              >
                {hand[idx] ? (
                  <div className={`text-center ${SUITS.find(s => s.id === hand[idx]!.suit)?.color}`}>
                    <div className="text-3xl font-bold">{hand[idx]!.rank}</div>
                    <div className="text-4xl">{SUITS.find(s => s.id === hand[idx]!.suit)?.symbol}</div>
                  </div>
                ) : (
                  <div className="text-white/20 text-4xl">+</div>
                )}
                <div className="absolute -bottom-8 text-xs text-white/50 uppercase tracking-tighter">
                  {idx === 0 ? 'Hole 1' : 'Hole 2'}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-4 w-full justify-center">
            <button 
              onClick={calculate}
              disabled={!hand[0] || !hand[1] || isSimulating}
              className={`px-8 py-3 rounded-full font-bold text-lg shadow-lg transition-all ${
                !hand[0] || !hand[1] || isSimulating 
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                : 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black active:scale-95'
              }`}
            >
              {isSimulating ? '模擬中...' : '開始計算勝率'}
            </button>
            <button 
              onClick={clearHand}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-full font-semibold transition-colors"
            >
              重置
            </button>
          </div>
        </div>

        {/* Right: Controls & Advice */}
        <div className="flex flex-col gap-6">
          {/* Card Selector Panel */}
          <div className="bg-gray-800 rounded-3xl p-6 shadow-xl border border-gray-700">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="w-2 h-6 bg-yellow-500 rounded-full"></span>
              選擇手牌
            </h2>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {SUITS.map(suit => (
                <div key={suit.id} className="flex flex-col gap-1">
                  <div className={`text-center font-bold text-xs mb-1 ${suit.color}`}>{suit.name}</div>
                  {RANKS.map(rank => {
                    const isSelected = hand.some(c => c?.rank === rank && c?.suit === suit.id);
                    return (
                      <button
                        key={`${rank}${suit.id}`}
                        onClick={() => selectCard(rank, suit.id)}
                        disabled={isSelected}
                        className={`py-1 text-sm rounded transition-all ${
                          isSelected 
                          ? 'bg-gray-900 text-gray-700 cursor-not-allowed' 
                          : 'bg-gray-700 hover:bg-yellow-500 hover:text-black active:scale-90'
                        }`}
                      >
                        {rank}{suit.symbol}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 italic">點擊上方卡槽切換輸入位置</p>
          </div>

          {/* Results & AI Advice */}
          {simResult && (
            <div className="bg-gray-800 rounded-3xl p-6 shadow-xl border border-gray-700 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-black/20 p-4 rounded-2xl border border-white/5">
                  <div className="text-gray-400 text-xs uppercase mb-1">勝率 (Win)</div>
                  <div className="text-3xl font-bold text-green-400">{simResult.winRate.toFixed(1)}%</div>
                </div>
                <div className="bg-black/20 p-4 rounded-2xl border border-white/5">
                  <div className="text-gray-400 text-xs uppercase mb-1">平局 (Draw)</div>
                  <div className="text-3xl font-bold text-blue-400">{simResult.drawRate.toFixed(1)}%</div>
                </div>
              </div>

              <div className="border-t border-gray-700 pt-6">
                <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-yellow-500">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  教練戰略分析
                </h3>
                {aiAdvice ? (
                  <div className="text-gray-300 leading-relaxed space-y-2 whitespace-pre-wrap text-sm">
                    {aiAdvice}
                  </div>
                ) : (
                  <div className="flex gap-1 items-center text-gray-500 animate-pulse">
                    <div className="w-1.5 h-1.5 bg-gray-500 rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-gray-500 rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-gray-500 rounded-full"></div>
                    <span className="ml-2">分析中...</span>
                  </div>
                )}
              </div>
              
              <div className="mt-6 flex gap-2">
                <div className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider ${
                  simResult.winRate > 60 ? 'bg-green-500/20 text-green-400' :
                  simResult.winRate > 35 ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-red-500/20 text-red-400'
                }`}>
                  建議動作：{simResult.winRate > 60 ? '加注 (Raise)' : simResult.winRate > 35 ? '跟注 (Call/Check)' : '棄牌 (Fold)'}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="mt-auto py-8 text-gray-600 text-xs">
        <p>© 2024 AceCoach Poker Simulator - 使用 1500 次蒙地卡羅模擬運算</p>
      </footer>
    </div>
  );
};

export default App;

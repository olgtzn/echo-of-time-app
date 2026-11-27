import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Heart,
  Sparkles,
  Trophy,
  PlayCircle,
  RefreshCw,
  Crown,
  Share2,
  Clock,
  FastForward,
  Zap,
} from 'lucide-react';
import { Empire, PlayerProgress, WorldGeoJSON } from '../types';
import { WorldMap } from './WorldMap';
import { sfx } from '../utils/sound';
import { getRank, getTodayKey, haversineKm } from '../utils/progress';
import { shareVisualScoreCard } from '../utils/shareCard';
import { isNativeAdMobAvailable, showAdMobInterstitial, showAdMobRewarded } from '../utils/admob';

interface Props {
  empires: Empire[];
  totalEmpiresCount?: number;
  world: WorldGeoJSON | null;
  isPro: boolean;
  progress: PlayerProgress;
  onGainXp: (amount: number, conqueredEmpireId?: string) => void;
  onUpdateProgress: (patch: Partial<PlayerProgress>) => void;
  onOpenPro: () => void;
}

type GameMode = 'borders' | 'countries' | 'bigger' | 'pindrop' | 'chrono' | 'daily';

type QuizFilterKey =
  | 'all'
  | 'ancient'
  | 'medieval'
  | 'modern'
  | 'me'
  | 'eu'
  | 'asia'
  | 'afam';

const QUIZ_FILTERS: { key: QuizFilterKey; label: string; match: (e: Empire) => boolean }[] = [
  { key: 'all', label: '🌍 All Eras', match: () => true },
  { key: 'ancient', label: '🏛️ Ancient (≤500 AD)', match: (e) => e.peakYear <= 500 },
  { key: 'medieval', label: '⚔️ Medieval (500–1499)', match: (e) => e.peakYear > 500 && e.peakYear < 1500 },
  { key: 'modern', label: '🧭 Modern (1500+)', match: (e) => e.peakYear >= 1500 },
  { key: 'me', label: '🌙 Mid-East & Turkic', match: (e) => e.region === 'Middle East & Turkic' },
  { key: 'eu', label: '🏰 Europe & Britain', match: (e) => e.region === 'Europe & Britain' },
  { key: 'asia', label: '🐉 Asia', match: (e) => e.region === 'Asia' },
  { key: 'afam', label: '🌎 Africa & Americas', match: (e) => e.region === 'Africa' || e.region === 'Americas' },
];

const SPEED_BONUS_SECONDS = 10;

export const QuizMode: React.FC<Props> = ({
  empires,
  totalEmpiresCount = 60,
  world,
  isPro,
  progress,
  onGainXp,
  onUpdateProgress,
  onOpenPro,
}) => {
  const [mode, setMode] = useState<GameMode>('borders');
  const [quizFilter, setQuizFilter] = useState<QuizFilterKey>('all');
  const [round, setRound] = useState(0);
  const [completedTurns, setCompletedTurns] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [selected, setSelected] = useState<string | null>(null);
  const [eliminated, setEliminated] = useState<string[]>([]);

  // Non-punishing 10s Speed Bonus timer (awards +20 XP if fast, NEVER removes hearts!)
  const [speedLeft, setSpeedLeft] = useState(SPEED_BONUS_SECONDS);
  const [earnedSpeedBonus, setEarnedSpeedBonus] = useState(false);

  // Bigger or Smaller
  const [biggerIdx, setBiggerIdx] = useState(0);
  const [biggerStreak, setBiggerStreak] = useState(0);
  const [biggerReveal, setBiggerReveal] = useState<'win' | 'lose' | null>(null);

  // Pin Drop
  const [droppedPin, setDroppedPin] = useState<[number, number] | null>(null);
  const [pinDistance, setPinDistance] = useState<number | null>(null);

  // Chronology Rush
  const [chronoPicked, setChronoPicked] = useState<string[]>([]);
  const [chronoTimeLeft, setChronoTimeLeft] = useState(18);
  const [chronoStatus, setChronoStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  // Daily Mystery
  const [dailyClues, setDailyClues] = useState(1);
  const [dailyGuesses, setDailyGuesses] = useState<string[]>([]);
  const [dailyInput, setDailyInput] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  // Realistic Native Google AdMob + Web/Offline Fallback
  const [adModal, setAdModal] = useState<'hint' | 'life' | 'biggerSave' | 'interstitial' | null>(null);
  const [adCountdown, setAdCountdown] = useState(0);
  const [adBusy, setAdBusy] = useState(false);

  const filteredPool = useMemo(() => {
    const def = QUIZ_FILTERS.find((f) => f.key === quizFilter);
    const matched = def ? empires.filter(def.match) : empires;
    return matched.length > 0 ? matched : empires;
  }, [empires, quizFilter]);

  // Reset non-punishing Speed Bonus bar on each fresh question
  useEffect(() => {
    setSpeedLeft(SPEED_BONUS_SECONDS);
    setEarnedSpeedBonus(false);
  }, [round, biggerIdx, mode, quizFilter]);

  useEffect(() => {
    const activeQuestion =
      ((mode === 'borders' || mode === 'countries') && !selected && lives > 0) ||
      (mode === 'bigger' && !biggerReveal);
    if (!activeQuestion || adModal || speedLeft <= 0) return;
    const id = setTimeout(() => setSpeedLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(id);
  }, [mode, selected, lives, biggerReveal, adModal, speedLeft]);

  const question = useMemo(() => {
    if (empires.length < 4 || filteredPool.length === 0) return null;
    const targetIdx = (round * 7 + 3) % filteredPool.length;
    const target = filteredPool[targetIdx];

    if (mode === 'borders') {
      const distractorSource = filteredPool.length >= 4 ? filteredPool : empires;
      const distractors = distractorSource
        .filter((e) => e.id !== target.id)
        .sort(
          (a, b) =>
            ((a.name.length * 13 + round * 5) % 19) - ((b.name.length * 13 + round * 5) % 19)
        )
        .slice(0, 3);
      const options = [target, ...distractors].sort((a, b) => a.name.localeCompare(b.name));
      return {
        target,
        prompt: `Which empire reached these glowing borders around ${target.peakYearLabel}?`,
        correctValue: target.id,
        options: options.map((o) => ({ id: o.id, label: o.name, sub: o.region })),
      };
    } else {
      const actual = target.modernCountries.length;
      const rawNums = Array.from(
        new Set([
          actual,
          Math.max(1, actual + 6),
          Math.max(2, actual - Math.max(3, Math.floor(actual * 0.35))),
          actual + 13,
        ])
      ).slice(0, 4);
      while (rawNums.length < 4) rawNums.push(actual + rawNums.length * 4);
      rawNums.sort((a, b) => a - b);
      return {
        target,
        prompt: `How many modern countries overlap with the ${target.name} (${target.peakYearLabel})?`,
        correctValue: String(actual),
        options: rawNums.map((n) => ({
          id: String(n),
          label: `${n} Countries Today`,
          sub: 'Modern overlap',
        })),
      };
    }
  }, [empires, filteredPool, round, mode]);

  const biggerPair = useMemo(() => {
    const pool = filteredPool.length >= 2 ? filteredPool : empires;
    if (pool.length < 2) return null;
    const left = pool[(biggerIdx * 5 + 2) % pool.length];
    let right = pool[(biggerIdx * 5 + 9) % pool.length];
    if (right.id === left.id || right.areaNum === left.areaNum) {
      right =
        pool.find((e) => e.id !== left.id && e.areaNum !== left.areaNum) ||
        empires.find((e) => e.id !== left.id && e.areaNum !== left.areaNum) ||
        pool[0];
    }
    return { left, right };
  }, [empires, filteredPool, biggerIdx]);

  const pinTarget = useMemo(() => {
    if (!filteredPool.length) return null;
    return filteredPool[(round * 5 + 4) % filteredPool.length];
  }, [filteredPool, round]);

  const chronoItems = useMemo(() => {
    if (empires.length < 4) return [];
    const pool = filteredPool.length >= 4 ? filteredPool : empires;
    const slice: Empire[] = [];
    const step = (round * 3 + 1) % pool.length;
    const usedYears = new Set<number>();
    for (let i = 0; i < pool.length && slice.length < 4; i++) {
      const cand = pool[(step + i * 6) % pool.length];
      if (!usedYears.has(cand.peakYear)) {
        usedYears.add(cand.peakYear);
        slice.push(cand);
      }
    }
    for (let i = 0; i < empires.length && slice.length < 4; i++) {
      const cand = empires[(step + i * 3) % empires.length];
      if (!usedYears.has(cand.peakYear) && !slice.some((s) => s.id === cand.id)) {
        usedYears.add(cand.peakYear);
        slice.push(cand);
      }
    }
    return slice.sort((a, b) => a.name.localeCompare(b.name));
  }, [empires, filteredPool, round]);

  const chronoSortedIds = useMemo(
    () => [...chronoItems].sort((a, b) => a.peakYear - b.peakYear).map((e) => e.id),
    [chronoItems]
  );

  useEffect(() => {
    if (mode !== 'chrono' || chronoStatus !== 'playing') return;
    if (chronoTimeLeft <= 0) {
      sfx.playWrong();
      setChronoStatus('lost');
      return;
    }
    const t = setTimeout(() => setChronoTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [mode, chronoStatus, chronoTimeLeft]);

  const todayKey = getTodayKey();
  const dailyEmpire = useMemo(() => {
    if (!empires.length) return null;
    const hash = todayKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0);
    return empires[hash % empires.length];
  }, [empires, todayKey]);

  const dailyWon = dailyEmpire && dailyGuesses.includes(dailyEmpire.id);
  const dailyLost = !dailyWon && dailyGuesses.length >= 5;

  const startAd = async (purpose: 'hint' | 'life' | 'biggerSave' | 'interstitial', seconds: number) => {
    if (isPro || adBusy) {
      if (isPro && purpose !== 'interstitial') applyReward(purpose);
      return;
    }

    if (isNativeAdMobAvailable()) {
      setAdBusy(true);
      if (purpose === 'interstitial') {
        const res = await showAdMobInterstitial();
        setAdBusy(false);
        if (res === 'shown') return;
        // If no interstitial fill yet, continue smoothly without interrupting gameplay
        return;
      } else {
        const res = await showAdMobRewarded();
        setAdBusy(false);
        if (res === 'rewarded') {
          applyReward(purpose);
          return;
        }
        if (res === 'dismissed') {
          return;
        }
      }
    }

    setAdModal(purpose);
    setAdCountdown(seconds);
    const timer = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const recordTurnCompleted = () => {
    const next = completedTurns + 1;
    setCompletedTurns(next);
    if (!isPro && next % 5 === 0) {
      startAd('interstitial', 5);
    }
  };

  const applyReward = (purpose: 'hint' | 'life' | 'biggerSave' | 'interstitial') => {
    setAdModal(null);
    sfx.playSelect();
    if (purpose === 'hint' && question) {
      const wrongIds = question.options
        .filter((o) => o.id !== question.correctValue && !eliminated.includes(o.id))
        .slice(0, 2)
        .map((o) => o.id);
      setEliminated((prev) => [...prev, ...wrongIds]);
    } else if (purpose === 'life') {
      setLives(3);
    } else if (purpose === 'biggerSave') {
      setBiggerReveal(null);
      setBiggerIdx((i) => i + 1);
    }
  };

  const handleSelectOption = (optId: string) => {
    if (!question || selected || lives <= 0) return;
    setSelected(optId);
    if (optId === question.correctValue) {
      const nextStreak = streak + 1;
      const fastBonus = speedLeft > 0 ? 20 : 0;
      setEarnedSpeedBonus(fastBonus > 0);
      sfx.playCorrect(nextStreak);
      const gained = 35 + streak * 10 + fastBonus;
      setScore((s) => s + gained * 2);
      setStreak(nextStreak);
      if (nextStreak > progress.bestStreak) {
        onUpdateProgress({ bestStreak: nextStreak });
      }
      onGainXp(gained, question.target.id);
    } else {
      sfx.playWrong();
      setStreak(0);
      setLives((l) => Math.max(0, l - 1));
    }
  };

  const handleBiggerPick = (guess: 'bigger' | 'smaller') => {
    if (!biggerPair || biggerReveal) return;
    const isBigger = biggerPair.right.areaNum >= biggerPair.left.areaNum;
    const correct = (guess === 'bigger' && isBigger) || (guess === 'smaller' && !isBigger);
    if (correct) {
      const next = biggerStreak + 1;
      const fastBonus = speedLeft > 0 ? 15 : 0;
      setEarnedSpeedBonus(fastBonus > 0);
      sfx.playCorrect(next);
      setBiggerReveal('win');
      setBiggerStreak(next);
      setScore((s) => s + 50 + fastBonus * 2);
      const patch: Partial<PlayerProgress> = {};
      if (next > progress.bestBiggerStreak) patch.bestBiggerStreak = next;
      if (next >= 3 && !progress.qBiggerStreak3) patch.qBiggerStreak3 = true;
      if (Object.keys(patch).length) onUpdateProgress(patch);
      onGainXp(25 + fastBonus, biggerPair.right.id);
      recordTurnCompleted();
      setTimeout(() => {
        setBiggerReveal(null);
        setBiggerIdx((i) => i + 1);
      }, 1050);
    } else {
      sfx.playWrong();
      setBiggerReveal('lose');
    }
  };

  const handleDropPin = (coords: [number, number]) => {
    if (!pinTarget || droppedPin) return;
    sfx.playPin();
    setDroppedPin(coords);
    const dist = haversineKm(
      coords[0],
      coords[1],
      pinTarget.capitalCoords[0],
      pinTarget.capitalCoords[1]
    );
    setPinDistance(dist);
    const pts = Math.max(50, Math.round(1000 * Math.exp(-dist / 1600)));
    setScore((s) => s + pts);
    if (dist <= 800 && !progress.qAccuratePin) {
      onUpdateProgress({ qAccuratePin: true });
    }
    if (dist < 1100) {
      sfx.playCorrect(2);
      onGainXp(40, pinTarget.id);
    } else {
      onGainXp(15);
    }
  };

  const handleChronoTap = (empId: string) => {
    if (chronoStatus !== 'playing' || chronoPicked.includes(empId)) return;
    const expectedId = chronoSortedIds[chronoPicked.length];
    if (empId === expectedId) {
      sfx.playSelect();
      const next = [...chronoPicked, empId];
      setChronoPicked(next);
      if (next.length === chronoSortedIds.length) {
        sfx.playFanfare();
        setChronoStatus('won');
        setScore((s) => s + 80 + chronoTimeLeft * 5);
        onGainXp(50, empId);
      }
    } else {
      sfx.playWrong();
      setChronoStatus('lost');
    }
  };

  const submitDailyGuess = (empId: string) => {
    if (!dailyEmpire || dailyWon || dailyLost || dailyGuesses.includes(empId)) return;
    const next = [...dailyGuesses, empId];
    setDailyGuesses(next);
    setDailyInput('');
    if (empId === dailyEmpire.id) {
      sfx.playFanfare();
      onGainXp(100, dailyEmpire.id);
      onUpdateProgress({ dailyCompletedDay: todayKey, dailyAttempts: next.length });
    } else {
      sfx.playWrong();
      setDailyClues((c) => Math.min(5, c + 1));
    }
  };

  const triggerShareCard = async (kind: 'daily' | 'session' | 'bigger') => {
    sfx.playSelect();
    const rank = getRank(progress.xp);
    const best = Math.max(progress.bestStreak, progress.bestBiggerStreak, streak, biggerStreak);
    if (kind === 'daily' && dailyEmpire) {
      const blocks = dailyGuesses
        .map((g) => (g === dailyEmpire.id ? '🟩' : '🟥'))
        .concat(Array(Math.max(0, 5 - dailyGuesses.length)).fill('⬜'))
        .join('');
      const shareText = `⏳ Echo Of Time Daily (${todayKey})\n${blocks} (${dailyGuesses.length}/5)\nCan you guess the Mystery Empire?`;
      const res = await shareVisualScoreCard({
        headline: `Daily Mystery · ${todayKey}`,
        bigValue: dailyWon ? `${dailyGuesses.length} / 5` : 'X / 5',
        subValue: dailyWon ? `Solved: ${dailyEmpire.name}` : 'Daily Mystery Challenge',
        rankBadge: rank.badge,
        rankTitle: rank.title,
        xp: progress.xp,
        conqueredCount: progress.conqueredIds.length,
        totalEmpires: totalEmpiresCount,
        bestStreak: best,
        emojiGrid: blocks,
        shareText,
      });
      setShareFeedback(res === 'shared' ? 'Shared! ✔' : 'Card Saved! ✔');
    } else {
      const headline = kind === 'bigger' ? 'Territory Showdown Record' : 'Imperial Quiz Session';
      const bigVal = kind === 'bigger' ? `${biggerStreak} Streak` : `${score} PTS`;
      const shareText = `⏳ I scored ${score} pts (${progress.conqueredIds.length}/${totalEmpiresCount} Empires Conquered) in Echo Of Time!`;
      const res = await shareVisualScoreCard({
        headline,
        bigValue: bigVal,
        subValue: `${progress.conqueredIds.length} of ${totalEmpiresCount} World Empires Conquered`,
        rankBadge: rank.badge,
        rankTitle: rank.title,
        xp: progress.xp,
        conqueredCount: progress.conqueredIds.length,
        totalEmpires: totalEmpiresCount,
        bestStreak: best,
        shareText,
      });
      setShareFeedback(res === 'shared' ? 'Shared! ✔' : 'Card Saved! ✔');
    }
    setTimeout(() => setShareFeedback(''), 2500);
  };

  const switchMode = (m: GameMode) => {
    sfx.playSelect();
    setMode(m);
    setSelected(null);
    setEliminated([]);
    setDroppedPin(null);
    setPinDistance(null);
    setChronoPicked([]);
    setChronoTimeLeft(18);
    setChronoStatus('playing');
  };

  const activeStreakVal = mode === 'bigger' ? biggerStreak : streak;
  const isComboHot = activeStreakVal >= 3;

  return (
    <div className="quiz-container">
      <div className="game-modes-bar">
        <button
          type="button"
          className={`gmode-btn m-gold ${mode === 'borders' ? 'active' : ''}`}
          onClick={() => switchMode('borders')}
        >
          🗺️ Guess Empire
        </button>
        <button
          type="button"
          className={`gmode-btn m-fire ${mode === 'bigger' ? 'active' : ''}`}
          onClick={() => switchMode('bigger')}
        >
          🔥 Bigger or Smaller?
        </button>
        <button
          type="button"
          className={`gmode-btn m-cyan ${mode === 'pindrop' ? 'active' : ''}`}
          onClick={() => switchMode('pindrop')}
        >
          📍 Pin the Capital
        </button>
        <button
          type="button"
          className={`gmode-btn m-purple ${mode === 'chrono' ? 'active' : ''}`}
          onClick={() => switchMode('chrono')}
        >
          ⏳ Chronology Rush
        </button>
        <button
          type="button"
          className={`gmode-btn m-emerald ${mode === 'countries' ? 'active' : ''}`}
          onClick={() => switchMode('countries')}
        >
          🏳️ Today's Count
        </button>
        <button
          type="button"
          className={`gmode-btn m-rose ${mode === 'daily' ? 'active' : ''}`}
          onClick={() => switchMode('daily')}
        >
          📅 Daily Mystery
        </button>
      </div>

      <div className="quiz-stats-bar">
        <span className="stat-chip gold">
          <Trophy size={13} /> {score} pts
        </span>
        <span className={`stat-chip orange ${isComboHot ? 'combo-hot' : ''}`}>
          <Flame size={13} />{' '}
          {isComboHot ? `${activeStreakVal}x COMBO!` : `Streak: ${activeStreakVal}`} (Best:{' '}
          {mode === 'bigger' ? progress.bestBiggerStreak : progress.bestStreak})
        </span>
        {(mode === 'borders' || mode === 'countries') && (
          <span className="stat-chip red">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart key={i} size={13} fill={i < lives ? '#EF4444' : 'transparent'} color="#EF4444" />
            ))}
          </span>
        )}
        {mode !== 'daily' && (
          <select
            className="quiz-filter-select"
            value={quizFilter}
            onChange={(e) => {
              sfx.playSelect();
              setQuizFilter(e.target.value as QuizFilterKey);
              setSelected(null);
              setEliminated([]);
              setDroppedPin(null);
              setPinDistance(null);
              setChronoPicked([]);
              setChronoTimeLeft(18);
              setChronoStatus('playing');
            }}
            title="Filter quiz questions by historical era or world region"
          >
            {QUIZ_FILTERS.map((f) => {
              const cnt = empires.filter(f.match).length;
              if (cnt === 0) return null;
              return (
                <option key={f.key} value={f.key}>
                  {f.label} ({cnt})
                </option>
              );
            })}
          </select>
        )}
      </div>

      {/* MODE 3: BIGGER OR SMALLER */}
      {mode === 'bigger' && biggerPair && (
        <div className="bigger-arena card">
          {!biggerReveal && (
            <div className="speed-bonus-track" title="Answer within 10s for bonus Speed XP!">
              <div
                className="speed-bonus-fill"
                style={{ width: `${(speedLeft / SPEED_BONUS_SECONDS) * 100}%` }}
              />
            </div>
          )}

          <div className="bigger-header">
            <h3>🔥 Peak Territory Showdown</h3>
            {speedLeft > 0 && !biggerReveal ? (
              <span className="speed-pill">
                <Zap size={11} /> +15 XP ({speedLeft}s)
              </span>
            ) : (
              <span>Record Streak: {progress.bestBiggerStreak}</span>
            )}
          </div>

          <div className="bigger-cards">
            <div className="duel-card left" style={{ borderColor: biggerPair.left.color }}>
              <span className="duel-era">{biggerPair.left.peakYearLabel}</span>
              <h4>{biggerPair.left.name}</h4>
              <p className="duel-cap">Capital: {biggerPair.left.capital}</p>
              <div className="duel-area-big">{biggerPair.left.area}</div>
              <span className="duel-sub">{biggerPair.left.modernCountries.length} modern countries</span>
            </div>

            <div className="vs-circle">VS</div>

            <div className="duel-card right" style={{ borderColor: biggerPair.right.color }}>
              <span className="duel-era">{biggerPair.right.peakYearLabel}</span>
              <h4>{biggerPair.right.name}</h4>
              <p className="duel-cap">Capital: {biggerPair.right.capital}</p>

              {biggerReveal ? (
                <div className={`duel-area-big ${biggerReveal}`}>
                  {biggerPair.right.area} {biggerReveal === 'win' ? (earnedSpeedBonus ? '✔ ⚡' : '✔') : '✖'}
                </div>
              ) : (
                <div className="bigger-btns">
                  <button
                    type="button"
                    className="btn-vibrant green"
                    onClick={() => handleBiggerPick('bigger')}
                  >
                    ▲ BIGGER
                  </button>
                  <button
                    type="button"
                    className="btn-vibrant crimson"
                    onClick={() => handleBiggerPick('smaller')}
                  >
                    ▼ SMALLER
                  </button>
                </div>
              )}
            </div>
          </div>

          {biggerReveal === 'lose' && (
            <div className="bigger-gameover">
              <p>
                <strong>{biggerPair.right.name}</strong> covered <strong>{biggerPair.right.area}</strong>! Save your{' '}
                <strong>{biggerStreak}</strong> streak?
              </p>
              <div className="gameover-actions">
                {biggerStreak > 0 && (
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => startAd('biggerSave', 15)}
                  >
                    <PlayCircle size={17} /> {isPro ? 'Save Streak (Pro)' : 'Watch 15s Ad to Save Streak!'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => triggerShareCard('bigger')}
                >
                  <Share2 size={15} /> {shareFeedback || 'Share Card'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setBiggerStreak(0);
                    setBiggerReveal(null);
                    setBiggerIdx((i) => i + 1);
                  }}
                >
                  Start New Run
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 4: PIN THE CAPITAL */}
      {mode === 'pindrop' && pinTarget && (
        <>
          <div className="pindrop-banner card">
            <div>
              <span className="region-tag">3D GEO-PIN CHALLENGE</span>
              <h3>
                Where was <strong>{pinTarget.capital}</strong> — Capital of the{' '}
                <span className="gold-text">{pinTarget.name}</span> ({pinTarget.peakYearLabel})?
              </h3>
              <p className="muted-sm">Spin the 3D Earth in any direction, then tap/click to drop your pin!</p>
            </div>
            {pinDistance !== null && (
              <div className="pindrop-result">
                <strong>
                  {pinDistance} km away! (+{Math.max(50, Math.round(1000 * Math.exp(-pinDistance / 1600)))} pts)
                </strong>
                <button
                  type="button"
                  className="btn-gold"
                  onClick={() => {
                    recordTurnCompleted();
                    setDroppedPin(null);
                    setPinDistance(null);
                    setRound((r) => r + 1);
                  }}
                >
                  Next Capital →
                </button>
              </div>
            )}
          </div>

          <WorldMap
            world={world}
            empire={droppedPin ? pinTarget : null}
            pinDropMode={!droppedPin}
            droppedPin={droppedPin}
            targetPin={droppedPin ? pinTarget.capitalCoords : null}
            onDropPin={handleDropPin}
          />
        </>
      )}

      {/* MODE 5: CHRONOLOGY RUSH */}
      {mode === 'chrono' && (
        <div className="chrono-arena card">
          <div className="chrono-header">
            <div>
              <span className="region-tag">SPEED TIMELINE CHALLENGE</span>
              <h3>Tap all 4 Empires in order from OLDEST Peak → NEWEST Peak!</h3>
            </div>
            <div className={`chrono-timer ${chronoTimeLeft <= 5 ? 'urgent' : ''}`}>
              <Clock size={16} /> {chronoTimeLeft}s
            </div>
          </div>

          <div className="chrono-grid">
            {chronoItems.map((emp) => {
              const orderIdx = chronoPicked.indexOf(emp.id);
              const done = orderIdx !== -1;
              return (
                <button
                  key={emp.id}
                  type="button"
                  disabled={done || chronoStatus !== 'playing'}
                  className={`chrono-card ${done ? 'picked' : ''}`}
                  style={{ borderLeft: `4px solid ${emp.color}` }}
                  onClick={() => handleChronoTap(emp.id)}
                >
                  <div>
                    <h4>{emp.name}</h4>
                    <span>Capital: {emp.capital}</span>
                  </div>
                  {done || chronoStatus !== 'playing' ? (
                    <strong className="chrono-year">
                      {done ? `#${orderIdx + 1} · ` : ''}
                      {emp.peakYearLabel}
                    </strong>
                  ) : (
                    <span className="tap-badge">TAP</span>
                  )}
                </button>
              );
            })}
          </div>

          {chronoStatus !== 'playing' && (
            <div className="quiz-feedback">
              <strong>
                {chronoStatus === 'won'
                  ? `🎉 Flawless Timeline! +50 XP Earned!`
                  : `⏰ Wrong order or time up! Check the dates above.`}
              </strong>
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  recordTurnCompleted();
                  setChronoPicked([]);
                  setChronoTimeLeft(18);
                  setChronoStatus('playing');
                  setRound((r) => r + 1);
                }}
              >
                Next Timeline Rush →
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 6: DAILY MYSTERY */}
      {mode === 'daily' && dailyEmpire && (
        <div className="daily-arena">
          <WorldMap world={world} empire={dailyEmpire} mysteryMode={!dailyWon && !dailyLost} compact />

          <div className="card daily-card">
            <div className="daily-head">
              <div>
                <span className="region-tag">DAILY MYSTERY #{todayKey}</span>
                <h3>Guess Today's Mystery Empire in 5 Clues!</h3>
              </div>
              <span className="stat-chip gold">{5 - dailyGuesses.length} Guesses Left</span>
            </div>

            <div className="clues-list">
              <div className="clue-row unlocked">
                <span>Clue 1 (Borders):</span> <strong>Spin the 3D Globe above to inspect its silhouette!</strong>
              </div>
              <div className={`clue-row ${dailyClues >= 2 || dailyWon ? 'unlocked' : ''}`}>
                <span>Clue 2 (Region):</span>{' '}
                <strong>{dailyClues >= 2 || dailyWon ? dailyEmpire.region : '🔒 Unlocks after 1st wrong guess'}</strong>
              </div>
              <div className={`clue-row ${dailyClues >= 3 || dailyWon ? 'unlocked' : ''}`}>
                <span>Clue 3 (Peak Era & Size):</span>{' '}
                <strong>
                  {dailyClues >= 3 || dailyWon
                    ? `${dailyEmpire.peakYearLabel} · ${dailyEmpire.area}`
                    : '🔒 Unlocks after 2nd wrong guess'}
                </strong>
              </div>
              <div className={`clue-row ${dailyClues >= 4 || dailyWon ? 'unlocked' : ''}`}>
                <span>Clue 4 (Famous Ruler):</span>{' '}
                <strong>{dailyClues >= 4 || dailyWon ? dailyEmpire.ruler : '🔒 Unlocks after 3rd wrong guess'}</strong>
              </div>
              <div className={`clue-row ${dailyClues >= 5 || dailyWon ? 'unlocked' : ''}`}>
                <span>Clue 5 (Capital):</span>{' '}
                <strong>{dailyClues >= 5 || dailyWon ? dailyEmpire.capital : '🔒 Final clue'}</strong>
              </div>
            </div>

            {!dailyWon && !dailyLost ? (
              <div className="daily-picker">
                <input
                  type="text"
                  placeholder="Type to filter empires..."
                  value={dailyInput}
                  onChange={(e) => setDailyInput(e.target.value)}
                />
                <div className="daily-suggestions">
                  {empires
                    .filter(
                      (e) =>
                        !dailyGuesses.includes(e.id) &&
                        e.name.toLowerCase().includes(dailyInput.toLowerCase())
                    )
                    .slice(0, 6)
                    .map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        className="daily-sug-btn"
                        onClick={() => submitDailyGuess(e.id)}
                      >
                        {e.name}
                      </button>
                    ))}
                </div>
              </div>
            ) : (
              <div className="quiz-feedback">
                <div>
                  <strong>
                    {dailyWon
                      ? `🏆 Solved Today's Mystery: ${dailyEmpire.name}! (+100 XP)`
                      : `Today's Mystery Empire was: ${dailyEmpire.name}`}
                  </strong>
                  <p>{dailyEmpire.hook}</p>
                </div>
                <button type="button" className="btn-gold" onClick={() => triggerShareCard('daily')}>
                  <Share2 size={16} /> {shareFeedback || 'Share Score Card'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODES 1 & 2 */}
      {(mode === 'borders' || mode === 'countries') && question && (
        <>
          {lives <= 0 ? (
            <div className="quiz-gameover card">
              <h3>Out of Hearts!</h3>
              <p>Session Score: {score} pts · Watch a 15s rewarded video to refill 3 hearts!</p>
              <div className="gameover-actions">
                <button type="button" className="btn-gold" onClick={() => startAd('life', 15)}>
                  <PlayCircle size={17} /> {isPro ? 'Refill Hearts (Pro)' : 'Watch 15s Ad to Refill 3 Hearts'}
                </button>
                <button type="button" className="btn-outline" onClick={() => triggerShareCard('session')}>
                  <Share2 size={16} /> {shareFeedback || 'Share Score Card'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setLives(3);
                    setScore(0);
                    setStreak(0);
                    setSelected(null);
                    setRound((r) => r + 1);
                  }}
                >
                  <RefreshCw size={16} /> Restart Run
                </button>
              </div>
            </div>
          ) : (
            <>
              <WorldMap
                world={world}
                empire={question.target}
                showModernOverlay={Boolean(selected && mode === 'countries')}
                mysteryMode={mode === 'borders' && !selected}
                compact
              />

              <div className="quiz-card card">
                {!selected && (
                  <div className="speed-bonus-track" title="Answer within 10s for +20 Speed XP!">
                    <div
                      className="speed-bonus-fill"
                      style={{ width: `${(speedLeft / SPEED_BONUS_SECONDS) * 100}%` }}
                    />
                  </div>
                )}

                <div className="quiz-question-row">
                  <h3>{question.prompt}</h3>
                  <div className="quiz-question-badges">
                    {!selected && speedLeft > 0 && (
                      <span className="speed-pill">
                        <Zap size={11} /> +20 XP ({speedLeft}s)
                      </span>
                    )}
                    {!selected && eliminated.length === 0 && (
                      <button type="button" className="hint-btn" onClick={() => startAd('hint', 15)}>
                        <Sparkles size={14} /> {isPro ? '50/50 Hint (Pro)' : '50/50 Hint (15s Ad)'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="quiz-options">
                  {question.options.map((opt) => {
                    const isEliminated = eliminated.includes(opt.id);
                    const isCorrect = opt.id === question.correctValue;
                    const isPicked = selected === opt.id;
                    let cls = 'quiz-opt';
                    if (selected) {
                      if (isCorrect) cls += ' correct';
                      else if (isPicked) cls += ' wrong';
                    }
                    if (isEliminated) cls += ' eliminated';

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(selected) || isEliminated}
                        className={cls}
                        onClick={() => handleSelectOption(opt.id)}
                      >
                        <span className="opt-title">{opt.label}</span>
                        {mode === 'borders' && <span className="opt-sub">{opt.sub}</span>}
                      </button>
                    );
                  })}
                </div>

                {selected && (
                  <div className="quiz-feedback">
                    <div>
                      <strong>
                        {selected === question.correctValue
                          ? `✔ Correct!${earnedSpeedBonus ? ' ⚡ +20 Speed XP!' : ''} Territory Conquered!`
                          : `✖ It was ${question.target.name}`}
                      </strong>
                      <p>{question.target.hook}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-gold"
                      onClick={() => {
                        recordTurnCompleted();
                        setSelected(null);
                        setEliminated([]);
                        setRound((r) => r + 1);
                      }}
                    >
                      Next Question →
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* AdMob Banner Slot (Native AdMob overlay on Android; preview bar on Web) */}
      {!isPro &&
        (isNativeAdMobAvailable() ? (
          <div className="native-admob-spacer" />
        ) : (
          <div className="admob-banner">
            <span>💰 AdMob Banner · Interstitial Every 5 Rounds</span>
            <button type="button" onClick={onOpenPro}>
              <Crown size={12} /> Remove Ads ($1.99)
            </button>
          </div>
        ))}

      {/* Rewarded & Interstitial Ad Simulation Modal */}
      {adModal && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <span className="ad-tag">
              {adModal === 'interstitial'
                ? '📺 GOOGLE ADMOB INTERSTITIAL AD (EVERY 5 ROUNDS)'
                : '🎬 GOOGLE ADMOB REWARDED VIDEO'}
            </span>
            <h3>
              {adModal === 'hint'
                ? '50/50 Imperial Hint'
                : adModal === 'life'
                ? 'Refill 3 Quiz Hearts'
                : adModal === 'biggerSave'
                ? 'Save Your Showdown Streak'
                : 'Short Break — Supporting Free History Atlas'}
            </h3>
            <p className="modal-sub">
              {adModal === 'interstitial'
                ? 'Upgrade to Echo Of Time PRO to remove all banner & interstitial ads forever.'
                : 'Watch until the timer finishes to claim your free reward.'}
            </p>
            {adCountdown > 0 ? (
              <div className="ad-timer-row">
                <div className="ad-timer">Ad Playing... {adCountdown}s remaining</div>
                <button
                  type="button"
                  className="dev-skip-btn"
                  onClick={() => setAdCountdown(0)}
                >
                  <FastForward size={13} /> Dev Test Skip
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-gold full"
                onClick={() => applyReward(adModal)}
              >
                {adModal === 'interstitial' ? 'Continue Playing →' : '✔ Claim Reward Now'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Trophy,
  Crown,
  Search,
  ChevronLeft,
  ChevronRight,
  Lock,
  Youtube,
  Smartphone,
  Monitor,
  CheckCircle2,
  MapPin,
  Shield,
  Calendar,
  Flag,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Swords,
  Award,
  PlayCircle,
  Info,
  FastForward,
  Clock,
  BookOpen,
  Mail,
} from 'lucide-react';
import { Empire, PlayerProgress, WorldGeoJSON } from './types';
import { WorldMap } from './components/WorldMap';
import { QuizMode } from './components/QuizMode';
import { VaultConquest } from './components/VaultConquest';
import { GuideSupportModal } from './components/GuideSupportModal';
import { sfx } from './utils/sound';
import { checkEmpireAccess, getRank, loadProgress, saveProgress } from './utils/progress';
import { EMPIRE_BATTLES, HistoricBattle } from './data/battles';
import { initAdMob, isNativeAdMobAvailable, showAdMobRewarded, syncAdMobBanner, syncAdMobMute } from './utils/admob';

const REGIONS = [
  { label: 'All', cls: 'reg-all' },
  { label: 'Europe & Britain', cls: 'reg-eu' },
  { label: 'Middle East & Turkic', cls: 'reg-me' },
  { label: 'Asia', cls: 'reg-asia' },
  { label: 'Americas', cls: 'reg-am' },
  { label: 'Africa', cls: 'reg-af' },
];

export const App: React.FC = () => {
  const [world, setWorld] = useState<WorldGeoJSON | null>(null);
  const [empires, setEmpires] = useState<Empire[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'explore' | 'quiz' | 'vault'>('explore');
  const [region, setRegion] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('ottoman');
  const [compareId, setCompareId] = useState<string>('');
  const [detailTab, setDetailTab] = useState<'story' | 'fall' | 'battles' | 'modern'>('story');
  const [showModernOverlay, setShowModernOverlay] = useState(false);
  const [showBattles, setShowBattles] = useState(false);
  const [activeBattle, setActiveBattle] = useState<HistoricBattle | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);

  const [muted, setMuted] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [proPlanChoice, setProPlanChoice] = useState<'monthly' | 'lifetime'>('lifetime');
  const [showProModal, setShowProModal] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [guideTab, setGuideTab] = useState<'tour' | 'rules' | 'ranks' | 'support' | null>(() => {
    try {
        if (!localStorage.getItem('echo_of_time_welcomed_v2')) {
          localStorage.setItem('echo_of_time_welcomed_v2', '1');
          return 'tour';
        }
      } catch { }
      return null;
    });
  const [showQuickStrip, setShowQuickStrip] = useState(true);
  const [restoreToast, setRestoreToast] = useState('');

  const [adUnlockTarget, setAdUnlockTarget] = useState<Empire | null>(null);
  const [adUnlockTimer, setAdUnlockTimer] = useState<number | null>(null);
  const [adLoading, setAdLoading] = useState(false);
  const [phonePreview, setPhonePreview] = useState(false);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const sidebarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/data/world.json').then((r) => r.json()),
      fetch('/data/empires.json').then((r) => r.json()),
    ])
      .then(([w, e]) => {
        setWorld(w);
        setEmpires(e);
        const def = e.find((item: Empire) => item.id === 'ottoman') || e[0];
        if (def) setSelectedId(def.id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    initAdMob();
  }, []);

  useEffect(() => {
    const anyModal = Boolean(showProModal || showLegalModal || guideTab || adUnlockTarget);
    syncAdMobBanner(activeTab === 'quiz' && !isPro && !anyModal);
  }, [activeTab, isPro, showProModal, showLegalModal, guideTab, adUnlockTarget]);

  const gainXp = (amount: number, conqueredEmpireId?: string) => {
    setProgress((prev) => {
      const nextConquered =
        conqueredEmpireId && !prev.conqueredIds.includes(conqueredEmpireId)
          ? [...prev.conqueredIds, conqueredEmpireId]
          : prev.conqueredIds;
      const nextCards =
        conqueredEmpireId && !prev.unlockedCardIds.includes(conqueredEmpireId)
          ? [...prev.unlockedCardIds, conqueredEmpireId]
          : prev.unlockedCardIds;
      return {
        ...prev,
        xp: prev.xp + amount,
        conqueredIds: nextConquered,
        unlockedCardIds: nextCards,
      };
    });
  };

  const updateProgress = (patch: Partial<PlayerProgress>) => {
    setProgress((prev) => ({ ...prev, ...patch }));
  };

  const claimQuestXp = (questId: string, xpReward: number) => {
    setProgress((prev) => {
      if ((prev.qClaimed || []).includes(questId)) return prev;
      return {
        ...prev,
        xp: prev.xp + xpReward,
        qClaimed: [...(prev.qClaimed || []), questId],
      };
    });
  };

  const unlockRandomCard = (): Empire | null => {
    const locked = empires.filter((e) => !progress.unlockedCardIds.includes(e.id));
    if (!locked.length) return null;
    const picked = locked[Math.floor(Math.random() * locked.length)];
    setProgress((prev) => ({
      ...prev,
      unlockedCardIds: [...prev.unlockedCardIds, picked.id],
    }));
    return picked;
  };

  // Watch Rewarded Ad (Native Google AdMob on Android APK/AAB, with clean fallback on Web/Offline)
  const grantEmpireUnlockReward = (target: Empire) => {
    const id = target.id;
    sfx.playFanfare();
    const prevCount = progress.adWatchCounts?.[id] || 0;
    const nextCount = prevCount + 1;
    const expiry24h = Date.now() + 24 * 3600 * 1000;

    setProgress((prev) => ({
      ...prev,
      adWatchCounts: { ...(prev.adWatchCounts || {}), [id]: nextCount },
      tempUnlocks: { ...(prev.tempUnlocks || {}), [id]: expiry24h },
    }));

    setSelectedId(id);
    setAdUnlockTimer(null);
    setAdUnlockTarget(null);
  };

  const startWatchAdUnlock = async () => {
    if (!adUnlockTarget || adLoading) return;
    const target = adUnlockTarget;

    if (isNativeAdMobAvailable()) {
      setAdLoading(true);
      const result = await showAdMobRewarded();
      setAdLoading(false);
      if (result === 'rewarded') {
        grantEmpireUnlockReward(target);
        return;
      }
      if (result === 'dismissed') {
        return; // Closed video early without completing
      }
    }

    // Web preview or offline no-fill fallback timer
    setAdUnlockTimer(15);
    const interval = setInterval(() => {
      setAdUnlockTimer((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const finishAdUnlock = () => {
    if (!adUnlockTarget) return;
    grantEmpireUnlockReward(adUnlockTarget);
  };

  const filteredEmpires = useMemo(() => {
    return empires.filter((e) => {
      const matchRegion = region === 'All' || e.region === region;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.region.toLowerCase().includes(q) ||
        e.capital.toLowerCase().includes(q) ||
        e.ruler.toLowerCase().includes(q) ||
        e.modernCountries.some((c) => c.name.toLowerCase().includes(q));
      return matchRegion && matchSearch;
    });
  }, [empires, region, search]);

  const unlockedEmpires = useMemo(
    () => empires.filter((e) => checkEmpireAccess(e, isPro, progress).unlocked),
    [empires, isPro, progress.adWatchCounts, progress.tempUnlocks]
  );

  const currentEmpire = useMemo(
    () => empires.find((e) => e.id === selectedId) || unlockedEmpires[0] || null,
    [empires, selectedId, unlockedEmpires]
  );

  const currentBattles = useMemo(
    () => (currentEmpire ? EMPIRE_BATTLES[currentEmpire.id] || [] : []),
    [currentEmpire]
  );

  useEffect(() => {
    setActiveBattle(showBattles && currentBattles.length ? currentBattles[0] : null);
  }, [currentEmpire?.id]);

  const compareEmpire = useMemo(
    () => (compareId ? empires.find((e) => e.id === compareId) || null : null),
    [empires, compareId]
  );

  const currentIndex = useMemo(() => {
    if (!currentEmpire) return 0;
    const idx = filteredEmpires.findIndex((e) => e.id === currentEmpire.id);
    return idx >= 0 ? idx : 0;
  }, [filteredEmpires, currentEmpire]);

  const selectEmpire = (emp: Empire) => {
    const access = checkEmpireAccess(emp, isPro, progress);
    if (!access.unlocked) {
      if (emp.tier === 'ad') {
        setAdUnlockTimer(null);
        setAdUnlockTarget(emp);
      } else {
        setShowProModal(true);
      }
      return;
    }
    sfx.playSelect();
    setSelectedId(emp.id);
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + 3,
      qExplored: (prev.qExplored || 0) + 1,
    }));
    if (typeof window !== 'undefined' && (window.innerWidth <= 920 || phonePreview)) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const stepTimeline = (dir: -1 | 1) => {
    const unlocked = filteredEmpires.filter((e) => checkEmpireAccess(e, isPro, progress).unlocked);
    if (!unlocked.length || !currentEmpire) return;
    const idx = unlocked.findIndex((e) => e.id === currentEmpire.id);
    const nextIdx = ((idx >= 0 ? idx : 0) + dir + unlocked.length) % unlocked.length;
    sfx.playSelect();
    setSelectedId(unlocked[nextIdx].id);
  };

  useEffect(() => {
    if (!autoPlay || activeTab !== 'explore') return;
    const id = setInterval(() => stepTimeline(1), 3400);
    return () => clearInterval(id);
  }, [autoPlay, activeTab, currentEmpire?.id, filteredEmpires, isPro, progress.adWatchCounts, progress.tempUnlocks]);

  const toggleMute = () => {
    const nextMuted = !muted;
    sfx.muted = nextMuted;
    setMuted(nextMuted);
    syncAdMobMute(nextMuted);
  };

  const rank = getRank(progress.xp);
  const targetAdsDone = adUnlockTarget ? progress.adWatchCounts?.[adUnlockTarget.id] || 0 : 0;

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <h2>ECHO OF TIME</h2>
        <p>Loading 60 Legendary Empires (1279 BC – 1945 AD)...</p>
      </div>
    );
  }

  return (
    <div className={`outer-stage ${phonePreview ? 'phone-stage' : ''}`}>
      <div className={`app-shell ${phonePreview ? 'phone-frame' : ''}`}>
        {/* Top Header */}
        <header className="app-header">
          <div className="brand">
            <img src="/icon-192.png" alt="Echo Of Time" className="brand-logo-img" />
            <div>
              <h1>ECHO OF TIME</h1>
              <span className="brand-sub">
                {rank.badge} {rank.title} · <strong>{progress.xp} XP</strong> · {unlockedEmpires.length}/{empires.length} Open
              </span>
            </div>
          </div>

          <nav className="main-nav desktop-nav">
            <button
              type="button"
              className={`nav-btn nav-atlas ${activeTab === 'explore' ? 'active' : ''}`}
              onClick={() => {
                sfx.playSelect();
                setActiveTab('explore');
              }}
            >
              <Compass size={16} />
              <span>3D Atlas (60)</span>
            </button>
            <button
              type="button"
              className={`nav-btn nav-quiz ${activeTab === 'quiz' ? 'active' : ''}`}
              onClick={() => {
                sfx.playSelect();
                setAutoPlay(false);
                setActiveTab('quiz');
              }}
            >
              <Trophy size={16} />
              <span>6 Games</span>
            </button>
            <button
              type="button"
              className={`nav-btn nav-vault ${activeTab === 'vault' ? 'active' : ''}`}
              onClick={() => {
                sfx.playSelect();
                setAutoPlay(false);
                setActiveTab('vault');
              }}
            >
              <Award size={16} />
              <span>Conquest & Quests</span>
            </button>
            <button
              type="button"
              className="nav-btn nav-guide"
              onClick={() => {
                sfx.playSelect();
                setGuideTab('tour');
              }}
            >
              <BookOpen size={16} />
              <span>How to Play & Ranks</span>
            </button>
            <button
              type="button"
              className={`nav-btn pro-btn ${isPro ? 'unlocked' : ''}`}
              onClick={() => setShowProModal(true)}
            >
              <Crown size={15} />
              <span>{isPro ? 'PRO ACTIVE' : 'Go Pro'}</span>
            </button>
          </nav>

          <div className="header-right-tools">
            <button
              type="button"
              className="support-pill-btn"
              onClick={() => {
                sfx.playSelect();
                setGuideTab('support');
              }}
              title="Send Feedback, Bug Report, or Billing Question"
            >
              <Mail size={15} />
              <span>Support / Help</span>
            </button>
            <button
              type="button"
              className="icon-tool-btn"
              onClick={toggleMute}
              title={muted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button
              type="button"
              className="icon-tool-btn"
              onClick={() => setShowLegalModal(true)}
              title="Privacy Policy, Data Licenses & Store Info"
            >
              <Info size={16} />
            </button>
            <button
              type="button"
              className="view-toggle-btn"
              onClick={() => setPhonePreview((p) => !p)}
            >
              {phonePreview ? <Monitor size={15} /> : <Smartphone size={15} />}
              <span>{phonePreview ? 'Desktop' : 'Phone View'}</span>
            </button>
          </div>
        </header>

        {/* Always-Clear Visual Quick-Start & Help Banner */}
        {showQuickStrip && (
          <div className="quick-howto-strip">
            <div className="qhs-steps">
              <span className="qhs-badge">HOW IT WORKS:</span>
              <span className="qhs-step"><strong>1.</strong> Spin 3D Globe & Pick Empire</span>
              <span className="qhs-arrow">→</span>
              <span className="qhs-step"><strong>2.</strong> Play 6 Games to Conquer Map</span>
              <span className="qhs-arrow">→</span>
              <span className="qhs-step"><strong>3.</strong> Earn XP Ranks & 60 Ruler Cards</span>
            </div>
            <div className="qhs-actions">
              <button type="button" className="qhs-btn guide" onClick={() => setGuideTab('ranks')}>
                👑 Rank Roadmap & Rules
              </button>
              <button type="button" className="qhs-btn support" onClick={() => setGuideTab('support')}>
                ✉️ Report Issue / Contact
              </button>
              <button
                type="button"
                className="qhs-close"
                onClick={() => setShowQuickStrip(false)}
                title="Hide banner"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: 6 GAME MODES */}
        {activeTab === 'quiz' && (
          <main className="main-quiz">
            <QuizMode
              empires={unlockedEmpires}
              totalEmpiresCount={empires.length}
              world={world}
              isPro={isPro}
              progress={progress}
              onGainXp={gainXp}
              onUpdateProgress={updateProgress}
              onOpenPro={() => setShowProModal(true)}
            />
          </main>
        )}

        {/* TAB 3: WORLD CONQUEST, DAILY QUESTS & RULER CARDS */}
        {activeTab === 'vault' && (
          <main className="main-quiz">
            <VaultConquest
              empires={empires}
              world={world}
              progress={progress}
              onUnlockRandomCard={unlockRandomCard}
              onClaimQuestXp={claimQuestXp}
              onSelectEmpireInAtlas={(id) => {
                const target = empires.find((e) => e.id === id);
                if (target) {
                  setActiveTab('explore');
                  selectEmpire(target);
                }
              }}
            />
          </main>
        )}

        {/* TAB 1: 3D GLOBE ATLAS */}
        {activeTab === 'explore' && (
          <main className="atlas-layout">
            <aside ref={sidebarRef} className="empire-sidebar">
              <div className="search-box">
                <Search size={15} />
                <input
                  type="text"
                  placeholder="Search 60 empires (Göktürk, Egypt, Hun, Japan...)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="region-pills">
                {REGIONS.map((r) => (
                  <button
                    key={r.label}
                    type="button"
                    className={`region-pill ${r.cls} ${region === r.label ? 'active' : ''}`}
                    onClick={() => {
                      sfx.playSelect();
                      setRegion(r.label);
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="empire-list">
                {filteredEmpires.map((emp) => {
                  const access = checkEmpireAccess(emp, isPro, progress);
                  const active = currentEmpire?.id === emp.id;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      className={`empire-item ${active ? 'active' : ''} ${!access.unlocked ? 'locked' : ''}`}
                      onClick={() => selectEmpire(emp)}
                    >
                      <span className="emp-dot" style={{ backgroundColor: emp.color }} />
                      <div className="emp-meta">
                        <span className="emp-name">{emp.name}</span>
                        <span className="emp-era">
                          {emp.peakYearLabel} · ★ {emp.capital}
                        </span>
                      </div>

                      {/* Smart 24h Pass + 0/3 Ad Badge */}
                      {emp.tier === 'ad' && !isPro && access.adsWatched < 3 && (
                        access.isTemp ? (
                          <span className="temp-pass-badge" onClick={(e) => { e.stopPropagation(); setAdUnlockTarget(emp); }}>
                            ⏳ {access.hoursLeft}h · {access.adsWatched}/3
                          </span>
                        ) : (
                          <span className="ad-lock-badge">
                            🎬 {access.adsWatched}/3 AD
                          </span>
                        )
                      )}

                      {!access.unlocked && emp.tier === 'pro' && (
                        <span className="pro-lock">
                          <Lock size={10} /> PRO
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="atlas-main">
              <div className="compare-toolbar card">
                <div className="atlas-quick-row">
                  <Compass size={16} color="#F7C418" />
                  <span>Empire:</span>
                  <select
                    value={currentEmpire?.id || ''}
                    onChange={(e) => {
                      const target = empires.find((x) => x.id === e.target.value);
                      if (target) selectEmpire(target);
                    }}
                  >
                    {empires.map((e) => {
                      const acc = checkEmpireAccess(e, isPro, progress);
                      const tag = acc.unlocked ? '' : e.tier === 'ad' ? ' 🎬 AD' : ' 🔒 PRO';
                      return (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.peakYearLabel}){tag}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    className="jump-search-btn"
                    onClick={() => sidebarRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    title="Filter & Search All 60 Empires"
                  >
                    <Search size={13} />
                    <span>Filter</span>
                  </button>
                </div>

                <div className="compare-select-row">
                  <Swords size={16} color="#06B6D4" />
                  <span>Compare:</span>
                  <select
                    value={compareId}
                    onChange={(e) => {
                      sfx.playSelect();
                      setCompareId(e.target.value);
                    }}
                  >
                    <option value="">— Off (Single Empire) —</option>
                    {unlockedEmpires
                      .filter((e) => e.id !== currentEmpire?.id)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          vs. {e.name} ({e.area})
                        </option>
                      ))}
                  </select>
                </div>

                {currentEmpire && compareEmpire && (
                  <div className="compare-stats-chip">
                    <span style={{ color: currentEmpire.color }}>
                      ● {currentEmpire.name}: <strong>{currentEmpire.area}</strong>
                    </span>
                    <span style={{ color: '#22D3EE' }}>
                      ● {compareEmpire.name}: <strong>{compareEmpire.area}</strong>
                    </span>
                  </div>
                )}
              </div>

              <WorldMap
                world={world}
                empire={currentEmpire}
                compareEmpire={compareEmpire}
                showModernOverlay={showModernOverlay}
                onToggleModernOverlay={() => {
                  sfx.playSelect();
                  setShowModernOverlay((s) => !s);
                }}
                battles={currentBattles}
                showBattles={showBattles}
                onToggleBattles={() => {
                  sfx.playSelect();
                  setShowBattles((prev) => {
                    const next = !prev;
                    setActiveBattle(next && currentBattles.length ? currentBattles[0] : null);
                    return next;
                  });
                }}
                activeBattle={activeBattle}
                onSelectBattle={(b) => {
                  if (b) sfx.playPin();
                  setActiveBattle(b);
                }}
              />

              {filteredEmpires.length > 0 && currentEmpire && (
                <div className="timeline-bar card">
                  <button
                    type="button"
                    className={`autoplay-btn ${autoPlay ? 'playing' : ''}`}
                    onClick={() => setAutoPlay((a) => !a)}
                  >
                    {autoPlay ? <Pause size={15} /> : <Play size={15} />}
                    <span>{autoPlay ? 'Pause' : 'Play Tour'}</span>
                  </button>

                  <button type="button" className="step-btn" onClick={() => stepTimeline(-1)}>
                    <ChevronLeft size={18} />
                  </button>

                  <div className="slider-wrap">
                    <div className="slider-labels">
                      <span>Timeline (1279 BC → 1945 AD)</span>
                      <strong className="gold-text">
                        {currentEmpire.name} · {currentEmpire.peakYearLabel}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, filteredEmpires.length - 1)}
                      value={currentIndex}
                      onChange={(e) => {
                        const target = filteredEmpires[Number(e.target.value)];
                        if (target) selectEmpire(target);
                      }}
                    />
                  </div>

                  <button type="button" className="step-btn" onClick={() => stepTimeline(1)}>
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}

              {currentEmpire && (
                <div className="empire-detail card">
                  <div className="detail-header">
                    <div>
                      <span className="region-tag">{currentEmpire.region}</span>
                      <h2>{currentEmpire.name}</h2>
                      <p className="hook-line">{currentEmpire.hook}</p>
                    </div>
                    <a
                      className="yt-bridge-btn"
                      href={`https://www.youtube.com/@EchooofTime/search?query=${encodeURIComponent(
                        currentEmpire.name
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Youtube size={17} />
                      <span>Watch on @EchooofTime</span>
                    </a>
                  </div>

                  <div className="stats-grid">
                    <div className="stat-box s-amber">
                      <Calendar size={14} color="#FBBF24" />
                      <span>Imperial Era</span>
                      <strong>{currentEmpire.era}</strong>
                    </div>
                    <div className="stat-box s-purple">
                      <Shield size={14} color="#C084FC" />
                      <span>Iconic Ruler</span>
                      <strong>{currentEmpire.ruler}</strong>
                    </div>
                    <div className="stat-box s-cyan">
                      <MapPin size={14} color="#38BDF8" />
                      <span>Capital & Peak Size</span>
                      <strong>
                        ★ {currentEmpire.capital} ({currentEmpire.area})
                      </strong>
                    </div>
                    <div
                      className="stat-box s-emerald highlight"
                      onClick={() => {
                        sfx.playSelect();
                        setDetailTab('modern');
                        setShowModernOverlay(true);
                      }}
                    >
                      <Flag size={14} color="#34D399" />
                      <span>Remains Today</span>
                      <strong>{currentEmpire.modernCountries.length} Countries →</strong>
                    </div>
                  </div>

                  <div className="detail-tabs">
                    <button
                      type="button"
                      className={`dtab-gold ${detailTab === 'story' ? 'active' : ''}`}
                      onClick={() => setDetailTab('story')}
                    >
                      📜 Rise & Glory
                    </button>
                    <button
                      type="button"
                      className={`dtab-crimson ${detailTab === 'fall' ? 'active' : ''}`}
                      onClick={() => setDetailTab('fall')}
                    >
                      ⚔️ How It Fell
                    </button>
                    {currentBattles.length > 0 && (
                      <button
                        type="button"
                        className={`dtab-cyan ${detailTab === 'battles' ? 'active' : ''}`}
                        onClick={() => {
                          sfx.playSelect();
                          setDetailTab('battles');
                          setShowBattles(true);
                          setActiveBattle(currentBattles[0]);
                        }}
                      >
                        🎯 Battles ({currentBattles.length})
                      </button>
                    )}
                    <button
                      type="button"
                      className={`dtab-emerald ${detailTab === 'modern' ? 'active' : ''}`}
                      onClick={() => {
                        setDetailTab('modern');
                        setShowModernOverlay(true);
                      }}
                    >
                      🏳️ Today's Countries ({currentEmpire.modernCountries.length})
                    </button>
                  </div>

                  <div className="detail-body">
                    {detailTab === 'story' && <p>{currentEmpire.story}</p>}
                    {detailTab === 'fall' && <p>{currentEmpire.fall}</p>}
                    {detailTab === 'battles' && (
                      <div className="battles-list">
                        {currentBattles.map((b) => (
                          <div key={b.name} className="battle-item-card">
                            <div className="battle-item-top">
                              <strong>
                                ⚔️ {b.name} <span className="gold-text">({b.year})</span>
                              </strong>
                              <button
                                type="button"
                                className="battle-fly-btn"
                                onClick={() => {
                                  sfx.playPin();
                                  setShowBattles(true);
                                  setActiveBattle(b);
                                  if (typeof window !== 'undefined' && (window.innerWidth <= 920 || phonePreview)) {
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }
                                }}
                              >
                                Locate on 3D Globe ↑
                              </button>
                            </div>
                            <p>{b.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {detailTab === 'modern' && (
                      <div className="flags-grid">
                        {currentEmpire.modernCountries.map((c) => (
                          <div key={c.code} className="flag-chip">
                            <img src={`https://flagcdn.com/w40/${c.code}.png`} alt={c.name} loading="lazy" />
                            <span>{c.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          </main>
        )}

        {/* Native Mobile Bottom Navigation Bar (Active in Phone View & Small Screens) */}
        <nav className="mobile-bottom-nav">
          <button
            type="button"
            className={activeTab === 'explore' ? 'active' : ''}
            onClick={() => setActiveTab('explore')}
          >
            <Compass size={19} />
            <span>3D Atlas</span>
          </button>
          <button
            type="button"
            className={activeTab === 'quiz' ? 'active' : ''}
            onClick={() => {
              setAutoPlay(false);
              setActiveTab('quiz');
            }}
          >
            <Trophy size={19} />
            <span>Games</span>
          </button>
          <button
            type="button"
            className={activeTab === 'vault' ? 'active' : ''}
            onClick={() => {
              setAutoPlay(false);
              setActiveTab('vault');
            }}
          >
            <Award size={19} />
            <span>Quests</span>
          </button>
          <button type="button" onClick={() => setGuideTab('tour')}>
            <BookOpen size={19} />
            <span>Guide</span>
          </button>
          <button type="button" className="support-tab" onClick={() => setGuideTab('support')}>
            <Mail size={19} />
            <span>Support</span>
          </button>
          <button type="button" className="pro-tab" onClick={() => setShowProModal(true)}>
            <Crown size={19} />
            <span>{isPro ? 'PRO' : 'Upgrade'}</span>
          </button>
        </nav>

        {/* TIER 2 MODAL: DUAL 24H PASS + 3-AD PERMANENT UNLOCK (NO FREE XP BYPASS!) */}
        {adUnlockTarget && (
          <div className="modal-backdrop" onClick={() => adUnlockTimer === null && setAdUnlockTarget(null)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <span className="ad-tag">🎬 REWARDED EMPIRE ACCESS ({targetAdsDone}/3 ADS WATCHED)</span>
              <h3>{adUnlockTarget.name}</h3>
              <p className="modal-sub">
                {adUnlockTarget.peakYearLabel} · Capital: {adUnlockTarget.capital} · {adUnlockTarget.area}
              </p>

              {/* 3-Step Permanent Progress Bar */}
              <div className="ad-progress-box">
                <div className="ad-progress-labels">
                  <span>
                    <Clock size={13} style={{ verticalAlign: 'middle' }} /> 1 Ad = <strong>24-Hour Pass</strong>
                  </span>
                  <span className="gold-text">
                    3 Ads = <strong>Permanent Unlock ({targetAdsDone}/3)</strong>
                  </span>
                </div>
                <div className="ad-steps-bar">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className={`ad-step-seg ${idx < targetAdsDone ? 'filled' : ''}`} />
                  ))}
                </div>
              </div>

              {adUnlockTimer !== null ? (
                adUnlockTimer > 0 ? (
                  <div className="ad-timer-row">
                    <div className="ad-timer">🎬 Full AdMob Video Playing... {adUnlockTimer}s left</div>
                    <button
                      type="button"
                      className="dev-skip-btn"
                      onClick={() => setAdUnlockTimer(0)}
                    >
                      <FastForward size={13} /> Dev Test Skip
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn-gold full" onClick={finishAdUnlock}>
                    {targetAdsDone + 1 >= 3
                      ? `🎉 3/3 Complete — Unlock ${adUnlockTarget.name} Forever!`
                      : `✔ Claim 24-Hour Pass (${targetAdsDone + 1}/3 Toward Permanent)`}
                  </button>
                )
              ) : (
                <div className="unlock-options-stack">
                  <button
                    type="button"
                    className="btn-vibrant green full-btn"
                    disabled={adLoading}
                    onClick={startWatchAdUnlock}
                  >
                    <PlayCircle size={18} />
                    {adLoading
                      ? 'Loading AdMob Video...'
                      : targetAdsDone === 0
                      ? 'Watch Ad → Get 24h Pass (1/3)'
                      : `Watch Ad → Progress (${targetAdsDone + 1}/3)`}
                  </button>

                  <button
                    type="button"
                    className="btn-gold full"
                    onClick={() => {
                      setAdUnlockTarget(null);
                      setShowProModal(true);
                    }}
                  >
                    <Crown size={16} /> Skip Ads — Unlock All 60 Empires (PRO)
                  </button>

                  <button type="button" className="btn-text full" onClick={() => setAdUnlockTarget(null)}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TIER 3 MODAL: DUAL PRICING ($1.99/MO SUBSCRIPTION vs. $7.99 LIFETIME) + RESTORE PURCHASES */}
        {showProModal && (
          <div className="modal-backdrop" onClick={() => setShowProModal(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="pro-badge-header">
                <Crown size={26} color="#F7C418" />
                <h3>Echo Of Time PRO</h3>
              </div>
              <p className="modal-sub">Unlock all 60 Legendary Empires & play 100% ad-free forever.</p>

              {/* Dual Pricing Cards */}
              <div className="pricing-cards">
                <button
                  type="button"
                  className={`price-card ${proPlanChoice === 'monthly' ? 'selected' : ''}`}
                  onClick={() => setProPlanChoice('monthly')}
                >
                  <span className="p-title">Monthly Pass</span>
                  <strong className="p-amount">$1.99</strong>
                  <span className="p-sub">per month · cancel anytime</span>
                </button>

                <button
                  type="button"
                  className={`price-card popular ${proPlanChoice === 'lifetime' ? 'selected' : ''}`}
                  onClick={() => setProPlanChoice('lifetime')}
                >
                  <span className="pop-ribbon">BEST VALUE</span>
                  <span className="p-title">Lifetime Edition</span>
                  <strong className="p-amount">$7.99</strong>
                  <span className="p-sub">one-time payment forever</span>
                </button>
              </div>

              <ul className="pro-perks">
                <li>
                  <CheckCircle2 size={16} color="#3DD68C" />
                  <span>
                    Instant access to <strong>all 60 Empires</strong> (15 Pro Exclusives + 20 Ad-Tier Realms)
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} color="#3DD68C" />
                  <span>
                    <strong>Zero Banner &amp; Interstitial Ads</strong> + Instant Streak Saves
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} color="#3DD68C" />
                  <span>Unlimited Quiz Hearts &amp; Complete Offline 3D Atlas</span>
                </li>
              </ul>

              <button
                type="button"
                className="btn-gold full"
                onClick={() => {
                  sfx.playFanfare();
                  setIsPro((prev) => !prev);
                  setShowProModal(false);
                }}
              >
                {isPro
                  ? 'Switch Back to Free Tier (Test Locks & Ads)'
                  : proPlanChoice === 'monthly'
                    ? 'Subscribe on Google Play — $1.99 / Month'
                    : 'Buy Lifetime Unlock — $7.99'}
              </button>

              <div className="pro-footer-links">
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => setRestoreToast('Google Play Billing: Checking past purchases... No previous receipt found in demo.')}
                >
                  Restore Purchases
                </button>
                <button type="button" className="btn-text" onClick={() => setShowProModal(false)}>
                  Close
                </button>
              </div>
              {restoreToast && <p className="restore-msg">{restoreToast}</p>}
            </div>
          </div>
        )}

        {/* GOOGLE PLAY COMPLIANCE: PRIVACY POLICY & MAP DATA ATTRIBUTION MODAL */}
        {showLegalModal && (
          <div className="modal-backdrop" onClick={() => setShowLegalModal(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <span className="ad-tag">GOOGLE PLAY COMPLIANCE & CREDITS</span>
              <h3>About, Privacy & Map Data</h3>
              <p className="muted-sm">
                <strong>Privacy & Data Safety:</strong> Echo Of Time stores your XP, streaks, and unlocked empires locally on your device. Advertising in the Free tier is served via Google AdMob in accordance with Google Play Families & Data Safety policies.
              </p>
              <p className="muted-sm">
                <strong>Cartographic Sources:</strong> Modern country boundaries & coastlines courtesy of <em>Natural Earth</em> (Public Domain / CC0). Flag icons courtesy of FlagCDN. Historical territorial reconstructions adapted from open historical cartography datasets (<em>aourednik/historical-basemaps</em>, GPL-3.0).
              </p>
              <button type="button" className="btn-gold full" onClick={() => setShowLegalModal(false)}>
                Got It
              </button>
              <button
                type="button"
                className="btn-outline full-btn"
                onClick={() => {
                  setShowLegalModal(false);
                  setGuideTab('support');
                }}
              >
                <Mail size={15} /> Contact Us / Report an Issue
              </button>
            </div>
          </div>
        )}

        {guideTab && (
          <GuideSupportModal
            initialTab={guideTab}
            progress={progress}
            empires={empires}
            onClose={() => setGuideTab(null)}
          />
        )}
      </div>
    </div>
  );
};

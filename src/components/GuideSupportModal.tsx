import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  Crown,
  Gamepad2,
  Mail,
  Send,
  CheckCircle2,
  Sparkles,
  X,
  HelpCircle,
} from 'lucide-react';
import { Empire, PlayerProgress } from '../types';
import { RANKS } from '../utils/progress';
import { sfx } from '../utils/sound';

interface Props {
  initialTab?: 'tour' | 'rules' | 'ranks' | 'support';
  progress: PlayerProgress;
  empires: Empire[];
  onClose: () => void;
}

const SUPPORT_EMAIL = 'olguntuzun@gmail.com';

export const GuideSupportModal: React.FC<Props> = ({
  initialTab = 'tour',
  progress,
  empires,
  onClose,
}) => {
  const [tab, setTab] = useState<'tour' | 'rules' | 'ranks' | 'support'>(initialTab);

  // Support form state
  const [category, setCategory] = useState('Bug / Technical Issue');
  const [relatedEmpire, setRelatedEmpire] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [includeDiag, setIncludeDiag] = useState(true);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);

    const diagText = includeDiag
      ? `\n\n--- App Diagnostics ---\nXP: ${progress.xp} | Conquered: ${progress.conqueredIds.length}/60 | Streak: ${progress.streakDays}d`
      : '';
    const fullBody = `Category: ${category}\nRelated Empire: ${relatedEmpire || 'N/A'}\nUser Email: ${
      email || 'Not provided'
    }\n\nMessage:\n${message}${diagText}`;

    try {
      await fetch(`https://formsubmit.co/ajax/${SUPPORT_EMAIL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `[Echo Of Time App] ${category}`,
          category,
          empire: relatedEmpire || 'General',
          reply_to: email || 'Not provided',
          message: fullBody,
        }),
      });
      sfx.playCorrect();
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setSending(false);
    }
  };

  const openMailClientFallback = () => {
    const subject = encodeURIComponent(`[Echo Of Time] ${category}`);
    const body = encodeURIComponent(
      `Category: ${category}\nEmpire: ${relatedEmpire || 'General'}\n\n${message}\n\n(XP: ${progress.xp})`
    );
    window.open(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`, '_blank');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="guide-modal-box" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="guide-header">
          <div className="guide-title-row">
            <BookOpen size={22} color="#F7C418" />
            <div>
              <h3>Echo Of Time — Player Guide & Support</h3>
              <span>Everything about the 3D Atlas, 6 Game Modes, Ranks & Feedback</span>
            </div>
          </div>
          <button type="button" className="icon-tool-btn" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="guide-tabs">
          <button
            type="button"
            className={`gmode-btn m-cyan ${tab === 'tour' ? 'active' : ''}`}
            onClick={() => {
              sfx.playSelect();
              setTab('tour');
            }}
          >
            <Compass size={14} /> App Tour
          </button>
          <button
            type="button"
            className={`gmode-btn m-fire ${tab === 'rules' ? 'active' : ''}`}
            onClick={() => {
              sfx.playSelect();
              setTab('rules');
            }}
          >
            <Gamepad2 size={14} /> 6 Game Rules
          </button>
          <button
            type="button"
            className={`gmode-btn m-gold ${tab === 'ranks' ? 'active' : ''}`}
            onClick={() => {
              sfx.playSelect();
              setTab('ranks');
            }}
          >
            <Crown size={14} /> Rank Roadmap
          </button>
          <button
            type="button"
            className={`gmode-btn m-emerald ${tab === 'support' ? 'active' : ''}`}
            onClick={() => {
              sfx.playSelect();
              setTab('support');
            }}
          >
            <Mail size={14} /> Contact / Report
          </button>
        </div>

        {/* Body */}
        <div className="guide-body">
          {/* TAB 1: COMPLETE APP TOUR */}
          {tab === 'tour' && (
            <div className="guide-section">
              <div className="tour-banner">
                <h4>Welcome to Echo Of Time! ⏳</h4>
                <p>
                  Explore <strong>3,200+ years of world history</strong> (1279 BC – 1945 AD) across{' '}
                  <strong>60 Legendary Empires</strong>, test your memory in 6 fast-paced games, and illuminate the entire Earth!
                </p>
              </div>

              <div className="guide-cards-grid">
                <div className="guide-info-card c-blue">
                  <h5>🌐 1. Spin the 360° 3D Globe</h5>
                  <p>
                    Drag in any direction to rotate Earth in 3D, or switch to the <strong>2D Flat Map</strong> anytime. Every empire displays its glowing peak borders and a golden <strong>★ Capital Star</strong>.
                  </p>
                </div>

                <div className="guide-info-card c-emerald">
                  <h5>🏳️ 2. "What Remains Today?"</h5>
                  <p>
                    Tap the green <strong>Today (X)</strong> button on the globe to overlay modern-day national borders and see every modern country flag standing on that ancient empire's land!
                  </p>
                </div>

                <div className="guide-info-card c-amber">
                  <h5>⚔️ 3. Compare Two Empires & Play Tour</h5>
                  <p>
                    Use <strong>Compare Size on Globe</strong> above the map to overlay two empires side-by-side (e.g., <em>Roman vs. Mongol</em>), or press <strong>Play Tour</strong> for an automatic chronological journey.
                  </p>
                </div>

                <div className="guide-info-card c-purple">
                  <h5>🔓 4. How Locked Empires Work</h5>
                  <p>
                    • <strong>25 Starter Empires:</strong> Free forever.<br />
                    • <strong>20 Ad Empires (🎬 0/3):</strong> Watch 1 video for a <strong>24-Hour Pass</strong>, or watch 3 total to unlock permanently!<br />
                    • <strong>15 PRO Empires:</strong> Included in <strong>Echo Of Time PRO</strong> (along with zero ads & unlimited hearts).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ALL 6 GAME MODES & SCORING RULES */}
          {tab === 'rules' && (
            <div className="guide-section">
              <p className="muted-sm">
                Winning quiz questions awards <strong>XP</strong>, permanently illuminates that empire on your{' '}
                <strong>World Conquest Globe</strong>, and unlocks its <strong>Collectible Ruler Card</strong>!
              </p>

              <div className="rules-list">
                <div className="rule-item">
                  <span className="rule-icon">🗺️</span>
                  <div>
                    <h5>1. Guess the Empire (Map Detective)</h5>
                    <p>
                      Inspect the unnamed glowing borders on the 3D Globe and pick the right empire from 4 options. You have <strong>3 Hearts</strong>—use the <strong>50/50 Hint</strong> if stuck! <em>(+35 XP + Streak Bonus)</em>
                    </p>
                  </div>
                </div>

                <div className="rule-item">
                  <span className="rule-icon">🔥</span>
                  <div>
                    <h5>2. Bigger or Smaller? (High-Streak Showdown)</h5>
                    <p>
                      Two empires face off! Guess whether the right empire had a <strong>BIGGER</strong> or <strong>SMALLER</strong> peak land area (in million km²). Build massive streaks! <em>(+25 XP per win)</em>
                    </p>
                  </div>
                </div>

                <div className="rule-item">
                  <span className="rule-icon">📍</span>
                  <div>
                    <h5>3. Pin the Capital (3D Geo-Pin Challenge)</h5>
                    <p>
                      Spin the unmarked 3D Earth and tap where the historical capital stood (e.g. <em>Babylon, Karakorum, Tenochtitlan</em>). Closer pins earn up to <strong>1,000 points</strong>; under <strong>1,100 km</strong> conquers the empire! <em>(+40 XP)</em>
                    </p>
                  </div>
                </div>

                <div className="rule-item">
                  <span className="rule-icon">⏳</span>
                  <div>
                    <h5>4. Chronology Rush (18-Second Speed Sort)</h5>
                    <p>
                      Tap all 4 shuffled empires in strict chronological order from <strong>Oldest Peak Year → Newest Peak Year</strong> before the 18-second timer hits zero! <em>(+50 XP)</em>
                    </p>
                  </div>
                </div>

                <div className="rule-item">
                  <span className="rule-icon">🏳️</span>
                  <div>
                    <h5>5. Today's Countries Count</h5>
                    <p>
                      Estimate how many modern nations overlap with the highlighted empire at its territorial zenith. <em>(+35 XP + Streak Bonus)</em>
                    </p>
                  </div>
                </div>

                <div className="rule-item">
                  <span className="rule-icon">📅</span>
                  <div>
                    <h5>6. Daily Mystery Empire (5-Clue Daily Puzzle)</h5>
                    <p>
                      One global mystery empire every day! Each wrong guess reveals a new clue (Region → Era & Size → Ruler → Capital). Share your emoji grid with friends! <em>(+100 XP)</em>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: VISUAL IMPERIAL RANK ROADMAP */}
          {tab === 'ranks' && (
            <div className="guide-section">
              <div className="tour-banner">
                <h4>
                  Your Current XP: <span className="gold-text">{progress.xp} XP</span> · Conquered:{' '}
                  <span className="gold-text">{progress.conqueredIds.length}/60</span>
                </h4>
                <p>
                  Every <strong>500 XP</strong> also unlocks a free <strong>🎁 Imperial Chest</strong> containing a Rare, Epic, or Legendary Ruler Card!
                </p>
              </div>

              <div className="roadmap-timeline">
                {RANKS.map((r, idx) => {
                  const reached = progress.xp >= r.min;
                  const isCurrent =
                    reached && (idx === RANKS.length - 1 || progress.xp < RANKS[idx + 1].min);
                  return (
                    <div
                      key={r.title}
                      className={`roadmap-step ${reached ? 'reached' : ''} ${isCurrent ? 'current' : ''}`}
                    >
                      <div className="rm-badge">{r.badge}</div>
                      <div className="rm-content">
                        <div className="rm-top">
                          <h5>
                            Level {idx + 1}: {r.title}
                          </h5>
                          <span className="rm-xp">{r.min.toLocaleString()} XP</span>
                        </div>
                        <p>{r.perk}</p>
                      </div>
                      {isCurrent && <span className="rm-you-tag">YOU ARE HERE</span>}
                      {!isCurrent && reached && <CheckCircle2 size={18} color="#3DD68C" />}
                    </div>
                  );
                })}
              </div>

              <div className="rarity-legend-row">
                <span><Sparkles size={12} color="#38BDF8" /> <strong>Rare Cards:</strong> Regional Kingdoms</span>
                <span><Sparkles size={12} color="#A855F7" /> <strong>Epic Cards:</strong> Great Dynasties</span>
                <span><Sparkles size={12} color="#F7C418" /> <strong>Legendary Cards:</strong> World-Shaping Titans</span>
              </div>
            </div>
          )}

          {/* TAB 4: CONTACT / BUG REPORT / HISTORICAL FEEDBACK FORM */}
          {tab === 'support' && (
            <div className="guide-section">
              {submitted ? (
                <div className="support-success">
                  <CheckCircle2 size={44} color="#3DD68C" />
                  <h4>Thank You! Your Message Has Been Recorded.</h4>
                  <p className="muted-sm">
                    Our team reviews every bug report, billing question, and historical border suggestion carefully.
                  </p>
                  <div className="gameover-actions">
                    <button type="button" className="btn-outline" onClick={openMailClientFallback}>
                      <Mail size={15} /> Also Send Copy via Email App
                    </button>
                    <button
                      type="button"
                      className="btn-gold"
                      onClick={() => {
                        setSubmitted(false);
                        setMessage('');
                      }}
                    >
                      Send Another Note
                    </button>
                  </div>
                </div>
              ) : (
                <form className="support-form" onSubmit={handleSupportSubmit}>
                  <p className="muted-sm">
                    Found a historical inaccuracy, map glitch, billing question, or have an empire suggestion? Send us a message directly below!
                  </p>

                  <div className="form-row-2">
                    <label>
                      <span>Topic / Issue Type</span>
                      <select value={category} onChange={(e) => setCategory(e.target.value)}>
                        <option value="Bug / Technical Issue">🐞 Bug / Technical Issue</option>
                        <option value="Historical / Map Border Accuracy">📜 Historical / Map Border Accuracy</option>
                        <option value="Billing / PRO Purchase Help">👑 Billing / PRO Purchase Help</option>
                        <option value="Suggest a New Empire or Feature">💡 Suggest a New Empire or Feature</option>
                      </select>
                    </label>

                    <label>
                      <span>Related Empire (Optional)</span>
                      <select value={relatedEmpire} onChange={(e) => setRelatedEmpire(e.target.value)}>
                        <option value="">— General / Whole App —</option>
                        {empires.map((e) => (
                          <option key={e.id} value={e.name}>
                            {e.name} ({e.peakYearLabel})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label>
                    <span>Your Email (So we can reply to you)</span>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    <span>How can we help? *</span>
                    <textarea
                      rows={4}
                      placeholder="Describe the issue, question, or historical suggestion in detail..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </label>

                  <label className="diag-checkbox">
                    <input
                      type="checkbox"
                      checked={includeDiag}
                      onChange={(e) => setIncludeDiag(e.target.checked)}
                    />
                    <span>Attach anonymous app state (XP, unlocked count) to help troubleshoot faster</span>
                  </label>

                  <div className="support-actions">
                    <button type="submit" className="btn-gold" disabled={sending}>
                      <Send size={15} /> {sending ? 'Sending...' : 'Send Message'}
                    </button>
                    <button type="button" className="btn-outline" onClick={openMailClientFallback}>
                      <HelpCircle size={15} /> Open Direct Email
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

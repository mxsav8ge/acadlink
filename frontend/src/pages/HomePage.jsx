import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarCheck,
  ClipboardCheck,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { api } from "../api.js";
import logoImg from "../assets/logo.png";
import heroImg from "../assets/hero.png";

export default function HomePage({ user, onNavigate }) {
  const [subjects, setSubjects] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const res = await api.get("public-catalog.php");
        if (!active) return;
        setSubjects(res.subjects || []);
        setTutors(res.tutors || []);
      } catch {
        // Silent fail on homepage preview
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const filteredTutors =
    selectedSubject === "All"
      ? tutors
      : tutors.filter((t) => (t.subjects || []).includes(selectedSubject));

  function handleBookAction() {
    if (user) {
      onNavigate("dashboard");
    } else {
      onNavigate("login");
    }
  }

  return (
    <div className="home-page">
      <header className="home-nav-wrap">
        <div className="home-nav">
          <button
            type="button"
            className="home-brand"
            onClick={() => onNavigate("home")}
          >
            <img src={logoImg} alt="AcadLink logo" className="home-logo-icon" />
            <span className="brand-wordmark">AcadLink</span>
          </button>

          <nav className="home-nav-links" aria-label="Homepage sections">
            <a href="#tutors">Tutors &amp; Subjects</a>
            <a href="#how-it-works">How it works</a>
          </nav>

          <nav className="home-nav-actions">
            {user ? (
              <button
                type="button"
                className="btn-minimal-primary btn-with-icon"
                onClick={() => onNavigate("dashboard")}
              >
                Dashboard
                <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-minimal-ghost"
                  onClick={() => onNavigate("login")}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className="btn-minimal-primary"
                  onClick={() => onNavigate("register")}
                >
                  Get started
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero-band">
          <div className="home-hero">
            <div className="home-hero-copy">
              <div className="home-pill">
                <span className="home-pill-dot" />
                LCC Peer Tutoring Matcher
              </div>

              <h1 className="home-title">
                Peer tutoring,
                <br />
                <span>effortlessly matched.</span>
              </h1>

              <p className="home-subtitle">
                Connect with upper-year tutors by subject and overlapping free
                time—no lost group chat messages, no double bookings.
              </p>

              <div className="home-cta">
                {user ? (
                  <button
                    type="button"
                    className="btn-minimal-primary btn-lg btn-with-icon"
                    onClick={() => onNavigate("dashboard")}
                  >
                    Open Dashboard
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-minimal-primary btn-lg btn-with-icon"
                      onClick={() => onNavigate("register")}
                    >
                      Start matching
                      <ArrowRight size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn-minimal-outline btn-lg"
                      onClick={() => onNavigate("login")}
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>

              <div className="home-trust-row">
                <span>
                  <ShieldCheck size={15} />
                  Conflict-free scheduling
                </span>
                <span>
                  <Users size={15} />
                  Verified peer tutors
                </span>
                <span>
                  <ClipboardCheck size={15} />
                  Adviser oversight
                </span>
              </div>
            </div>

            <div className="home-hero-media">
              <img
                src={heroImg}
                alt="Peer tutor guiding a student through a lesson"
                className="home-hero-img"
              />
            </div>
          </div>
        </section>

        <section id="tutors" className="home-catalog-band">
          <div className="home-catalog-head">
            <div className="home-section-head" style={{ marginBottom: 0 }}>
              <span className="home-section-kicker">AVAILABLE NOW</span>
              <h2>Subjects &amp; Peer Tutors</h2>
            </div>

            {subjects.length > 0 && (
              <div className="home-subject-pills" role="tablist" aria-label="Filter by subject">
                {["All", ...subjects].map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    role="tab"
                    aria-selected={selectedSubject === subj}
                    className={`home-subject-pill ${
                      selectedSubject === subj ? "active" : ""
                    }`}
                    onClick={() => setSelectedSubject(subj)}
                  >
                    {subj === "All" ? `All (${tutors.length})` : subj}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loadingCatalog ? (
            <p className="home-catalog-note">Loading available tutors...</p>
          ) : filteredTutors.length === 0 ? (
            <p className="home-catalog-note">
              No active tutors listed yet. Sign in to check back soon.
            </p>
          ) : (
            <div className="home-tutor-grid">
              {filteredTutors.map((tutor) => (
                <article className="home-tutor-card" key={tutor.tutor_id}>
                  <div className="home-tutor-top">
                    <span className="incoming-avatar">
                      {tutor.full_name?.charAt(0).toUpperCase() || "T"}
                    </span>
                    <div className="home-tutor-title">
                      <h3>{tutor.full_name}</h3>
                      {tutor.review_count > 0 ? (
                        <span className="home-tutor-rating">
                          <Star size={13} fill="#f59e0b" color="#f59e0b" />
                          <strong>{Number(tutor.avg_rating).toFixed(1)}</strong>
                          <span>({tutor.review_count})</span>
                        </span>
                      ) : (
                        <span className="home-tutor-rating muted">
                          Peer Tutor
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="home-tutor-bio">
                    {tutor.bio || "Ready to help fellow students succeed."}
                  </p>

                  {tutor.subjects?.length > 0 && (
                    <div className="home-tutor-tags">
                      {tutor.subjects.map((s) => (
                        <span key={s} className="home-tutor-tag">
                          <BookOpen size={12} />
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="home-tutor-foot">
                    <span className="home-tutor-days">
                      <Calendar size={13} />
                      {tutor.available_days?.length > 0
                        ? tutor.available_days
                            .map((d) => d.slice(0, 3))
                            .join(", ")
                        : "Flexible schedule"}
                    </span>

                    <button
                      type="button"
                      className="home-tutor-cta"
                      onClick={handleBookAction}
                    >
                      Request <ArrowRight size={13} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="how-it-works" className="home-lower-band">
          <div className="home-section-head">
            <span className="home-section-kicker">HOW IT WORKS</span>
            <h2>Built for structured, distraction-free peer learning.</h2>
          </div>

          <div className="home-features" aria-label="Core capabilities">
            <article className="home-feature">
              <div className="home-feature-top">
                <div className="home-feature-icon">
                  <Users size={18} />
                </div>
                <span className="home-feature-num">01</span>
              </div>
              <h3>Subject &amp; Schedule Match</h3>
              <p>
                Automatically surfaces tutors who teach your subject and have
                overlapping free slots.
              </p>
            </article>

            <article className="home-feature">
              <div className="home-feature-top">
                <div className="home-feature-icon">
                  <CalendarCheck size={18} />
                </div>
                <span className="home-feature-num">02</span>
              </div>
              <h3>Zero Double-Bookings</h3>
              <p>
                Server-enforced availability checks guarantee conflict-free
                sessions for tutors and tutees.
              </p>
            </article>

            <article className="home-feature">
              <div className="home-feature-top">
                <div className="home-feature-icon">
                  <ClipboardCheck size={18} />
                </div>
                <span className="home-feature-num">03</span>
              </div>
              <h3>Feedback &amp; Oversight</h3>
              <p>
                Tutees rate completed sessions while advisers monitor total
                tutoring hours in real time.
              </p>
            </article>
          </div>

          <div className="home-roles" aria-label="Built for every role">
            <div className="role-strip-item">
              <span className="role-strip-label">Tutees</span>
              <p>Request help by subject, book sessions, and leave ratings.</p>
            </div>
            <div className="role-strip-item">
              <span className="role-strip-label">Tutors</span>
              <p>Set teaching subjects, free hours, and manage requests.</p>
            </div>
            <div className="role-strip-item">
              <span className="role-strip-label">Advisers</span>
              <p>Track tutoring hours and oversee active peer tutors.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-inner">
          <span>AcadLink · Peer Tutoring Matcher</span>
          <span>LCC Peer Tutoring Platform</span>
        </div>
      </footer>
    </div>
  );
}

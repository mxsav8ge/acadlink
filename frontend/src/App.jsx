import { useEffect, useState } from "react";
import { api } from "./api.js";

// Each role has its own menu.
const roleMenus = {
  tutee: [
    { id: "overview", label: "Overview", icon: "" },
    { id: "tutors", label: "Find Tutors", icon: "" },
    { id: "requests", label: "My Requests", icon: "" },
    { id: "sessions", label: "My Sessions", icon: "" },
    { id: "feedback", label: "Feedback", icon: "" },
    { id: "profile", label: "Profile Settings", icon: "" },
  ],

  tutor: [
    { id: "overview", label: "Overview", icon: "" },
    { id: "incoming-requests", label: "Incoming Requests", icon: "" },
    { id: "sessions", label: "My Sessions", icon: "" },
    { id: "profile", label: "Profile Settings", icon: "" },
  ],

  adviser: [
    { id: "overview", label: "Overview", icon: "" },
    { id: "manage-tutors", label: "Manage Tutors", icon: "" },
    { id: "monitor-sessions", label: "Monitor Sessions", icon: "" },
    { id: "profile", label: "Profile Settings", icon: "" },
  ],
};

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("tutee");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Find Tutors states - Tutee only
  const [subject, setSubject] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [matchingTutors, setMatchingTutors] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchDone, setSearchDone] = useState(false);
  const [sendingRequest, setSendingRequest] = useState(null);

  // My Requests states - Tutee only
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [cancellingRequest, setCancellingRequest] = useState(null);

  // Incoming Requests states - Tutor only
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [updatingRequest, setUpdatingRequest] = useState(null);

  // Sessions states - Tutee, Tutor, and Adviser
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Feedback states - Tutee only
  const [feedbackSessions, setFeedbackSessions] = useState([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(null);
  const [feedbackRatings, setFeedbackRatings] = useState({});
  const [feedbackComments, setFeedbackComments] = useState({});

  // Get the menu for the logged-in user's role.
  const menuItems = user ? roleMenus[user.role] || [] : [];

  // Load requests only when a Tutee opens My Requests.
  useEffect(() => {
    if (!user || user.role !== "tutee" || activeSection !== "requests") {
      return;
    }

    async function loadRequests() {
      setError("");
      setLoadingRequests(true);

      try {
        const result = await api.get("tutoring-requests.php");
        setRequests(result.requests || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoadingRequests(false);
      }
    }

    loadRequests();
  }, [user, activeSection]);

  // Load incoming requests only when a Tutor opens Incoming Requests.
  useEffect(() => {
    if (
      !user ||
      user.role !== "tutor" ||
      activeSection !== "incoming-requests"
    ) {
      return;
    }

    async function loadIncomingRequests() {
      setError("");
      setLoadingIncoming(true);

      try {
        const result = await api.get("tutoring-requests.php");
        setIncomingRequests(result.requests || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoadingIncoming(false);
      }
    }

    loadIncomingRequests();
  }, [user, activeSection]);

  // Load sessions only when the user opens My Sessions or Monitor Sessions.
  useEffect(() => {
    if (
      !user ||
      !(
        (["tutee", "tutor"].includes(user.role) &&
          activeSection === "sessions") ||
        (user.role === "adviser" && activeSection === "monitor-sessions")
      )
    ) {
      return;
    }

    async function loadSessions() {
      setError("");
      setLoadingSessions(true);

      try {
        const result = await api.get("sessions.php");
        setSessions(result.sessions || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoadingSessions(false);
      }
    }

    loadSessions();
  }, [user, activeSection]);

  // Load completed sessions awaiting feedback.
  useEffect(() => {
    if (!user || user.role !== "tutee" || activeSection !== "feedback") {
      return;
    }

    async function loadFeedbackSessions() {
      setError("");
      setLoadingFeedback(true);

      try {
        const result = await api.get("session-feedback.php");
        setFeedbackSessions(result.feedback_sessions || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoadingFeedback(false);
      }
    }

    loadFeedbackSessions();
  }, [user, activeSection]);

  function changePage(nextPage) {
    setPage(nextPage);
    setError("");
    setMessage("");
    setPassword("");
  }

  function changeSection(section) {
    const allowedSections = menuItems.map((item) => item.id);

    if (!allowedSections.includes(section)) {
      setError("You do not have permission to access this section.");
      return;
    }

    setError("");
    setMessage("");
    setActiveSection(section);
  }

  // LOGIN
  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const result = await api.post("login.php", {
        email,
        password,
      });

      if (!result.user || !roleMenus[result.user.role]) {
        throw new Error("Invalid account role.");
      }

      setUser(result.user);
      setActiveSection("overview");
      setRequests([]);
      setPage("dashboard");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // REGISTER
  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const result = await api.post("register.php", {
        full_name: fullName,
        email,
        password,
        role,
      });

      setMessage(
        (result.message || "Registration successful") + ". You can now log in.",
      );

      setFullName("");
      setPassword("");
      setRole("tutee");
      setPage("login");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // FIND TUTORS - TUTEE ONLY
  async function handleTutorSearch(e) {
    e.preventDefault();

    if (user?.role !== "tutee") {
      setError("Only Tutees can search for tutors.");
      return;
    }

    setError("");
    setMessage("");
    setSearching(true);
    setSearchDone(false);
    setMatchingTutors([]);

    if (startTime >= endTime) {
      setError("End time must be later than start time.");
      setSearching(false);
      return;
    }

    try {
      const params = new URLSearchParams({
        subject: subject.trim(),
        date: preferredDate,
        start_time: startTime,
        end_time: endTime,
      });

      const result = await api.get(
        `tutoring-requests.php?${params.toString()}`,
      );

      setMatchingTutors(result.matching_tutors || []);
      setSearchDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSearching(false);
    }
  }

  // SEND TUTORING REQUEST - TUTEE ONLY
  async function handleSendRequest(tutorId) {
    if (user?.role !== "tutee") {
      setError("Only Tutees can send tutoring requests.");
      return;
    }

    setError("");
    setMessage("");
    setSendingRequest(tutorId);

    try {
      const result = await api.post("tutoring-requests.php", {
        tutor_id: tutorId,
        subject: subject.trim(),
        preferred_date: preferredDate,
        preferred_start_time: startTime,
        preferred_end_time: endTime,
      });

      setMessage(result.message || "Tutoring request sent successfully.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSendingRequest(null);
    }
  }

  // SUBMIT SESSION FEEDBACK - TUTEE ONLY
  async function handleSubmitFeedback(sessionId) {
    if (user?.role !== "tutee") {
      setError("Only Tutees can submit feedback.");
      return;
    }

    const rating = feedbackRatings[sessionId] || 0;
    const comment = feedbackComments[sessionId] || "";

    if (rating < 1 || rating > 5) {
      setError("Please select a rating from 1 to 5.");
      return;
    }

    setError("");
    setMessage("");
    setSubmittingFeedback(sessionId);

    try {
      const result = await api.post("session-feedback.php", {
        session_id: sessionId,
        rating,
        comment: comment.trim(),
      });

      setMessage(result.message || "Feedback submitted successfully.");

      setFeedbackRatings((prev) => {
        const updated = { ...prev };
        delete updated[sessionId];
        return updated;
      });

      setFeedbackComments((prev) => {
        const updated = { ...prev };
        delete updated[sessionId];
        return updated;
      });

      const refreshed = await api.get("session-feedback.php");
      setFeedbackSessions(refreshed.feedback_sessions || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmittingFeedback(null);
    }
  }

  // CANCEL REQUEST - TUTEE ONLY
  async function handleCancelRequest(requestId) {
    if (user?.role !== "tutee") {
      setError("Only Tutees can cancel their tutoring requests.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this tutoring request?",
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setCancellingRequest(requestId);

    try {
      const result = await api.patch("tutoring-requests.php", {
        request_id: requestId,
        action: "cancel",
      });

      setMessage(result.message || "Request cancelled successfully.");

      const updated = await api.get("tutoring-requests.php");
      setRequests(updated.requests || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setCancellingRequest(null);
    }
  }

  // ACCEPT OR DECLINE REQUEST - TUTOR ONLY
  async function handleUpdateRequest(requestId, action) {
    if (user?.role !== "tutor") {
      setError("Only Tutors can manage incoming requests.");
      return;
    }

    const actionText = action === "accept" ? "accept" : "decline";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} this tutoring request?`,
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setUpdatingRequest(requestId);

    try {
      const result = await api.patch("tutoring-requests.php", {
        request_id: requestId,
        action,
      });

      setMessage(result.message || `Request ${action}ed successfully.`);

      const updated = await api.get("tutoring-requests.php");
      setIncomingRequests(updated.requests || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdatingRequest(null);
    }
  }

  // LOGOUT
  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      await api.post("logout.php", {});

      setUser(null);
      setEmail("");
      setPassword("");
      setRequests([]);
      setMatchingTutors([]);
      setActiveSection("overview");
      setPage("login");
      setMessage("You have successfully logged out.");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function formatDate(date) {
    if (!date) return "Not available";

    const parsedDate = new Date(`${date}T00:00:00`);

    return parsedDate.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function formatTime(time) {
    if (!time) return "";

    const [hour, minute] = time.split(":");
    const date = new Date();

    date.setHours(Number(hour), Number(minute), 0);

    return date.toLocaleTimeString("en-PH", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  // TUTEE: MY REQUESTS
  function renderRequests() {
    const totalRequests = requests.length;
    const pendingCount = requests.filter(
      (request) => request.status === "pending",
    ).length;
    const acceptedCount = requests.filter(
      (request) => request.status === "accepted",
    ).length;
    const declinedCount = requests.filter(
      (request) => request.status === "declined",
    ).length;

    if (loadingRequests) {
      return (
        <section className="content-panel">
          <p className="loading-text">Loading your tutoring requests...</p>
        </section>
      );
    }

    return (
      <div className="requests-page">
        <div className="request-summary-grid">
          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Total Requests</span>
              <span className="request-summary-icon">#</span>
            </div>
            <strong>{totalRequests}</strong>
            <small>All submitted requests</small>
          </article>

          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Pending</span>
              <span className="request-summary-icon pending-icon">...</span>
            </div>
            <strong>{pendingCount}</strong>
            <small>Waiting for tutor response</small>
          </article>

          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Accepted</span>
              <span className="request-summary-icon accepted-icon">OK</span>
            </div>
            <strong>{acceptedCount}</strong>
            <small>Approved requests</small>
          </article>

          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Declined</span>
              <span className="request-summary-icon declined-icon">X</span>
            </div>
            <strong>{declinedCount}</strong>
            <small>Not accepted</small>
          </article>
        </div>

        <div className="requests-section-heading">
          <div>
            <h2>Your Requests</h2>
            <p>Track the status and schedule of your tutoring requests.</p>
          </div>
          <span className="request-total-label">
            {totalRequests} {totalRequests === 1 ? "request" : "requests"}
          </span>
        </div>

        {requests.length === 0 ? (
          <section className="content-panel request-empty-state">
            <div className="empty-state-icon">#</div>
            <h2>No tutoring requests yet</h2>
            <p>
              You have not sent any tutoring requests. Find a tutor to get
              started.
            </p>
            <button
              className="primary-button panel-button"
              onClick={() => changeSection("tutors")}
            >
              Find a Tutor
            </button>
          </section>
        ) : (
          <div className="request-list">
            {requests.map((request) => (
              <article className="request-card" key={request.id}>
                <div className="request-card-header">
                  <div className="request-subject-info">
                    <span className="request-subject-icon">#</span>
                    <div>
                      <p className="request-label">SUBJECT</p>
                      <h3>{request.subject}</h3>
                      <span className="request-id">Request #{request.id}</span>
                    </div>
                  </div>

                  <span className={`status-badge status-${request.status}`}>
                    <span className="status-dot"></span>
                    {request.status}
                  </span>
                </div>

                <div className="request-details">
                  <div className="request-detail-item">
                    <span>Tutor ID</span>
                    <strong>#{request.tutor_id}</strong>
                  </div>

                  <div className="request-detail-item">
                    <span>Preferred date</span>
                    <strong>{formatDate(request.preferred_date)}</strong>
                  </div>

                  <div className="request-detail-item">
                    <span>Preferred time</span>
                    <strong>
                      {formatTime(request.preferred_start_time)}
                      {" - "}
                      {formatTime(request.preferred_end_time)}
                    </strong>
                  </div>

                  <div className="request-detail-item">
                    <span>Request submitted</span>
                    <strong>
                      {request.created_at
                        ? new Date(request.created_at).toLocaleDateString(
                            "en-PH",
                          )
                        : "Not available"}
                    </strong>
                  </div>
                </div>

                <div className="request-card-footer">
                  <p className="request-status-note">
                    {request.status === "pending" &&
                      "Waiting for the tutor's response."}
                    {request.status === "accepted" &&
                      "Your request was accepted. Check My Sessions for details."}
                    {request.status === "declined" &&
                      "This request was not accepted. You can find another tutor."}
                    {request.status === "cancelled" &&
                      "You cancelled this tutoring request."}
                  </p>

                  {request.status === "pending" && (
                    <button
                      className="cancel-button"
                      onClick={() => handleCancelRequest(request.id)}
                      disabled={cancellingRequest !== null}
                    >
                      {cancellingRequest === request.id
                        ? "Cancelling..."
                        : "Cancel Request"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }
  // ROLE-SPECIFIC OVERVIEW
  function renderOverview() {
    if (user.role === "tutee") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">TUTEE DASHBOARD</p>
            <h1>Welcome, {user.full_name}!</h1>
            <p>Here is your AcadLink learning space.</p>
          </div>

          <div className="dashboard-cards">
            <button
              className="summary-card"
              onClick={() => changeSection("tutors")}
            >
              <span className="summary-icon"></span>
              <strong>Find Tutors</strong>
              <span>Search for tutors who can help you.</span>
              <small>Browse tutors &gt;</small>
            </button>

            <button
              className="summary-card"
              onClick={() => changeSection("requests")}
            >
              <span className="summary-icon"></span>
              <strong>My Requests</strong>
              <span>Check your tutoring request status.</span>
              <small>View requests &gt;</small>
            </button>

            <button
              className="summary-card"
              onClick={() => changeSection("sessions")}
            >
              <span className="summary-icon"></span>
              <strong>My Sessions</strong>
              <span>Keep track of your tutoring sessions.</span>
              <small>View sessions &gt;</small>
            </button>
          </div>

          <section className="content-panel">
            <h2>Getting started</h2>
            <p>
              Find a tutor for the subject you need help with. Send a tutoring
              request and check its status here.
            </p>

            <button
              className="primary-button panel-button"
              onClick={() => changeSection("tutors")}
            >
              Find a Tutor
            </button>
          </section>
        </>
      );
    }

    if (user.role === "tutor") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">TUTOR DASHBOARD</p>
            <h1>Welcome, {user.full_name}!</h1>
            <p>Manage your tutoring activities here.</p>
          </div>

          <div className="dashboard-cards">
            <button
              className="summary-card"
              onClick={() => changeSection("incoming-requests")}
            >
              <span className="summary-icon"></span>
              <strong>Incoming Requests</strong>
              <span>Review requests from students.</span>
              <small>View requests &gt;</small>
            </button>

            <button
              className="summary-card"
              onClick={() => changeSection("sessions")}
            >
              <span className="summary-icon"></span>
              <strong>My Sessions</strong>
              <span>Manage your tutoring schedule.</span>
              <small>View sessions &gt;</small>
            </button>

            <button
              className="summary-card"
              onClick={() => changeSection("profile")}
            >
              <span className="summary-icon"></span>
              <strong>Profile Settings</strong>
              <span>View your tutor profile.</span>
              <small>View profile &gt;</small>
            </button>
          </div>

          <section className="content-panel">
            <h2>Your tutoring space</h2>
            <p>Check incoming requests and manage your tutoring sessions.</p>
          </section>
        </>
      );
    }

    if (user.role === "adviser") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">ADVISER DASHBOARD</p>
            <h1>Welcome, {user.full_name}!</h1>
            <p>Monitor and manage AcadLink activities.</p>
          </div>

          <div className="dashboard-cards">
            <button
              className="summary-card"
              onClick={() => changeSection("manage-tutors")}
            >
              <span className="summary-icon"></span>
              <strong>Manage Tutors</strong>
              <span>View and manage tutor accounts.</span>
              <small>Manage tutors &gt;</small>
            </button>

            <button
              className="summary-card"
              onClick={() => changeSection("monitor-sessions")}
            >
              <span className="summary-icon"></span>
              <strong>Monitor Sessions</strong>
              <span>Monitor tutoring activities.</span>
              <small>View sessions &gt;</small>
            </button>

            <button
              className="summary-card"
              onClick={() => changeSection("profile")}
            >
              <span className="summary-icon"></span>
              <strong>Profile Settings</strong>
              <span>View your adviser account.</span>
              <small>View profile &gt;</small>
            </button>
          </div>

          <section className="content-panel">
            <h2>Adviser workspace</h2>
            <p>Manage tutor accounts and monitor tutoring sessions.</p>
          </section>
        </>
      );
    }

    return null;
  }

  // DASHBOARD CONTENT
  function renderDashboardContent() {
    // Check whether the current role can access this section.
    const allowedSections = menuItems.map((item) => item.id);

    if (!allowedSections.includes(activeSection)) {
      return (
        <section className="content-panel">
          <h2>Access not available</h2>
          <p>You do not have permission to access this section.</p>

          <button
            className="primary-button panel-button"
            onClick={() => setActiveSection("overview")}
          >
            Back to Overview
          </button>
        </section>
      );
    }

    if (activeSection === "overview") {
      return renderOverview();
    }

    // TUTEE: FIND TUTORS
    if (user.role === "tutee" && activeSection === "tutors") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">TUTOR DIRECTORY</p>
            <h1>Find Tutors</h1>
            <p>
              Search for tutors based on your subject and preferred schedule.
            </p>
          </div>

          <section className="content-panel">
            <h2>Search for an available tutor</h2>
            <p>
              Enter the subject you need help with and the schedule that works
              for you.
            </p>

            <form className="search-form" onSubmit={handleTutorSearch}>
              <div className="search-grid">
                <div className="search-field">
                  <label htmlFor="searchSubject">Subject</label>
                  <input
                    id="searchSubject"
                    type="text"
                    placeholder="Example: Programming"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>

                <div className="search-field">
                  <label htmlFor="preferredDate">Preferred date</label>
                  <input
                    id="preferredDate"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </div>

                <div className="search-field">
                  <label htmlFor="startTime">Start time</label>
                  <input
                    id="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>

                <div className="search-field">
                  <label htmlFor="endTime">End time</label>
                  <input
                    id="endTime"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="primary-button search-button"
                disabled={searching}
              >
                {searching ? "Searching..." : "Search Tutors"}
              </button>
            </form>
          </section>

          {searchDone && (
            <section className="content-panel tutor-results-panel">
              <h2>Matching Tutors</h2>

              {matchingTutors.length === 0 ? (
                <p className="no-results">
                  No available tutors were found for this subject and schedule.
                  Try another date or time.
                </p>
              ) : (
                <div className="tutor-results">
                  {matchingTutors.map((tutor) => (
                    <article className="tutor-card" key={tutor.tutor_id}>
                      <div className="tutor-card-info">
                        <div className="tutor-avatar">
                          {tutor.full_name?.charAt(0).toUpperCase() || "T"}
                        </div>

                        <div>
                          <h3>{tutor.full_name}</h3>
                          <p className="tutor-bio">
                            {tutor.bio || "No bio provided."}
                          </p>

                          <div className="tutor-card-details">
                            <span>
                              <strong>Subject:</strong> {tutor.matched_subject}
                            </span>

                            <span>
                              <strong>Available:</strong> {tutor.available_day}
                            </span>

                            <span>
                              <strong>Time:</strong>{" "}
                              {tutor.available_start_time?.slice(0, 5)} -{" "}
                              {tutor.available_end_time?.slice(0, 5)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="primary-button request-button"
                        onClick={() => handleSendRequest(tutor.tutor_id)}
                        disabled={sendingRequest !== null}
                      >
                        {sendingRequest === tutor.tutor_id
                          ? "Sending..."
                          : "Send Request"}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      );
    }

    // TUTEE: MY REQUESTS
    if (user.role === "tutee" && activeSection === "requests") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">YOUR ACTIVITY</p>
            <h1>My Tutoring Requests</h1>
            <p>View and track the tutoring requests you have sent.</p>
          </div>

          {renderRequests()}
        </>
      );
    }

    // TUTOR: INCOMING REQUESTS
    if (user.role === "tutor" && activeSection === "incoming-requests") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">TUTOR ACTIVITY</p>
            <h1>Incoming Requests</h1>
            <p>Review tutoring requests sent by students.</p>
          </div>

          {loadingIncoming ? (
            <section className="content-panel">
              <p className="loading-text">Loading incoming requests...</p>
            </section>
          ) : incomingRequests.length === 0 ? (
            <section className="content-panel">
              <div className="empty-state-icon"></div>
              <h2>No incoming requests</h2>
              <p>You do not have any tutoring requests from students yet.</p>
            </section>
          ) : (
            <div className="request-list">
              {incomingRequests.map((request) => (
                <article className="request-card" key={request.id}>
                  <div className="request-card-header">
                    <div>
                      <p className="request-label">SUBJECT</p>
                      <h2>{request.subject}</h2>
                    </div>

                    <span className={`status-badge status-${request.status}`}>
                      {request.status}
                    </span>
                  </div>

                  <div className="request-details">
                    <div>
                      <span>Tutee</span>
                      <strong>{request.tutee_name || "Student"}</strong>
                    </div>

                    <div>
                      <span>Preferred date</span>
                      <strong>{formatDate(request.preferred_date)}</strong>
                    </div>

                    <div>
                      <span>Preferred time</span>
                      <strong>
                        {formatTime(request.preferred_start_time)}
                        {" - "}
                        {formatTime(request.preferred_end_time)}
                      </strong>
                    </div>

                    <div>
                      <span>Request submitted</span>
                      <strong>
                        {request.created_at
                          ? new Date(request.created_at).toLocaleDateString(
                              "en-PH",
                            )
                          : "Not available"}
                      </strong>
                    </div>
                  </div>

                  {request.status === "pending" && (
                    <div className="request-actions">
                      <button
                        className="primary-button"
                        onClick={() =>
                          handleUpdateRequest(request.id, "accept")
                        }
                        disabled={updatingRequest !== null}
                      >
                        {updatingRequest === request.id
                          ? "Please wait..."
                          : "Accept"}
                      </button>

                      <button
                        className="cancel-button"
                        onClick={() =>
                          handleUpdateRequest(request.id, "decline")
                        }
                        disabled={updatingRequest !== null}
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      );
    }

    // ADVISER: MANAGE TUTORS
    if (user.role === "adviser" && activeSection === "manage-tutors") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">ADVISER MANAGEMENT</p>
            <h1>Manage Tutors</h1>
            <p>View and manage tutor accounts.</p>
          </div>

          <section className="content-panel">
            <h2>Tutor Management</h2>
            <p>Tutor accounts and management options will be displayed here.</p>
          </section>
        </>
      );
    }

    // SHARED: MY SESSIONS AND ADVISER MONITORING
    if (
      ((user.role === "tutee" || user.role === "tutor") &&
        activeSection === "sessions") ||
      (user.role === "adviser" && activeSection === "monitor-sessions")
    ) {
      const isAdviser = user.role === "adviser";

      const scheduledCount = sessions.filter(
        (session) => session.status === "scheduled",
      ).length;

      const completedCount = sessions.filter(
        (session) => session.status === "completed",
      ).length;

      const cancelledCount = sessions.filter(
        (session) => session.status === "cancelled",
      ).length;

      const formatSessionDate = (date) => {
        if (!date) return "Date not available";

        return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });
      };

      const formatSessionTime = (time) => {
        if (!time) return "Time not available";

        const [hours, minutes] = time.split(":");
        const date = new Date();
        date.setHours(Number(hours), Number(minutes), 0, 0);

        return date.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        });
      };

      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">
              {isAdviser ? "ACADEMIC MONITORING" : "YOUR SCHEDULE"}
            </p>
            <h1>{isAdviser ? "Monitor Sessions" : "My Sessions"}</h1>
            <p>
              {isAdviser
                ? "Monitor tutoring sessions and track their progress."
                : "Keep track of your tutoring schedules and session history."}
            </p>
          </div>

          <div className="session-summary-grid">
            <div className="session-summary-card">
              <div className="session-summary-icon scheduled-icon">01</div>
              <div>
                <span>Scheduled</span>
                <strong>{scheduledCount}</strong>
                <small>Upcoming sessions</small>
              </div>
            </div>

            <div className="session-summary-card">
              <div className="session-summary-icon completed-icon">02</div>
              <div>
                <span>Completed</span>
                <strong>{completedCount}</strong>
                <small>Finished sessions</small>
              </div>
            </div>

            <div className="session-summary-card">
              <div className="session-summary-icon cancelled-icon">03</div>
              <div>
                <span>Cancelled</span>
                <strong>{cancelledCount}</strong>
                <small>Cancelled sessions</small>
              </div>
            </div>

            <div className="session-summary-card">
              <div className="session-summary-icon total-icon">04</div>
              <div>
                <span>Total Sessions</span>
                <strong>{sessions.length}</strong>
                <small>All recorded sessions</small>
              </div>
            </div>
          </div>

          <section className="session-list-panel">
            <div className="session-list-heading">
              <div>
                <h2>{isAdviser ? "All Tutoring Sessions" : "Your Sessions"}</h2>
                <p>
                  {sessions.length} session
                  {sessions.length !== 1 ? "s" : ""} found
                </p>
              </div>
            </div>

            {loadingSessions ? (
              <div className="session-empty-state">
                <div className="session-loading-mark">...</div>
                <h3>Loading sessions</h3>
                <p>Please wait while we retrieve your session records.</p>
              </div>
            ) : sessions.length === 0 ? (
              <div className="session-empty-state">
                <div className="session-empty-icon">S</div>
                <h3>No sessions yet</h3>
                <p>
                  {isAdviser
                    ? "Tutoring sessions will appear here when requests are accepted."
                    : "Your tutoring sessions will appear here once a tutor accepts your request."}
                </p>
              </div>
            ) : (
              <div className="session-list">
                {sessions.map((session) => {
                  const otherPerson =
                    user.role === "tutee"
                      ? session.tutor_name
                      : user.role === "tutor"
                        ? session.tutee_name
                        : null;

                  const statusClass =
                    session.status === "completed"
                      ? "session-status-completed"
                      : session.status === "cancelled"
                        ? "session-status-cancelled"
                        : "session-status-scheduled";

                  return (
                    <article className="session-card" key={session.id}>
                      <div className="session-card-top">
                        <div className="session-card-title">
                          <span className="session-number">
                            SESSION #{session.id}
                          </span>
                          <h3>
                            {isAdviser
                              ? `Session #${session.id}`
                              : `Tutoring with ${otherPerson || "Assigned user"}`}
                          </h3>
                        </div>

                        <span className={`session-status ${statusClass}`}>
                          <span></span>
                          {session.status}
                        </span>
                      </div>

                      <div className="session-card-details">
                        <div className="session-info-item">
                          <span>Date</span>
                          <strong>
                            {formatSessionDate(session.session_date)}
                          </strong>
                        </div>

                        <div className="session-info-item">
                          <span>Time</span>
                          <strong>
                            {formatSessionTime(session.start_time)} -{" "}
                            {formatSessionTime(session.end_time)}
                          </strong>
                        </div>

                        {isAdviser && (
                          <>
                            <div className="session-info-item">
                              <span>Tutor</span>
                              <strong>{session.tutor_name}</strong>
                            </div>

                            <div className="session-info-item">
                              <span>Tutee</span>
                              <strong>{session.tutee_name}</strong>
                            </div>
                          </>
                        )}

                        {!isAdviser && (
                          <div className="session-info-item">
                            <span>
                              {user.role === "tutee" ? "Tutor" : "Tutee"}
                            </span>
                            <strong>{otherPerson || "Not available"}</strong>
                          </div>
                        )}

                        <div className="session-info-item">
                          <span>Request ID</span>
                          <strong>#{session.request_id}</strong>
                        </div>
                      </div>

                      <div className="session-card-footer">
                        <span>
                          {session.status === "scheduled"
                            ? "This session is scheduled."
                            : session.status === "completed"
                              ? "This session has been completed."
                              : "This session was cancelled."}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      );
    }

    // TUTEE: FEEDBACK
    if (user.role === "tutee" && activeSection === "feedback") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">YOUR REVIEWS</p>
            <h1>Session Feedback</h1>
            <p>
              Rate your tutoring experience and share your thoughts with your
              tutor.
            </p>
          </div>

          <section className="content-panel feedback-panel">
            <div className="feedback-section-heading">
              <div>
                <h2>Sessions Awaiting Feedback</h2>
                <p>Your completed sessions that still need a review.</p>
              </div>

              <span className="feedback-count">
                {feedbackSessions.length} Pending
              </span>
            </div>

            {loadingFeedback ? (
              <div className="session-empty-state">
                <h3>Loading feedback sessions...</h3>
                <p>Please wait while we retrieve your completed sessions.</p>
              </div>
            ) : feedbackSessions.length === 0 ? (
              <div className="session-empty-state">
                <div className="empty-state-icon"></div>
                <h3>You're all caught up!</h3>
                <p>There are no completed sessions waiting for feedback.</p>
              </div>
            ) : (
              <div className="feedback-list">
                {feedbackSessions.map((session) => (
                  <article className="feedback-card" key={session.session_id}>
                    <div className="feedback-card-header">
                      <div>
                        <span className="feedback-label">
                          COMPLETED SESSION
                        </span>
                        <h3>{session.tutor_name}</h3>
                        <p>Your tutoring session with this tutor</p>
                      </div>

                      <span className="feedback-status">Awaiting Review</span>
                    </div>

                    <div className="feedback-session-details">
                      <span>
                        <strong>Date:</strong> {session.session_date}
                      </span>
                      <span>
                        <strong>Time:</strong> {session.start_time?.slice(0, 5)}{" "}
                        - {session.end_time?.slice(0, 5)}
                      </span>
                    </div>

                    <div className="feedback-rating">
                      <label>Your Rating</label>
                      <div className="feedback-stars">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={
                              star <= (feedbackRatings[session.session_id] || 0)
                                ? "feedback-star active"
                                : "feedback-star"
                            }
                            onClick={() =>
                              setFeedbackRatings((prev) => ({
                                ...prev,
                                [session.session_id]: star,
                              }))
                            }
                            aria-label={`Rate ${star} out of 5 stars`}
                          >
                            ★
                          </button>
                        ))}
                      </div>

                      <small>
                        {feedbackRatings[session.session_id]
                          ? `${feedbackRatings[session.session_id]} out of 5 stars`
                          : "Select your rating"}
                      </small>
                    </div>

                    <div className="feedback-comment">
                      <label htmlFor={`feedback-${session.session_id}`}>
                        Your Comments (Optional)
                      </label>
                      <textarea
                        id={`feedback-${session.session_id}`}
                        rows="3"
                        placeholder="Share your experience with this tutor..."
                        value={feedbackComments[session.session_id] || ""}
                        onChange={(e) =>
                          setFeedbackComments((prev) => ({
                            ...prev,
                            [session.session_id]: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <button
                      type="button"
                      className="primary-button feedback-submit"
                      onClick={() => handleSubmitFeedback(session.session_id)}
                      disabled={submittingFeedback !== null}
                    >
                      {submittingFeedback === session.session_id
                        ? "Submitting..."
                        : "Submit Feedback"}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      );
    }

    // SHARED: PROFILE SETTINGS
    if (activeSection === "profile") {
      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">ACCOUNT</p>
            <h1>Profile Settings</h1>
            <p>View your AcadLink account information.</p>
          </div>

          <section className="content-panel profile-panel">
            <div className="profile-avatar">
              {user.full_name?.charAt(0).toUpperCase()}
            </div>

            <div className="profile-details">
              <div>
                <span>Full name</span>
                <strong>{user.full_name}</strong>
              </div>

              <div>
                <span>Email address</span>
                <strong>{user.email}</strong>
              </div>

              <div>
                <span>Account type</span>
                <strong className="capitalize">{user.role}</strong>
              </div>
            </div>

            <p className="section-notice">
              Profile editing and optional profile picture upload will be added
              in a later step.
            </p>
          </section>
        </>
      );
    }

    return (
      <section className="content-panel">
        <h2>Section not available</h2>
        <p>This section is not available for your account.</p>
      </section>
    );
  }

  // LOGGED-IN DASHBOARD
  if (user) {
    return (
      <main className="app-dashboard">
        <aside className="sidebar">
          <a
            className="sidebar-brand"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              changeSection("overview");
            }}
          >
            <span className="brand-icon">A</span>
            <span>AcadLink</span>
          </a>

          <div className="sidebar-label">MENU</div>

          <nav className="sidebar-nav">
            {menuItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${
                  activeSection === item.id ? "active" : ""
                }`}
                onClick={() => changeSection(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-user">
              <div className="small-avatar">
                {user.full_name?.charAt(0).toUpperCase()}
              </div>

              <div className="sidebar-user-info">
                <strong>{user.full_name}</strong>
                <span className="capitalize">{user.role}</span>
              </div>
            </div>

            <button
              className="sidebar-logout"
              onClick={handleLogout}
              disabled={loading}
            >
              Log out
            </button>
          </div>
        </aside>

        <section className="dashboard-main">
          <header className="dashboard-topbar">
            <span>Peer Tutoring Matcher</span>
            <span className="topbar-account">{user.full_name}</span>
          </header>

          <div className="dashboard-content">
            {error && <div className="alert alert-error">{error}</div>}

            {message && <div className="alert alert-success">{message}</div>}

            {renderDashboardContent()}
          </div>
        </section>
      </main>
    );
  }

  // LOGIN AND REGISTER
  return (
    <main className="auth-page">
      <section className="auth-container">
        <div className="auth-brand">
          <div className="brand-icon">A</div>
          <span>AcadLink</span>
        </div>

        <div className="auth-heading">
          <p className="eyebrow">PEER TUTORING PLATFORM</p>

          <h1>{page === "login" ? "Welcome back" : "Create your account"}</h1>

          <p className="description">
            {page === "login"
              ? "Sign in to continue your learning journey."
              : "Join AcadLink and connect with your learning community."}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {message && <div className="alert alert-success">{message}</div>}

        <form
          onSubmit={page === "login" ? handleLogin : handleRegister}
          className="auth-form"
        >
          {page === "register" && (
            <div className="form-group">
              <label htmlFor="fullName">Full name</label>

              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {page === "register" && (
            <div className="form-group">
              <label htmlFor="role">Account type</label>

              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="tutee">Tutee</option>
                <option value="tutor">Tutor</option>
              </select>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {page === "register" && <small>Use at least 8 characters.</small>}
          </div>

          <button type="submit" className="primary-button" disabled={loading}>
            {loading
              ? "Please wait..."
              : page === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <div className="auth-footer">
          {page === "login" ? (
            <>
              Don't have an account?{" "}
              <button onClick={() => changePage("register")}>
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button onClick={() => changePage("login")}>Sign in</button>
            </>
          )}
        </div>

        <p className="auth-bottom">AcadLink | Peer Tutoring Matcher</p>
      </section>
    </main>
  );
}

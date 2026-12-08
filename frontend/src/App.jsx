import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  Home,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Send,
  Star,
  Table2,
  Trash2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { api } from "./api.js";
import logoImg from "./assets/logo.png";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import TutorScheduleCalendar from "./components/TutorScheduleCalendar.jsx";
import ToastStack from "./components/ToastStack.jsx";

const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  "forgot-password": "/forgot-password",
  "reset-password": "/reset-password",
  dashboard: "/dashboard",
};

function getPageFromPath(pathname) {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/login") return "login";
  if (clean === "/register") return "register";
  if (clean === "/forgot-password") return "forgot-password";
  if (clean === "/reset-password") return "reset-password";
  if (clean === "/dashboard" || clean.startsWith("/dashboard/")) return "dashboard";
  return "home";
}

function getSectionFromPath(pathname) {
  const clean = (pathname || "/").replace(/\/+$/, "");
  if (clean.startsWith("/dashboard/")) {
    const seg = clean.slice("/dashboard/".length).split("/")[0];
    if (seg) return seg;
  }
  return "overview";
}

// Each role has its own menu (Profile Settings lives in the top-right account dropdown).
const roleMenus = {
  tutee: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "tutors", label: "Find Tutors", icon: Search },
    { id: "requests", label: "My Requests", icon: Send },
    { id: "sessions", label: "My Sessions", icon: Calendar },
    { id: "feedback", label: "Feedback", icon: MessageSquare },
  ],

  tutor: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "incoming-requests", label: "Incoming Requests", icon: Inbox },
    { id: "sessions", label: "My Sessions", icon: Calendar },
    { id: "feedback", label: "Feedback", icon: MessageSquare },
  ],

  adviser: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "manage-tutors", label: "Manage Tutors", icon: Users },
    { id: "monitor-sessions", label: "Monitor Sessions", icon: Activity },
    { id: "feedback", label: "Feedback", icon: MessageSquare },
  ],
};

export default function App() {
  const [page, setPage] = useState(() => getPageFromPath(window.location.pathname));
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeSection, setActiveSection] = useState(() =>
    getSectionFromPath(window.location.pathname)
  );
  const [incomingFilter, setIncomingFilter] = useState("all");
  const [scheduleTab, setScheduleTab] = useState("calendar");
  const [myReqFilter, setMyReqFilter] = useState("all");
  const [sessionView, setSessionView] = useState("cards");
  const [sessionFilter, setSessionFilter] = useState("all");
  const [sessionSort, setSessionSort] = useState("newest");
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 900);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const sidebarToggleRef = useRef(null);

  function closeSidebar() {
    sidebarToggleRef.current?.focus();
    setSidebarOpen(false);
  }

  useEffect(() => {
    let isMobile = window.innerWidth <= 900;

    function handleResize() {
      const nextIsMobile = window.innerWidth <= 900;
      if (nextIsMobile === isMobile) return;
      isMobile = nextIsMobile;
      if (nextIsMobile) sidebarToggleRef.current?.focus();
      setSidebarOpen(!nextIsMobile);
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);

  function dismissToast(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function pushToast(type, text) {
    if (!text) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }

  useEffect(() => {
    if (message) {
      pushToast("success", message);
    }
  }, [message]);

  useEffect(() => {
    if (user) {
      setProfileName(user.full_name || "");
    }
  }, [user]);

  useEffect(() => {
    if (!user || activeSection !== "profile") return undefined;
    let active = true;
    setLoadingSecurityQuestion(true);

    api.get("security-question.php")
      .then((result) => {
        if (!active) return;
        setSecurityQuestionOptions(result.questions || []);
        setSelectedSecurityQuestion(
          result.question || result.questions?.[0] || "",
        );
        setSecurityQuestionConfigured(Boolean(result.configured));
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingSecurityQuestion(false);
      });

    return () => {
      active = false;
    };
  }, [user, activeSection]);

  useEffect(() => {
    if (!user || user.role !== "tutor" || activeSection !== "profile") {
      return undefined;
    }

    let active = true;
    setLoadingTutorProfile(true);

    api.get("tutor-profile.php")
      .then((result) => {
        if (!active) return;
        setTutorProfile(result.profile || null);
        setTutorBio(result.profile?.bio || "");
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingTutorProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user, activeSection]);

  useEffect(() => {
    if (error) {
      pushToast("error", error);
    }
  }, [error]);

  // Find Tutors states - Tutee only
  const [subject, setSubject] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [matchingTutors, setMatchingTutors] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchDone, setSearchDone] = useState(false);
  const [sendingRequest, setSendingRequest] = useState(null);
  const [confirmRequestTutor, setConfirmRequestTutor] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [dayOffBackups, setDayOffBackups] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("acadlink_dayoff_backups") || "{}");
    } catch {
      return {};
    }
  });

  // My Requests states - Tutee only
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [cancellingRequest, setCancellingRequest] = useState(null);
  const [deletingRequest, setDeletingRequest] = useState(null);

  // Incoming Requests states - Tutor only
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [updatingRequest, setUpdatingRequest] = useState(null);

  // Tutor Availability states - Tutor only
  const [tutorAvailability, setTutorAvailability] = useState([]);
  const [availModalMode, setAvailModalMode] = useState(null); // null | "add" | "edit" | "break"
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [selectedDays, setSelectedDays] = useState(["Monday"]);
  const [availStart, setAvailStart] = useState("09:00");
  const [availEnd, setAvailEnd] = useState("11:00");
  const [savingAvail, setSavingAvail] = useState(false);

  // Sessions states - Tutee, Tutor, and Adviser
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [updatingSession, setUpdatingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);

  // Feedback states - Tutee, Tutor, Adviser
  const [feedbackSessions, setFeedbackSessions] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(null);
  const [feedbackRatings, setFeedbackRatings] = useState({});
  const [feedbackComments, setFeedbackComments] = useState({});

  // Profile Settings states
  const [profileName, setProfileName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [tutorProfile, setTutorProfile] = useState(null);
  const [tutorBio, setTutorBio] = useState("");
  const [loadingTutorProfile, setLoadingTutorProfile] = useState(false);
  const [savingTutorProfile, setSavingTutorProfile] = useState(false);
  const [deletingTutorProfile, setDeletingTutorProfile] = useState(false);
  const [securityQuestionOptions, setSecurityQuestionOptions] = useState([]);
  const [selectedSecurityQuestion, setSelectedSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [securityCurrentPassword, setSecurityCurrentPassword] = useState("");
  const [showSecurityAnswer, setShowSecurityAnswer] = useState(false);
  const [showSecurityCurrentPassword, setShowSecurityCurrentPassword] = useState(false);
  const [securityQuestionConfigured, setSecurityQuestionConfigured] = useState(false);
  const [loadingSecurityQuestion, setLoadingSecurityQuestion] = useState(false);
  const [savingSecurityQuestion, setSavingSecurityQuestion] = useState(false);

  // Manage Tutors states - Adviser only
  const [managedTutors, setManagedTutors] = useState([]);
  const [loadingTutors, setLoadingTutors] = useState(false);
  const [tutorSearch, setTutorSearch] = useState("");
  const [tutorFilter, setTutorFilter] = useState("all");
  const [tutorView, setTutorView] = useState("cards");
  const [deactivatingTutor, setDeactivatingTutor] = useState(null);

  // Get the menu for the logged-in user's role.
  const menuItems = user ? roleMenus[user.role] || [] : [];

  // Preload requests count on login so sidebar pending badges show immediately.
  useEffect(() => {
    if (!user || (user.role !== "tutor" && user.role !== "tutee")) return;
    let active = true;
    async function preloadRequests() {
      try {
        const result = await api.get("tutoring-requests.php");
        if (!active) return;
        if (user.role === "tutor") {
          setIncomingRequests(result.requests || []);
        } else {
          setRequests(result.requests || []);
        }
      } catch {
        // Ignore silent preload error
      }
    }
    preloadRequests();
    return () => {
      active = false;
    };
  }, [user]);

  const pendingIncomingCount = incomingRequests.filter(
    (r) => r.status === "pending",
  ).length;
  const pendingMyRequestsCount = requests.filter(
    (r) => r.status === "pending",
  ).length;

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
        const [reqRes, availRes, sessRes] = await Promise.allSettled([
          api.get("tutoring-requests.php"),
          api.get("tutor-availability.php"),
          api.get("sessions.php"),
        ]);

        if (reqRes.status === "fulfilled") {
          setIncomingRequests(reqRes.value.requests || []);
        } else {
          setError(reqRes.reason?.message || "Failed to load requests");
        }
        if (availRes.status === "fulfilled") {
          setTutorAvailability(availRes.value.availability || []);
        }
        if (sessRes.status === "fulfilled") {
          setSessions(sessRes.value.sessions || []);
        }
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

  // Load session feedback for Tutee, Tutor, and Adviser.
  useEffect(() => {
    if (!user || activeSection !== "feedback") {
      return;
    }

    async function loadFeedbackSessions() {
      setError("");
      setLoadingFeedback(true);

      try {
        const result = await api.get("session-feedback.php");
        setFeedbackSessions(result.feedback_sessions || []);
        setFeedbackList(result.feedback_list || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoadingFeedback(false);
      }
    }

    loadFeedbackSessions();
  }, [user, activeSection]);

  // Load tutor accounts only when an Adviser opens Manage Tutors.
  useEffect(() => {
    if (
      !user ||
      user.role !== "adviser" ||
      activeSection !== "manage-tutors"
    ) {
      return;
    }

    async function loadTutors() {
      setError("");
      setLoadingTutors(true);

      try {
        const result = await api.get("adviser.php");
        setManagedTutors(result.tutors || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoadingTutors(false);
      }
    }

    loadTutors();
  }, [user, activeSection]);

  // Sync browser back/forward buttons with app state.
  useEffect(() => {
    function handlePopState() {
      const nextPage = getPageFromPath(window.location.pathname);
      setPage(nextPage);
      if (nextPage === "dashboard") {
        setActiveSection(getSectionFromPath(window.location.pathname));
      }
      setError("");
      setMessage("");
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Restore active PHP session on initial page load.
  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const result = await api.get("me.php");
        if (active && result?.user && roleMenus[result.user.role]) {
          setUser(result.user);
          const current = getPageFromPath(window.location.pathname);
          if (current === "login" || current === "register") {
            window.history.replaceState({}, "", ROUTES.dashboard);
            setPage("dashboard");
          }
        }
      } catch {
        // Not logged in — if user tried to open /dashboard directly, send to /login
        if (active && getPageFromPath(window.location.pathname) === "dashboard") {
          window.history.replaceState({}, "", ROUTES.login);
          setPage("login");
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  function changePage(nextPage, { replace = false, keepMessage = false } = {}) {
    const target = ROUTES[nextPage] ? nextPage : "home";
    const targetPath = ROUTES[target];
    if (window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({}, "", targetPath);
      } else {
        window.history.pushState({}, "", targetPath);
      }
    }
    setPage(target);
    setError("");
    if (!keepMessage) setMessage("");
  }

  // Close top-right account dropdown on outside click or Escape.
  useEffect(() => {
    if (!accountMenuOpen) return;
    function handleOutside(e) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setAccountMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [accountMenuOpen]);

  function changeSection(section) {
    const allowedSections = [...menuItems.map((item) => item.id), "profile"];

    if (!allowedSections.includes(section)) {
      setError("You do not have permission to access this section.");
      return;
    }

    setError("");
    setMessage("");
    setAccountMenuOpen(false);
    setActiveSection(section);
    const nextPath = section === "overview" ? "/dashboard" : `/dashboard/${section}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
  }

  async function deactivateTutor(tutor) {
    setError("");
    setMessage("");
    setDeactivatingTutor(tutor.id);

    try {
      await api.patch("adviser.php", { tutor_id: tutor.id });
      setManagedTutors((current) =>
        current.map((item) =>
          item.id === tutor.id
            ? {
                ...item,
                account_status: "deactivated",
                profile_status: "inactive",
              }
            : item,
        ),
      );
      setMessage(`${tutor.full_name} was deactivated successfully.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setDeactivatingTutor(null);
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();

    const nextName = profileName.trim();
    if (!nextName) {
      setError("Full name is required.");
      return;
    }

    setError("");
    setMessage("");
    setSavingProfile(true);

    try {
      const result = await api.patch("me.php", { full_name: nextName });
      if (result.user) {
        setUser(result.user);
        setProfileName(result.user.full_name);
      }
      setMessage(result.message || "Profile updated successfully.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleTutorProfileSave(e) {
    e.preventDefault();
    const bio = tutorBio.trim();

    if (!bio) {
      setError("Tutor bio is required.");
      return;
    }
    if (bio.length > 1000) {
      setError("Tutor bio must not exceed 1000 characters.");
      return;
    }

    setError("");
    setMessage("");
    setSavingTutorProfile(true);

    try {
      const result = tutorProfile
        ? await api.put("tutor-profile.php", { bio })
        : await api.post("tutor-profile.php", { bio });
      const refreshed = await api.get("tutor-profile.php");
      setTutorProfile(refreshed.profile || null);
      setTutorBio(refreshed.profile?.bio || bio);
      setMessage(result.message || "Tutor profile saved successfully.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingTutorProfile(false);
    }
  }

  function handleTutorProfileDelete() {
    setConfirmDialog({
      title: "Delete Tutor Profile",
      description:
        "Your teaching subjects and availability will be removed. You must resolve pending requests and scheduled sessions first.",
      confirmLabel: "Delete Profile",
      cancelLabel: "Keep Profile",
      danger: true,
      onConfirm: async () => {
        setError("");
        setMessage("");
        setDeletingTutorProfile(true);

        try {
          const result = await api.del("tutor-profile.php");
          setTutorProfile(null);
          setTutorBio("");
          setTutorAvailability([]);
          setMessage(result.message || "Tutor profile deleted.");
        } catch (e) {
          setError(e.message);
        } finally {
          setDeletingTutorProfile(false);
        }
      },
    });
  }

  async function handleSecurityQuestionSave(e) {
    e.preventDefault();

    setError("");
    setMessage("");
    setSavingSecurityQuestion(true);

    try {
      const result = await api.post("security-question.php", {
        question: selectedSecurityQuestion,
        answer: securityAnswer,
        current_password: securityCurrentPassword,
      });
      setSecurityCurrentPassword("");
      setShowSecurityCurrentPassword(false);
      setShowSecurityAnswer(true);
      setSecurityQuestionConfigured(true);
      setMessage(result.message || "Security question saved.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingSecurityQuestion(false);
    }
  }

  function handleLoginSuccess(loggedInUser) {
    if (!loggedInUser || !roleMenus[loggedInUser.role]) {
      setError("Invalid account role.");
      return;
    }
    setUser(loggedInUser);
    setActiveSection("overview");
    setRequests([]);
    changePage("dashboard");
  }

  function handleRegisterSuccess(successMsg) {
    setMessage(successMsg);
    changePage("login", { keepMessage: true });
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
      setFeedbackList(refreshed.feedback_list || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmittingFeedback(null);
    }
  }

  // CANCEL REQUEST - TUTEE ONLY
  function handleCancelRequest(requestId) {
    if (user?.role !== "tutee") {
      setError("Only Tutees can cancel their tutoring requests.");
      return;
    }

    setConfirmDialog({
      title: "Cancel Tutoring Request",
      description:
        "Are you sure you want to cancel this tutoring request? This action cannot be undone.",
      confirmLabel: "Yes, Cancel Request",
      cancelLabel: "Keep Request",
      danger: true,
      onConfirm: async () => {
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
      },
    });
  }

  function handleDeleteRequest(requestId) {
    setConfirmDialog({
      title: "Delete Tutoring Request",
      description:
        "Delete this closed request permanently? Requests linked to sessions cannot be deleted.",
      confirmLabel: "Delete Request",
      cancelLabel: "Keep Request",
      danger: true,
      onConfirm: async () => {
        setError("");
        setMessage("");
        setDeletingRequest(requestId);

        try {
          const result = await api.del(
            `tutoring-requests.php?id=${encodeURIComponent(requestId)}`,
          );
          const updated = await api.get("tutoring-requests.php");
          setRequests(updated.requests || []);
          setMessage(result.message || "Tutoring request deleted.");
        } catch (e) {
          setError(e.message);
        } finally {
          setDeletingRequest(null);
        }
      },
    });
  }

  // ACCEPT OR DECLINE REQUEST - TUTOR ONLY
  function handleUpdateRequest(requestId, action) {
    if (user?.role !== "tutor") {
      setError("Only Tutors can manage incoming requests.");
      return;
    }

    const isAccept = action === "accept";

    setConfirmDialog({
      title: isAccept ? "Accept Tutoring Request" : "Decline Tutoring Request",
      description: isAccept
        ? "Accepting this request will schedule a tutoring session in your calendar."
        : "Are you sure you want to decline this tutoring request?",
      confirmLabel: isAccept ? "Yes, Accept" : "Yes, Decline",
      cancelLabel: "Cancel",
      danger: !isAccept,
      onConfirm: async () => {
        setError("");
        setMessage("");
        setUpdatingRequest(requestId);

        try {
          const result = isAccept
            ? await api.post("sessions.php", { request_id: requestId })
            : await api.patch("tutoring-requests.php", {
                request_id: requestId,
                action,
              });

          setMessage(result.message || `Request ${action}ed successfully.`);

          const [updated, sessRes] = await Promise.allSettled([
            api.get("tutoring-requests.php"),
            api.get("sessions.php"),
          ]);
          if (updated.status === "fulfilled") {
            setIncomingRequests(updated.value.requests || []);
          }
          if (sessRes.status === "fulfilled") {
            setSessions(sessRes.value.sessions || []);
          }
        } catch (e) {
          setError(e.message);
        } finally {
          setUpdatingRequest(null);
        }
      },
    });
  }

  async function handleSessionStatusChange(sessionId, status) {
    setError("");
    setMessage("");
    setUpdatingSession(sessionId);

    try {
      const result = await api.patch("sessions.php", {
        session_id: sessionId,
        status,
      });
      const updated = await api.get("sessions.php");
      setSessions(updated.sessions || []);
      if (status === "cancelled" && user?.role === "tutee") {
        const requestResult = await api.get("tutoring-requests.php");
        setRequests(requestResult.requests || []);
      }
      setMessage(result.message || "Session updated successfully.");
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdatingSession(null);
    }
  }

  function handleDeleteSession(session) {
    setConfirmDialog({
      title: "Delete Scheduled Session",
      description:
        "This permanently removes the scheduled session and cancels its tutoring request. This cannot be undone.",
      confirmLabel: "Delete Session",
      cancelLabel: "Keep Session",
      danger: true,
      onConfirm: async () => {
        setError("");
        setMessage("");
        setDeletingSession(session.id);

        try {
          const result = await api.del(`sessions.php?id=${session.id}`);
          const [sessionResult, requestResult] = await Promise.all([
            api.get("sessions.php"),
            api.get("tutoring-requests.php"),
          ]);
          setSessions(sessionResult.sessions || []);
          setIncomingRequests(requestResult.requests || []);
          setMessage(result.message || "Session deleted successfully.");
        } catch (e) {
          setError(e.message);
        } finally {
          setDeletingSession(null);
        }
      },
    });
  }

  const ALL_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  function toggleDaySelection(day) {
    if (availModalMode === "edit") {
      setSelectedDays([day]);
      return;
    }
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }

  function openAddSlotModal() {
    setError("");
    setEditingSlotId(null);
    setSelectedDays(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
    setAvailStart("09:00");
    setAvailEnd("17:00");
    setAvailModalMode("add");
  }

  function openBreakModal() {
    setError("");
    setEditingSlotId(null);
    setSelectedDays(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
    setAvailStart("12:00");
    setAvailEnd("13:00");
    setAvailModalMode("break");
  }

  function startEditSlot(slot) {
    setError("");
    setEditingSlotId(slot.id);
    setSelectedDays([slot.available_day]);
    setAvailStart((slot.start_time || "09:00").slice(0, 5));
    setAvailEnd((slot.end_time || "11:00").slice(0, 5));
    setAvailModalMode("edit");
  }

  async function handleSaveAvailabilityModal(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (selectedDays.length === 0) {
      setError("Please select at least one day.");
      return;
    }
    if (availStart >= availEnd) {
      setError("End time must be later than start time.");
      return;
    }

    setSavingAvail(true);
    try {
      if (availModalMode === "edit" && editingSlotId) {
        await api.put("tutor-availability.php", {
          id: editingSlotId,
          available_day: selectedDays[0],
          start_time: availStart,
          end_time: availEnd,
        });
        setMessage("Availability slot updated.");
      } else if (availModalMode === "add") {
        let added = 0;
        let skipped = 0;
        for (const day of selectedDays) {
          try {
            await api.post("tutor-availability.php", {
              available_day: day,
              start_time: availStart,
              end_time: availEnd,
            });
            added++;
          } catch {
            skipped++;
          }
        }
        if (added === 0) {
          throw new Error(
            "Selected time overlaps existing availability on all chosen days.",
          );
        }
        setMessage(
          `Added availability for ${added} day${added > 1 ? "s" : ""}${
            skipped > 0 ? ` (${skipped} overlapping skipped)` : ""
          }.`,
        );
      } else if (availModalMode === "break") {
        let appliedDays = 0;
        for (const day of selectedDays) {
          const overlapping = tutorAvailability.filter((slot) => {
            if (slot.available_day !== day) return false;
            const s = (slot.start_time || "").slice(0, 5);
            const en = (slot.end_time || "").slice(0, 5);
            return s < availEnd && en > availStart;
          });
          if (overlapping.length === 0) continue;
          appliedDays++;

          for (const slot of overlapping) {
            const s = (slot.start_time || "").slice(0, 5);
            const en = (slot.end_time || "").slice(0, 5);
            const hasBefore = s < availStart;
            const hasAfter = en > availEnd;

            if (hasBefore && hasAfter) {
              await api.put("tutor-availability.php", {
                id: slot.id,
                available_day: day,
                start_time: s,
                end_time: availStart,
              });
              await api.post("tutor-availability.php", {
                available_day: day,
                start_time: availEnd,
                end_time: en,
              });
            } else if (hasBefore) {
              await api.put("tutor-availability.php", {
                id: slot.id,
                available_day: day,
                start_time: s,
                end_time: availStart,
              });
            } else if (hasAfter) {
              await api.put("tutor-availability.php", {
                id: slot.id,
                available_day: day,
                start_time: availEnd,
                end_time: en,
              });
            } else {
              await api.del(`tutor-availability.php?id=${slot.id}`);
            }
          }
        }

        if (appliedDays === 0) {
          throw new Error(
            "No open availability found on the selected days during that time.",
          );
        }
        setMessage(
          `Break blocked across ${appliedDays} day${appliedDays > 1 ? "s" : ""} (${formatTime(availStart)} – ${formatTime(availEnd)}).`,
        );
      }

      const updated = await api.get("tutor-availability.php");
      setTutorAvailability(updated.availability || []);
      setAvailModalMode(null);
      setEditingSlotId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingAvail(false);
    }
  }

  async function handleDeleteAvailability(id) {
    setError("");
    setMessage("");
    try {
      await api.del(`tutor-availability.php?id=${id}`);
      setTutorAvailability((prev) => prev.filter((slot) => slot.id !== id));
      setMessage("Availability slot removed.");
    } catch (err) {
      setError(err.message);
    }
  }

  function handleQuickBreakFromTimeline(dayName, hour) {
    setError("");
    setEditingSlotId(null);
    setSelectedDays([dayName]);
    setAvailStart(`${String(hour).padStart(2, "0")}:00`);
    setAvailEnd(`${String(hour + 1).padStart(2, "0")}:00`);
    setAvailModalMode("break");
  }

  function handleQuickOpenSlotFromTimeline(dayName, hour) {
    setError("");
    setEditingSlotId(null);
    setSelectedDays([dayName]);
    if (typeof hour === "number") {
      setAvailStart(`${String(hour).padStart(2, "0")}:00`);
      setAvailEnd(`${String(hour + 1).padStart(2, "0")}:00`);
    } else {
      setAvailStart("08:00");
      setAvailEnd("17:00");
    }
    setAvailModalMode("add");
  }

  function handleDayOff(dayName) {
    const daySlots = tutorAvailability.filter(
      (slot) => slot.available_day === dayName,
    );
    if (daySlots.length === 0) return;

    setConfirmDialog({
      title: `Mark ${dayName} as Day Off`,
      description: `This will clear ${daySlots.length} open slot${
        daySlots.length > 1 ? "s" : ""
      } on ${dayName}. You can restore them anytime with one click.`,
      confirmLabel: "Yes, Mark Day Off",
      cancelLabel: "Cancel",
      danger: true,
      onConfirm: async () => {
        setError("");
        setMessage("");
        setSavingAvail(true);
        try {
          const backupSlots = daySlots.map((slot) => ({
            available_day: slot.available_day,
            start_time: (slot.start_time || "").slice(0, 5),
            end_time: (slot.end_time || "").slice(0, 5),
          }));

          for (const slot of daySlots) {
            await api.del(`tutor-availability.php?id=${slot.id}`);
          }
          setDayOffBackups((prev) => {
            const next = { ...prev, [dayName]: backupSlots };
            try {
              localStorage.setItem(
                "acadlink_dayoff_backups",
                JSON.stringify(next),
              );
            } catch {
              // ignore storage errors
            }
            return next;
          });
          const updated = await api.get("tutor-availability.php");
          setTutorAvailability(updated.availability || []);
          setMessage(
            `Marked ${dayName} as Day Off. Click "Restore ${dayName.slice(0, 3)}" anytime to undo.`,
          );
        } catch (err) {
          setError(err.message);
        } finally {
          setSavingAvail(false);
        }
      },
    });
  }

  async function handleRestoreDayOff(dayName) {
    const slots = dayOffBackups?.[dayName];
    if (!slots || !slots.length) return;

    setError("");
    setMessage("");
    setSavingAvail(true);
    try {
      for (const slot of slots) {
        await api.post("tutor-availability.php", slot);
      }
      setDayOffBackups((prev) => {
        const next = { ...prev };
        delete next[dayName];
        try {
          localStorage.setItem(
            "acadlink_dayoff_backups",
            JSON.stringify(next),
          );
        } catch {
          // ignore
        }
        return next;
      });
      const updated = await api.get("tutor-availability.php");
      setTutorAvailability(updated.availability || []);
      setMessage(`Restored availability for ${dayName}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingAvail(false);
    }
  }

  // LOGOUT
  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      await api.post("logout.php", {});

      setUser(null);
      setRequests([]);
      setMatchingTutors([]);
      setActiveSection("overview");
      setMessage("You have successfully logged out.");
      changePage("login", { keepMessage: true });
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
      (request) =>
        request.status === "declined" || request.status === "cancelled",
    ).length;

    const filteredRequests =
      myReqFilter === "all"
        ? requests
        : requests.filter((r) => r.status === myReqFilter);

    if (loadingRequests) {
      return (
        <section className="incoming-empty">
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
              <span className="request-summary-icon">
                <Send size={15} />
              </span>
            </div>
            <strong>{totalRequests}</strong>
            <small>All submitted requests</small>
          </article>

          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Pending</span>
              <span className="request-summary-icon pending-icon">
                <Clock size={15} />
              </span>
            </div>
            <strong>{pendingCount}</strong>
            <small>Waiting for tutor response</small>
          </article>

          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Accepted</span>
              <span className="request-summary-icon accepted-icon">
                <Check size={15} />
              </span>
            </div>
            <strong>{acceptedCount}</strong>
            <small>Approved &amp; scheduled</small>
          </article>

          <article className="request-summary-card">
            <div className="request-summary-top">
              <span>Declined / Cancelled</span>
              <span className="request-summary-icon declined-icon">
                <X size={15} />
              </span>
            </div>
            <strong>{declinedCount}</strong>
            <small>Closed requests</small>
          </article>
        </div>

        <div className="sessions-toolbar">
          <div
            className="incoming-filters"
            role="tablist"
            aria-label="Filter my requests"
          >
            {[
              { id: "all", label: "All", count: totalRequests },
              { id: "pending", label: "Pending", count: pendingCount },
              { id: "accepted", label: "Accepted", count: acceptedCount },
              {
                id: "declined",
                label: "Declined",
                count: requests.filter((r) => r.status === "declined").length,
              },
              {
                id: "cancelled",
                label: "Cancelled",
                count: requests.filter((r) => r.status === "cancelled").length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={myReqFilter === tab.id}
                className={`incoming-filter-pill ${
                  myReqFilter === tab.id ? "active" : ""
                }`}
                onClick={() => setMyReqFilter(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="incoming-filter-count">{tab.count}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn-incoming-accept"
            onClick={() => changeSection("tutors")}
          >
            <Plus size={15} />
            New Request
          </button>
        </div>

        {filteredRequests.length === 0 ? (
          <section className="incoming-empty">
            <div className="incoming-empty-icon">
              <Send size={22} />
            </div>
            <h2>
              {myReqFilter === "all"
                ? "No tutoring requests yet"
                : `No ${myReqFilter} requests`}
            </h2>
            <p>
              {myReqFilter === "all"
                ? "Find a peer tutor by subject and schedule to send your first request."
                : `You currently have no ${myReqFilter} tutoring requests.`}
            </p>
            <button
              type="button"
              className="btn-minimal-primary btn-with-icon"
              onClick={() => changeSection("tutors")}
            >
              Find a Tutor <ArrowRight size={15} />
            </button>
          </section>
        ) : (
          <div className="sessions-card-grid">
            {filteredRequests.map((request) => {
              const tutorLabel =
                request.tutor_name || `Tutor #${request.tutor_id}`;
              return (
                <article className="incoming-card" key={request.id}>
                  <div className="incoming-card-main">
                    <div className="incoming-card-top">
                      <span className="incoming-avatar">
                        {request.subject?.charAt(0).toUpperCase() || "S"}
                      </span>

                      <div className="incoming-title-group">
                        <div className="incoming-subject-row">
                          <h2>{request.subject}</h2>
                          <span
                            className={`incoming-status status-${request.status}`}
                          >
                            {request.status}
                          </span>
                        </div>
                        <p className="incoming-tutee">
                          With <strong>{tutorLabel}</strong>
                          <span className="incoming-submitted">
                            {" · Req #"}
                            {request.id}
                            {request.created_at
                              ? ` · ${new Date(
                                  request.created_at,
                                ).toLocaleDateString("en-PH", {
                                  month: "short",
                                  day: "numeric",
                                })}`
                              : ""}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="incoming-meta">
                      <span className="incoming-meta-chip">
                        <Calendar size={14} />
                        {formatDate(request.preferred_date)}
                      </span>
                      <span className="incoming-meta-chip">
                        <Clock size={14} />
                        {formatTime(request.preferred_start_time)} –{" "}
                        {formatTime(request.preferred_end_time)}
                      </span>
                    </div>
                  </div>

                  <div className="tutor-card-min-foot">
                    {request.status === "pending" && (
                      <button
                        type="button"
                        className="btn-incoming-decline"
                        onClick={() => handleCancelRequest(request.id)}
                        disabled={cancellingRequest !== null}
                      >
                        <X size={14} />
                        {cancellingRequest === request.id
                          ? "Cancelling..."
                          : "Cancel Request"}
                      </button>
                    )}

                    {request.status === "accepted" && (
                      <button
                        type="button"
                        className="btn-slot-add"
                        onClick={() => changeSection("sessions")}
                      >
                        View in Sessions <ArrowRight size={13} />
                      </button>
                    )}

                    {(request.status === "declined" ||
                      request.status === "cancelled") && (
                      <>
                        <button
                          type="button"
                          className="btn-slot-add"
                          onClick={() => changeSection("tutors")}
                        >
                          Find Another Tutor <ArrowRight size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn-incoming-decline"
                          onClick={() => handleDeleteRequest(request.id)}
                          disabled={deletingRequest !== null}
                        >
                          <Trash2 size={14} />
                          {deletingRequest === request.id
                            ? "Deleting..."
                            : "Delete Request"}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  // ROLE-SPECIFIC OVERVIEW
  function renderOverview() {
    if (user.role === "tutee") {
      return (
        <div className="overview-page">
          <div className="page-heading">
            <p className="eyebrow">TUTEE DASHBOARD</p>
            <h1>Welcome, {user.full_name}</h1>
            <p>Find peer tutors, manage your requests, and track your sessions.</p>
          </div>

          <div className="dashboard-cards overview-grid-4">
            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("tutors")}
            >
              <span className="summary-icon">
                <Search size={18} />
              </span>
              <strong>Find Tutors</strong>
              <span>Match with available tutors by subject and schedule.</span>
              <small className="summary-link">
                Browse tutors <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("requests")}
            >
              <span className="summary-icon">
                <Send size={18} />
              </span>
              <strong>My Requests</strong>
              <span>Track pending, accepted, or declined tutoring requests.</span>
              <small className="summary-link">
                View requests <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("sessions")}
            >
              <span className="summary-icon">
                <Calendar size={18} />
              </span>
              <strong>My Sessions</strong>
              <span>View your upcoming and completed tutoring schedule.</span>
              <small className="summary-link">
                View sessions <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("feedback")}
            >
              <span className="summary-icon">
                <MessageSquare size={18} />
              </span>
              <strong>Session Feedback</strong>
              <span>Rate completed sessions and share feedback with tutors.</span>
              <small className="summary-link">
                Leave feedback <ArrowRight size={13} />
              </small>
            </button>
          </div>

          <section className="overview-banner">
            <div>
              <h2>Need help with a subject?</h2>
              <p>
                Search by subject and preferred time to see conflict-free peer
                tutors ready to help.
              </p>
            </div>
            <button
              type="button"
              className="btn-minimal-primary btn-with-icon"
              onClick={() => changeSection("tutors")}
            >
              Find a Tutor <ArrowRight size={15} />
            </button>
          </section>
        </div>
      );
    }

    if (user.role === "tutor") {
      return (
        <div className="overview-page">
          <div className="page-heading">
            <p className="eyebrow">TUTOR DASHBOARD</p>
            <h1>Welcome, {user.full_name}</h1>
            <p>
              Respond to student requests, manage your sessions, and review
              feedback.
            </p>
          </div>

          <div className="dashboard-cards overview-grid-4">
            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("incoming-requests")}
            >
              <span className="summary-icon">
                <Inbox size={18} />
              </span>
              <strong>Incoming Requests</strong>
              <span>Accept or decline tutoring requests sent by students.</span>
              <small className="summary-link">
                View requests <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("sessions")}
            >
              <span className="summary-icon">
                <Calendar size={18} />
              </span>
              <strong>My Sessions</strong>
              <span>Check your upcoming schedule and session history.</span>
              <small className="summary-link">
                View sessions <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("feedback")}
            >
              <span className="summary-icon">
                <MessageSquare size={18} />
              </span>
              <strong>Session Feedback</strong>
              <span>Read ratings and comments from students you tutored.</span>
              <small className="summary-link">
                View reviews <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("profile")}
            >
              <span className="summary-icon">
                <UserCog size={18} />
              </span>
              <strong>Profile Settings</strong>
              <span>Update your bio, teaching subjects, and availability.</span>
              <small className="summary-link">
                Manage profile <ArrowRight size={13} />
              </small>
            </button>
          </div>

          <section className="overview-banner">
            <div>
              <h2>Ready to help students?</h2>
              <p>
                Keep your availability up to date and check incoming requests so
                tutees can book conflict-free sessions.
              </p>
            </div>
            <button
              type="button"
              className="btn-minimal-primary btn-with-icon"
              onClick={() => changeSection("incoming-requests")}
            >
              Check Requests <ArrowRight size={15} />
            </button>
          </section>
        </div>
      );
    }

    if (user.role === "adviser") {
      return (
        <div className="overview-page">
          <div className="page-heading">
            <p className="eyebrow">ADVISER DASHBOARD</p>
            <h1>Welcome, {user.full_name}</h1>
            <p>
              Oversee peer tutors, monitor tutoring sessions, and review
              feedback.
            </p>
          </div>

          <div className="dashboard-cards overview-grid-4">
            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("manage-tutors")}
            >
              <span className="summary-icon">
                <Users size={18} />
              </span>
              <strong>Manage Tutors</strong>
              <span>View active peer tutors and manage tutor accounts.</span>
              <small className="summary-link">
                Manage tutors <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("monitor-sessions")}
            >
              <span className="summary-icon">
                <Activity size={18} />
              </span>
              <strong>Monitor Sessions</strong>
              <span>Track scheduled, completed, and cancelled sessions.</span>
              <small className="summary-link">
                View sessions <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("feedback")}
            >
              <span className="summary-icon">
                <MessageSquare size={18} />
              </span>
              <strong>Session Feedback</strong>
              <span>Review tutee ratings and comments across sessions.</span>
              <small className="summary-link">
                View feedback <ArrowRight size={13} />
              </small>
            </button>

            <button
              type="button"
              className="summary-card"
              onClick={() => changeSection("profile")}
            >
              <span className="summary-icon">
                <UserCog size={18} />
              </span>
              <strong>Profile Settings</strong>
              <span>View your adviser account details.</span>
              <small className="summary-link">
                View profile <ArrowRight size={13} />
              </small>
            </button>
          </div>

          <section className="overview-banner">
            <div>
              <h2>Academic oversight at a glance</h2>
              <p>
                Monitor tutoring activity and review session feedback to keep
                peer tutoring quality high.
              </p>
            </div>
            <button
              type="button"
              className="btn-minimal-primary btn-with-icon"
              onClick={() => changeSection("monitor-sessions")}
            >
              Monitor Sessions <ArrowRight size={15} />
            </button>
          </section>
        </div>
      );
    }

    return null;
  }

  // DASHBOARD CONTENT
  function renderDashboardContent() {
    // Check whether the current role can access this section.
    const allowedSections = [...menuItems.map((item) => item.id), "profile"];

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
      const quickSubjects = [
        "Programming",
        "Mathematics",
        "Data Structures",
        "Web Development",
        "Database",
      ];
      const quickTimes = [
        { label: "9–10 AM", start: "09:00", end: "10:00" },
        { label: "10–11 AM", start: "10:00", end: "11:00" },
        { label: "1–2 PM", start: "13:00", end: "14:00" },
        { label: "2–3 PM", start: "14:00", end: "15:00" },
        { label: "3–4 PM", start: "15:00", end: "16:00" },
      ];

      return (
        <div className="find-tutors-page">
          <div className="page-heading">
            <p className="eyebrow">TUTOR DIRECTORY</p>
            <h1>Find Tutors</h1>
            <p>
              Match with available peer tutors by subject and schedule.
            </p>
          </div>

          <section className="finder-card">
            <form className="finder-form" onSubmit={handleTutorSearch}>
              <div className="finder-bar">
                <div className="finder-field finder-subject">
                  <label htmlFor="searchSubject">Subject</label>
                  <input
                    id="searchSubject"
                    type="text"
                    placeholder="e.g. Programming, Math"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>

                <div className="finder-field">
                  <label htmlFor="preferredDate">Date</label>
                  <input
                    id="preferredDate"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </div>

                <div className="finder-field">
                  <label htmlFor="startTime">Start</label>
                  <input
                    id="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>

                <div className="finder-field">
                  <label htmlFor="endTime">End</label>
                  <input
                    id="endTime"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn-incoming-accept finder-submit"
                  disabled={searching}
                >
                  <Search size={15} />
                  {searching ? "Searching..." : "Search"}
                </button>
              </div>

              <div className="finder-presets-wrap">
                <div className="finder-preset-group">
                  <span className="finder-preset-label">Subjects:</span>
                  {quickSubjects.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`day-preset-btn ${
                        subject.toLowerCase() === item.toLowerCase()
                          ? "active-preset"
                          : ""
                      }`}
                      onClick={() => setSubject(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="finder-preset-group">
                  <span className="finder-preset-label">Time:</span>
                  {quickTimes.map((slot) => (
                    <button
                      key={slot.label}
                      type="button"
                      className={`day-preset-btn ${
                        startTime === slot.start && endTime === slot.end
                          ? "active-preset"
                          : ""
                      }`}
                      onClick={() => {
                        setStartTime(slot.start);
                        setEndTime(slot.end);
                      }}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </section>

          {searchDone && (
            <section className="finder-results-section">
              <div className="finder-results-head">
                <h2>Matching Tutors</h2>
                <span className="incoming-filter-count">
                  {matchingTutors.length} found
                </span>
              </div>

              {matchingTutors.length === 0 ? (
                <div className="incoming-empty">
                  <div className="incoming-empty-icon">
                    <Search size={22} />
                  </div>
                  <h2>No matching tutors found</h2>
                  <p>
                    No tutors are available for <strong>{subject}</strong> on{" "}
                    {formatDate(preferredDate)} at {formatTime(startTime)} –{" "}
                    {formatTime(endTime)}. Try another time or subject.
                  </p>
                </div>
              ) : (
                <div className="sessions-card-grid">
                  {matchingTutors.map((tutor) => (
                    <article className="tutor-card-min" key={tutor.tutor_id}>
                      <div className="incoming-card-top">
                        <span className="incoming-avatar">
                          {tutor.full_name?.charAt(0).toUpperCase() || "T"}
                        </span>

                        <div className="incoming-title-group">
                          <div className="incoming-subject-row">
                            <h3>{tutor.full_name}</h3>
                            <span className="account-role-pill">
                              {tutor.matched_subject}
                            </span>
                          </div>
                          <p className="tutor-bio-min">
                            {tutor.bio || "Peer tutor ready to help."}
                          </p>
                        </div>
                      </div>

                      <div className="incoming-meta">
                        <span className="incoming-meta-chip">
                          <Calendar size={14} />
                          {tutor.available_day}
                        </span>
                        <span className="incoming-meta-chip">
                          <Clock size={14} />
                          {formatTime(tutor.available_start_time || tutor.start_time)} –{" "}
                          {formatTime(tutor.available_end_time || tutor.end_time)}
                        </span>
                      </div>

                      <div className="tutor-card-min-foot">
                        <button
                          type="button"
                          className="btn-incoming-accept"
                          onClick={() => setConfirmRequestTutor(tutor)}
                          disabled={sendingRequest !== null}
                        >
                          <Send size={14} />
                          {sendingRequest === tutor.tutor_id
                            ? "Sending..."
                            : "Send Request"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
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
      const pendingCount = incomingRequests.filter(
        (r) => r.status === "pending",
      ).length;
      const acceptedCount = incomingRequests.filter(
        (r) => r.status === "accepted",
      ).length;
      const declinedCount = incomingRequests.filter(
        (r) => r.status === "declined",
      ).length;

      const filteredIncoming =
        incomingFilter === "all"
          ? incomingRequests
          : incomingRequests.filter((r) => r.status === incomingFilter);

      const upcomingBooked = sessions.filter((s) => s.status === "scheduled");

      return (
        <div className="incoming-page">
          <div className="incoming-header">
            <div className="page-heading">
              <p className="eyebrow">TUTOR ACTIVITY</p>
              <h1>Incoming Requests</h1>
              <p>Review requests alongside your weekly availability and booked schedule.</p>
            </div>

            <div className="incoming-filters" role="tablist" aria-label="Filter requests">
              {[
                { id: "all", label: "All", count: incomingRequests.length },
                { id: "pending", label: "Pending", count: pendingCount },
                { id: "accepted", label: "Accepted", count: acceptedCount },
                { id: "declined", label: "Declined", count: declinedCount },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={incomingFilter === tab.id}
                  className={`incoming-filter-pill ${
                    incomingFilter === tab.id ? "active" : ""
                  }`}
                  onClick={() => setIncomingFilter(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span className="incoming-filter-count">{tab.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="incoming-split">
            <div className="incoming-main-col">
              {loadingIncoming ? (
                <section className="incoming-empty">
                  <p className="loading-text">Loading incoming requests...</p>
                </section>
              ) : filteredIncoming.length === 0 ? (
                <section className="incoming-empty">
                  <div className="incoming-empty-icon">
                    <Inbox size={22} />
                  </div>
                  <h2>
                    {incomingFilter === "all"
                      ? "No incoming requests yet"
                      : `No ${incomingFilter} requests`}
                  </h2>
                  <p>
                    {incomingFilter === "all"
                      ? "When students request a session with you, they will appear here."
                      : `You currently have no ${incomingFilter} tutoring requests.`}
                  </p>
                </section>
              ) : (
                <div className="incoming-list">
                  {filteredIncoming.map((request) => {
                    const tuteeName = request.tutee_name || "Student";
                    const isBusy = updatingRequest === request.id;

                    return (
                      <article className="incoming-card" key={request.id}>
                        <div className="incoming-card-main">
                          <div className="incoming-card-top">
                            <span className="incoming-avatar">
                              {tuteeName.charAt(0).toUpperCase()}
                            </span>

                            <div className="incoming-title-group">
                              <div className="incoming-subject-row">
                                <h2>{request.subject}</h2>
                                <span
                                  className={`incoming-status status-${request.status}`}
                                >
                                  {request.status}
                                </span>
                              </div>
                              <p className="incoming-tutee">
                                Requested by <strong>{tuteeName}</strong>
                                {request.created_at && (
                                  <span className="incoming-submitted">
                                    {" · "}
                                    {new Date(request.created_at).toLocaleDateString(
                                      "en-PH",
                                      { month: "short", day: "numeric" },
                                    )}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="incoming-meta">
                            <span className="incoming-meta-chip">
                              <Calendar size={14} />
                              {formatDate(request.preferred_date)}
                            </span>
                            <span className="incoming-meta-chip">
                              <Clock size={14} />
                              {formatTime(request.preferred_start_time)} –{" "}
                              {formatTime(request.preferred_end_time)}
                            </span>
                          </div>
                        </div>

                        {request.status === "pending" && (
                          <div className="incoming-actions">
                            <button
                              type="button"
                              className="btn-incoming-accept"
                              onClick={() =>
                                handleUpdateRequest(request.id, "accept")
                              }
                              disabled={updatingRequest !== null}
                            >
                              <Check size={15} />
                              {isBusy ? "Updating..." : "Accept"}
                            </button>

                            <button
                              type="button"
                              className="btn-incoming-decline"
                              onClick={() =>
                                handleUpdateRequest(request.id, "decline")
                              }
                              disabled={updatingRequest !== null}
                            >
                              <X size={15} />
                              Decline
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="schedule-side-panel" aria-label="My Schedule and Availability">
              <div className="schedule-tabs" role="tablist" aria-label="Schedule panels">
                <button
                  type="button"
                  role="tab"
                  aria-selected={scheduleTab === "calendar"}
                  className={`schedule-tab-btn ${scheduleTab === "calendar" ? "active" : ""}`}
                  onClick={() => setScheduleTab("calendar")}
                >
                  Calendar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scheduleTab === "availability"}
                  className={`schedule-tab-btn ${scheduleTab === "availability" ? "active" : ""}`}
                  onClick={() => setScheduleTab("availability")}
                >
                  Availability
                  <span className="incoming-filter-count">
                    {tutorAvailability.length}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scheduleTab === "booked"}
                  className={`schedule-tab-btn ${scheduleTab === "booked" ? "active" : ""}`}
                  onClick={() => setScheduleTab("booked")}
                >
                  Booked
                  <span className="incoming-filter-count">
                    {upcomingBooked.length}
                  </span>
                </button>
              </div>

              {scheduleTab === "calendar" && (
                <TutorScheduleCalendar
                  availability={tutorAvailability}
                  sessions={sessions}
                  incomingRequests={incomingRequests}
                  updatingRequest={updatingRequest}
                  onAcceptRequest={(id) => handleUpdateRequest(id, "accept")}
                  onQuickBreak={handleQuickBreakFromTimeline}
                  onQuickOpenSlot={handleQuickOpenSlotFromTimeline}
                  onDayOff={handleDayOff}
                  dayOffBackups={dayOffBackups}
                  onRestoreDayOff={handleRestoreDayOff}
                />
              )}

              {scheduleTab === "availability" && (
                <div className="schedule-card">
                  <div className="schedule-card-head">
                    <div>
                      <h3>My Availability</h3>
                      <p>Weekly open time slots</p>
                    </div>
                    <div className="schedule-head-btns">
                      <button
                        type="button"
                        className="btn-slot-add"
                        onClick={openBreakModal}
                      >
                        <Coffee size={13} />
                        Break
                      </button>
                      <button
                        type="button"
                        className="btn-slot-add"
                        onClick={openAddSlotModal}
                      >
                        <Plus size={14} />
                        Add slot
                      </button>
                    </div>
                  </div>

                  {tutorAvailability.length === 0 ? (
                    <p className="schedule-empty-note">
                      No availability slots set yet. Add your free days and hours above.
                    </p>
                  ) : (
                    <ul className="schedule-slot-list">
                      {tutorAvailability.map((slot) => (
                        <li className="schedule-slot-item" key={slot.id}>
                          <div>
                            <strong>{slot.available_day}</strong>
                            <span>
                              {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                            </span>
                          </div>
                          <div className="slot-item-actions">
                            <button
                              type="button"
                              className="slot-edit-btn"
                              onClick={() => startEditSlot(slot)}
                              title="Edit slot"
                              aria-label="Edit slot"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="slot-delete-btn"
                              onClick={() => handleDeleteAvailability(slot.id)}
                              title="Remove slot"
                              aria-label="Remove slot"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {scheduleTab === "booked" && (
                <div className="schedule-card">
                  <div className="schedule-card-head">
                    <div>
                      <h3>Booked Schedule</h3>
                      <p>Upcoming scheduled sessions</p>
                    </div>
                    <span className="incoming-filter-count">
                      {upcomingBooked.length}
                    </span>
                  </div>

                  {upcomingBooked.length === 0 ? (
                    <p className="schedule-empty-note">
                      No upcoming scheduled sessions yet.
                    </p>
                  ) : (
                    <ul className="schedule-slot-list">
                      {upcomingBooked.map((s) => (
                        <li className="schedule-slot-item" key={s.id}>
                          <div>
                            <strong>{s.tutee_name || "Student"}</strong>
                            <span>
                              {formatDate(s.session_date)} · {formatTime(s.start_time)} –{" "}
                              {formatTime(s.end_time)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      );
    }

    // ADVISER: MANAGE TUTORS
    if (user.role === "adviser" && activeSection === "manage-tutors") {
      const activeTutorCount = managedTutors.filter(
        (tutor) =>
          tutor.account_status !== "deactivated" &&
          tutor.profile_status !== "inactive",
      ).length;
      const inactiveTutorCount = managedTutors.length - activeTutorCount;
      const normalizedTutorSearch = tutorSearch.trim().toLowerCase();
      const filteredTutors = managedTutors
        .filter((tutor) => {
          const isActive =
            tutor.account_status !== "deactivated" &&
            tutor.profile_status !== "inactive";
          if (tutorFilter === "active" && !isActive) return false;
          if (tutorFilter === "inactive" && isActive) return false;
          if (!normalizedTutorSearch) return true;

          return [tutor.full_name, tutor.email, tutor.subjects, tutor.bio]
            .some((value) =>
              String(value || "").toLowerCase().includes(normalizedTutorSearch),
            );
        })
        .slice()
        .sort((a, b) =>
          String(a.full_name || "").localeCompare(String(b.full_name || "")),
        );

      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">ADVISER MANAGEMENT</p>
            <h1>Manage Tutors</h1>
            <p>View and manage tutor accounts.</p>
          </div>

          <div className="session-summary-grid tutor-summary-grid">
            <div className="session-summary-card">
              <div className="session-summary-icon total-icon">01</div>
              <div>
                <span>Total Tutors</span>
                <strong>{managedTutors.length}</strong>
                <small>Registered accounts</small>
              </div>
            </div>
            <div className="session-summary-card">
              <div className="session-summary-icon completed-icon">02</div>
              <div>
                <span>Active</span>
                <strong>{activeTutorCount}</strong>
                <small>Available tutors</small>
              </div>
            </div>
            <div className="session-summary-card">
              <div className="session-summary-icon cancelled-icon">03</div>
              <div>
                <span>Inactive</span>
                <strong>{inactiveTutorCount}</strong>
                <small>Deactivated accounts</small>
              </div>
            </div>
          </div>

          <section className="session-list-panel">
            <div className="sessions-toolbar tutor-toolbar">
              <div className="incoming-filters" role="tablist" aria-label="Filter tutors">
                {[
                  { id: "all", label: "All", count: managedTutors.length },
                  { id: "active", label: "Active", count: activeTutorCount },
                  { id: "inactive", label: "Inactive", count: inactiveTutorCount },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={tutorFilter === tab.id}
                    className={`incoming-filter-pill ${
                      tutorFilter === tab.id ? "active" : ""
                    }`}
                    onClick={() => setTutorFilter(tab.id)}
                  >
                    <span>{tab.label}</span>
                    <span className="incoming-filter-count">{tab.count}</span>
                  </button>
                ))}
              </div>

              <div className="sessions-controls">
                <label className="tutor-search">
                  <Search size={15} />
                  <input
                    type="search"
                    value={tutorSearch}
                    onChange={(e) => setTutorSearch(e.target.value)}
                    placeholder="Search tutors..."
                    aria-label="Search tutors"
                  />
                </label>

                <div className="view-toggle" role="group" aria-label="View mode">
                  <button
                    type="button"
                    className={`view-toggle-btn ${tutorView === "cards" ? "active" : ""}`}
                    onClick={() => setTutorView("cards")}
                    title="Cards view"
                  >
                    <LayoutGrid size={15} />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn ${tutorView === "table" ? "active" : ""}`}
                    onClick={() => setTutorView("table")}
                    title="Table view"
                  >
                    <Table2 size={15} />
                    <span>Table</span>
                  </button>
                </div>
              </div>
            </div>

            {loadingTutors ? (
              <div className="incoming-empty">
                <p className="loading-text">Loading tutors...</p>
              </div>
            ) : filteredTutors.length === 0 ? (
              <div className="incoming-empty">
                <div className="incoming-empty-icon">
                  <Users size={22} />
                </div>
                <h2>No tutors found</h2>
                <p>
                  {normalizedTutorSearch
                    ? "Try a different tutor name, email, subject, or bio."
                    : "Tutor accounts will appear here when they are registered."}
                </p>
              </div>
            ) : tutorView === "cards" ? (
              <div className="sessions-card-grid tutor-card-grid">
                {filteredTutors.map((tutor) => {
                  const isActive =
                    tutor.account_status !== "deactivated" &&
                    tutor.profile_status !== "inactive";
                  return (
                    <article className="session-card-min tutor-card" key={tutor.id}>
                      <div className="session-card-min-top">
                        <span className="session-id-tag">TUTOR #{tutor.id}</span>
                        <span
                          className={`incoming-status ${
                            isActive ? "status-accepted" : "status-declined"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <h3 className="session-card-min-title">{tutor.full_name}</h3>
                      <p className="tutor-email">{tutor.email}</p>
                      <div className="tutor-subjects">
                        {tutor.subjects
                          ? tutor.subjects.split(", ").map((subject) => (
                              <span key={subject}>{subject}</span>
                            ))
                          : <span>No subjects listed</span>}
                      </div>
                      {tutor.bio && <p className="tutor-bio">{tutor.bio}</p>}
                      <div className="tutor-card-stats">
                        <div>
                          <strong>{Number(tutor.total_sessions || 0)}</strong>
                          <span>Total sessions</span>
                        </div>
                        <div>
                          <strong>{Number(tutor.completed_sessions || 0)}</strong>
                          <span>Completed</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-danger-outline tutor-action"
                        disabled={!isActive || deactivatingTutor === tutor.id}
                        onClick={() =>
                          setConfirmDialog({
                            title: `Deactivate ${tutor.full_name}?`,
                            description:
                              "This will deactivate the tutor account and profile. The tutor will no longer be available for matching.",
                            confirmLabel: "Deactivate Tutor",
                            cancelLabel: "Cancel",
                            danger: true,
                            onConfirm: () => deactivateTutor(tutor),
                          })
                        }
                      >
                        {deactivatingTutor === tutor.id
                          ? "Deactivating..."
                          : isActive
                            ? "Deactivate"
                            : "Already inactive"}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="sessions-table-wrap">
                <table className="sessions-table tutor-table">
                  <thead>
                    <tr>
                      <th>Tutor</th>
                      <th>Subjects</th>
                      <th>Status</th>
                      <th>Sessions</th>
                      <th>Completed</th>
                      <th aria-label="Actions"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTutors.map((tutor) => {
                      const isActive =
                        tutor.account_status !== "deactivated" &&
                        tutor.profile_status !== "inactive";
                      return (
                        <tr key={tutor.id}>
                          <td>
                            <strong className="tutor-table-name">{tutor.full_name}</strong>
                            <span className="tutor-table-email">{tutor.email}</span>
                          </td>
                          <td>{tutor.subjects || "None"}</td>
                          <td>
                            <span
                              className={`incoming-status ${
                                isActive ? "status-accepted" : "status-declined"
                              }`}
                            >
                              {isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>{Number(tutor.total_sessions || 0)}</td>
                          <td>{Number(tutor.completed_sessions || 0)}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-danger-outline table-action"
                              disabled={!isActive || deactivatingTutor === tutor.id}
                              onClick={() =>
                                setConfirmDialog({
                                  title: `Deactivate ${tutor.full_name}?`,
                                  description:
                                    "This will deactivate the tutor account and profile. The tutor will no longer be available for matching.",
                                  confirmLabel: "Deactivate Tutor",
                                  cancelLabel: "Cancel",
                                  danger: true,
                                  onConfirm: () => deactivateTutor(tutor),
                                })
                              }
                            >
                              {deactivatingTutor === tutor.id ? "..." : "Deactivate"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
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

      const filteredSessions = sessions
        .filter((s) =>
          sessionFilter === "all" ? true : s.status === sessionFilter,
        )
        .slice()
        .sort((a, b) => {
          if (sessionSort === "oldest") {
            return String(a.session_date || "").localeCompare(
              String(b.session_date || ""),
            );
          }
          if (sessionSort === "status") {
            return String(a.status || "").localeCompare(String(b.status || ""));
          }
          return String(b.session_date || "").localeCompare(
            String(a.session_date || ""),
          );
        });

      return (
        <div className="sessions-page">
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
            <div className="sessions-toolbar">
              <div className="incoming-filters" role="tablist" aria-label="Filter sessions">
                {[
                  { id: "all", label: "All", count: sessions.length },
                  { id: "scheduled", label: "Scheduled", count: scheduledCount },
                  { id: "completed", label: "Completed", count: completedCount },
                  { id: "cancelled", label: "Cancelled", count: cancelledCount },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={sessionFilter === tab.id}
                    className={`incoming-filter-pill ${
                      sessionFilter === tab.id ? "active" : ""
                    }`}
                    onClick={() => setSessionFilter(tab.id)}
                  >
                    <span>{tab.label}</span>
                    <span className="incoming-filter-count">{tab.count}</span>
                  </button>
                ))}
              </div>

              <div className="sessions-controls">
                <select
                  className="sessions-sort-select"
                  value={sessionSort}
                  onChange={(e) => setSessionSort(e.target.value)}
                  aria-label="Sort sessions"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="oldest">Sort: Oldest</option>
                  <option value="status">Sort: Status</option>
                </select>

                <div className="view-toggle" role="group" aria-label="View mode">
                  <button
                    type="button"
                    className={`view-toggle-btn ${
                      sessionView === "cards" ? "active" : ""
                    }`}
                    onClick={() => setSessionView("cards")}
                    title="Cards view"
                  >
                    <LayoutGrid size={15} />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn ${
                      sessionView === "table" ? "active" : ""
                    }`}
                    onClick={() => setSessionView("table")}
                    title="Table view"
                  >
                    <Table2 size={15} />
                    <span>Table</span>
                  </button>
                </div>
              </div>
            </div>

            {loadingSessions ? (
              <div className="incoming-empty">
                <p className="loading-text">Loading sessions...</p>
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="incoming-empty">
                <div className="incoming-empty-icon">
                  <Calendar size={22} />
                </div>
                <h2>
                  {sessionFilter === "all"
                    ? "No sessions yet"
                    : `No ${sessionFilter} sessions`}
                </h2>
                <p>
                  {isAdviser
                    ? "Tutoring sessions will appear here when requests are accepted."
                    : "Your tutoring sessions will appear here once a tutor accepts your request."}
                </p>
              </div>
            ) : sessionView === "cards" ? (
              <div className="sessions-card-grid">
                {filteredSessions.map((session) => {
                  const otherPerson =
                    user.role === "tutee"
                      ? session.tutor_name
                      : user.role === "tutor"
                        ? session.tutee_name
                        : null;

                  const statusClass =
                    session.status === "completed"
                      ? "status-accepted"
                      : session.status === "cancelled"
                        ? "status-declined"
                        : "status-pending";

                  return (
                    <article className="session-card-min" key={session.id}>
                      <div className="session-card-min-top">
                        <span className="session-id-tag">
                          SESSION #{session.id}
                        </span>
                        <span className={`incoming-status ${statusClass}`}>
                          {session.status}
                        </span>
                      </div>

                      <h3 className="session-card-min-title">
                        {isAdviser
                          ? `${session.tutor_name || "Tutor"} → ${session.tutee_name || "Tutee"}`
                          : otherPerson || "Assigned user"}
                      </h3>

                      {!isAdviser && (
                        <p className="session-card-min-role">
                          {user.role === "tutee" ? "Peer Tutor" : "Tutee"} · Req #
                          {session.request_id}
                        </p>
                      )}

                      <div className="incoming-meta">
                        <span className="incoming-meta-chip">
                          <Calendar size={14} />
                          {formatSessionDate(session.session_date)}
                        </span>
                        <span className="incoming-meta-chip">
                          <Clock size={14} />
                          {formatSessionTime(session.start_time)} –{" "}
                          {formatSessionTime(session.end_time)}
                        </span>
                      </div>

                      {session.status === "scheduled" && !isAdviser && (
                        <div className="incoming-actions">
                          <button
                            type="button"
                            className="btn-incoming-accept"
                            onClick={() =>
                              handleSessionStatusChange(session.id, "completed")
                            }
                            disabled={
                              updatingSession !== null || deletingSession !== null
                            }
                          >
                            <Check size={14} />
                            {updatingSession === session.id
                              ? "Updating..."
                              : "Mark Completed"}
                          </button>
                          <button
                            type="button"
                            className="btn-incoming-decline"
                            onClick={() =>
                              handleSessionStatusChange(session.id, "cancelled")
                            }
                            disabled={
                              updatingSession !== null || deletingSession !== null
                            }
                          >
                            <X size={14} />
                            Cancel Session
                          </button>
                          {user.role === "tutor" && (
                            <button
                              type="button"
                              className="btn-incoming-decline"
                              onClick={() => handleDeleteSession(session)}
                              disabled={
                                updatingSession !== null ||
                                deletingSession !== null
                              }
                            >
                              <Trash2 size={14} />
                              {deletingSession === session.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="sessions-table-wrap">
                <table className="sessions-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      {isAdviser ? (
                        <>
                          <th>Tutor</th>
                          <th>Tutee</th>
                        </>
                      ) : (
                        <th>{user.role === "tutee" ? "Tutor" : "Tutee"}</th>
                      )}
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSessions.map((session) => {
                      const otherPerson =
                        user.role === "tutee"
                          ? session.tutor_name
                          : session.tutee_name;
                      const statusClass =
                        session.status === "completed"
                          ? "status-accepted"
                          : session.status === "cancelled"
                            ? "status-declined"
                            : "status-pending";

                      return (
                        <tr key={session.id}>
                          <td className="mono-cell">#{session.id}</td>
                          {isAdviser ? (
                            <>
                              <td>{session.tutor_name || "—"}</td>
                              <td>{session.tutee_name || "—"}</td>
                            </>
                          ) : (
                            <td>
                              <strong>{otherPerson || "—"}</strong>
                            </td>
                          )}
                          <td>{formatSessionDate(session.session_date)}</td>
                          <td className="mono-cell">
                            {formatSessionTime(session.start_time)} –{" "}
                            {formatSessionTime(session.end_time)}
                          </td>
                          <td>
                            <span className={`incoming-status ${statusClass}`}>
                              {session.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      );
    }

    // TUTOR & ADVISER: SESSION FEEDBACK VIEW
    if (
      (user.role === "tutor" || user.role === "adviser") &&
      activeSection === "feedback"
    ) {
      const isAdviser = user.role === "adviser";
      const avgRating =
        feedbackList.length > 0
          ? (
              feedbackList.reduce((sum, f) => sum + Number(f.rating || 0), 0) /
              feedbackList.length
            ).toFixed(1)
          : "0.0";

      return (
        <div className="incoming-page">
          <div className="incoming-header">
            <div className="page-heading">
              <p className="eyebrow">
                {isAdviser ? "QUALITY OVERSIGHT" : "STUDENT REVIEWS"}
              </p>
              <h1>Session Feedback</h1>
              <p>
                {isAdviser
                  ? "View ratings and comments submitted across completed tutoring sessions."
                  : "See ratings and comments from students you have tutored."}
              </p>
            </div>

            {feedbackList.length > 0 && (
              <div className="feedback-avg-pill">
                <Star size={16} fill="#f59e0b" color="#f59e0b" />
                <strong>{avgRating}</strong>
                <span>
                  ({feedbackList.length} review
                  {feedbackList.length !== 1 ? "s" : ""})
                </span>
              </div>
            )}
          </div>

          {loadingFeedback ? (
            <section className="incoming-empty">
              <p className="loading-text">Loading session feedback...</p>
            </section>
          ) : feedbackList.length === 0 ? (
            <section className="incoming-empty">
              <div className="incoming-empty-icon">
                <MessageSquare size={22} />
              </div>
              <h2>No feedback yet</h2>
              <p>
                {isAdviser
                  ? "Submitted tutee ratings and comments will appear here."
                  : "Once students rate your completed sessions, their reviews will appear here."}
              </p>
            </section>
          ) : (
            <div className="sessions-card-grid">
              {feedbackList.map((item) => (
                <article className="session-card-min" key={item.id}>
                  <div className="session-card-min-top">
                    <span className="session-id-tag">
                      SESSION #{item.session_id}
                    </span>
                    <span className="feedback-stars-inline">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={14}
                          fill={n <= Number(item.rating) ? "#f59e0b" : "none"}
                          color={
                            n <= Number(item.rating) ? "#f59e0b" : "#cbd5e1"
                          }
                        />
                      ))}
                    </span>
                  </div>

                  <h3 className="session-card-min-title">
                    {isAdviser
                      ? `${item.tutee_name || "Tutee"} → ${item.tutor_name || "Tutor"}`
                      : item.tutee_name || "Student"}
                  </h3>

                  <p className="feedback-comment-text">
                    {item.comment
                      ? `"${item.comment}"`
                      : "No written comment provided."}
                  </p>

                  <div className="incoming-meta">
                    <span className="incoming-meta-chip">
                      <Calendar size={14} />
                      {formatDate(item.session_date)}
                    </span>
                    <span className="incoming-meta-chip">
                      <Clock size={14} />
                      {formatTime(item.start_time)} – {formatTime(item.end_time)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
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
      const initials = user.full_name
        ?.split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");

      return (
        <>
          <div className="page-heading">
            <p className="eyebrow">ACCOUNT SETTINGS</p>
            <h1>Profile Settings</h1>
            <p>Manage your personal account information.</p>
          </div>

          <div className="profile-layout">
            <aside className="profile-summary-card">
              <div className="profile-summary-avatar">{initials || "U"}</div>
              <h2>{user.full_name}</h2>
              <p>{user.email}</p>
              <span className="profile-role-pill capitalize">{user.role}</span>

              <div className="profile-summary-meta">
                <div>
                  <span>Account status</span>
                  <strong>
                    <span className="profile-status-dot" />
                    Active
                  </strong>
                </div>
                <div>
                  <span>User ID</span>
                  <strong className="mono-cell">#{user.id}</strong>
                </div>
              </div>
            </aside>

            <section className="profile-edit-panel">
              <div className="profile-edit-header">
                <div>
                  <h2>Personal Information</h2>
                  <p>Update the details associated with your account.</p>
                </div>
              </div>

              <form className="profile-edit-form" onSubmit={handleProfileSave}>
                <div className="profile-form-grid">
                  <label className="profile-form-field">
                    <span>Full name</span>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      maxLength={100}
                      placeholder="Enter your full name"
                    />
                  </label>

                  <label className="profile-form-field">
                    <span>Email address</span>
                    <input type="email" value={user.email} disabled />
                    <small>Email addresses cannot be changed.</small>
                  </label>

                  <label className="profile-form-field">
                    <span>Account type</span>
                    <input
                      type="text"
                      value={user.role}
                      disabled
                      className="capitalize"
                    />
                  </label>
                </div>

                <div className="profile-form-actions">
                  <button
                    type="button"
                    className="btn-minimal-secondary"
                    disabled={savingProfile}
                    onClick={() => setProfileName(user.full_name || "")}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-minimal-primary"
                    disabled={
                      savingProfile ||
                      profileName.trim() === String(user.full_name || "")
                    }
                  >
                    {savingProfile ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </section>

            {user.role === "tutor" && (
              <section className="profile-security-panel">
                <div className="profile-edit-header">
                  <div>
                    <h2>Tutor Profile</h2>
                    <p>
                      {tutorProfile
                        ? "Update the bio shown to students."
                        : "Create a profile so students can find and request you."}
                    </p>
                  </div>
                </div>

                {loadingTutorProfile ? (
                  <p className="profile-security-note">Loading tutor profile...</p>
                ) : (
                  <form
                    className="profile-edit-form"
                    onSubmit={handleTutorProfileSave}
                  >
                    <label className="profile-form-field">
                      <span>Bio</span>
                      <textarea
                        value={tutorBio}
                        onChange={(e) => setTutorBio(e.target.value)}
                        maxLength={1000}
                        rows={4}
                        required
                      />
                      <small>{tutorBio.length}/1000 characters</small>
                    </label>

                    <div className="profile-form-actions">
                      {tutorProfile && (
                        <button
                          type="button"
                          className="btn-incoming-decline"
                          onClick={handleTutorProfileDelete}
                          disabled={deletingTutorProfile || savingTutorProfile}
                        >
                          <Trash2 size={14} />
                          {deletingTutorProfile ? "Deleting..." : "Delete Profile"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-minimal-secondary"
                        disabled={savingTutorProfile || deletingTutorProfile}
                        onClick={() => setTutorBio(tutorProfile?.bio || "")}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-minimal-primary"
                        disabled={
                          loadingTutorProfile ||
                          savingTutorProfile ||
                          deletingTutorProfile ||
                          (tutorProfile && tutorBio.trim() === tutorProfile.bio) ||
                          (!tutorProfile && !tutorBio.trim())
                        }
                      >
                        {savingTutorProfile
                          ? "Saving..."
                          : tutorProfile
                            ? "Save Bio"
                            : "Create Profile"}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            <section className="profile-security-panel">
              <div className="profile-edit-header">
                <div>
                  <h2>Password Recovery</h2>
                  <p>
                    {securityQuestionConfigured
                      ? "Update your recovery question or answer."
                      : "Set a security question so you can recover your account if you forget your password."}
                  </p>
                </div>
              </div>

              {loadingSecurityQuestion ? (
                <p className="profile-security-note">Loading recovery settings...</p>
              ) : (
                <form
                  className="profile-edit-form"
                  onSubmit={handleSecurityQuestionSave}
                >
                  <div className="profile-form-grid">
                    <label className="profile-form-field">
                      <span>Security question</span>
                      <select
                        value={selectedSecurityQuestion}
                        onChange={(e) =>
                          setSelectedSecurityQuestion(e.target.value)
                        }
                        required
                      >
                        {securityQuestionOptions.map((question) => (
                          <option key={question} value={question}>
                            {question}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="profile-form-field">
                      <label htmlFor="security-question-answer">Answer</label>
                      <div className="password-wrapper">
                        <input
                          id="security-question-answer"
                          type={showSecurityAnswer ? "text" : "password"}
                          value={securityAnswer}
                          onChange={(e) => setSecurityAnswer(e.target.value)}
                          minLength={2}
                          maxLength={200}
                          autoComplete="off"
                          required
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() =>
                            setShowSecurityAnswer((visible) => !visible)
                          }
                          aria-label={
                            showSecurityAnswer ? "Hide answer" : "Show answer"
                          }
                        >
                          {showSecurityAnswer ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                      <small>
                        Stored as a secure hash; the entered answer stays visible
                        here after saving.
                      </small>
                    </div>

                    <div className="profile-form-field">
                      <label htmlFor="security-current-password">
                        Current password
                      </label>
                      <div className="password-wrapper">
                        <input
                          id="security-current-password"
                          type={
                            showSecurityCurrentPassword ? "text" : "password"
                          }
                          value={securityCurrentPassword}
                          onChange={(e) =>
                            setSecurityCurrentPassword(e.target.value)
                          }
                          autoComplete="current-password"
                          required
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() =>
                            setShowSecurityCurrentPassword((visible) => !visible)
                          }
                          aria-label={
                            showSecurityCurrentPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showSecurityCurrentPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                      <small>Required to confirm this change.</small>
                    </div>
                  </div>

                  <div className="profile-form-actions">
                    <button
                      type="submit"
                      className="btn-minimal-primary"
                      disabled={savingSecurityQuestion}
                    >
                      {savingSecurityQuestion
                        ? "Saving..."
                        : "Save Recovery Question"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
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
      <>
      <main className={`app-dashboard ${sidebarOpen ? "" : "sidebar-hidden"}`}>
        <aside
          id="dashboard-navigation"
          className="sidebar"
          aria-hidden={!sidebarOpen}
          inert={!sidebarOpen}
        >
          <a
            className="sidebar-brand"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              changeSection("overview");
            }}
          >
            <img src={logoImg} alt="AcadLink logo" className="sidebar-logo-img" />
            <span>AcadLink</span>
          </a>
          <button
            type="button"
            className="sidebar-mobile-close"
            aria-label="Close navigation menu"
            onClick={closeSidebar}
          >
            <X size={18} />
          </button>

          <div className="sidebar-label">MENU</div>

          <nav className="sidebar-nav">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const badgeCount =
                item.id === "incoming-requests"
                  ? pendingIncomingCount
                  : item.id === "requests"
                    ? pendingMyRequestsCount
                    : 0;

              return (
                <button
                  key={item.id}
                  className={`nav-item ${
                    activeSection === item.id ? "active" : ""
                  }`}
                  onClick={() => {
                    changeSection(item.id);
                    if (window.innerWidth <= 900) closeSidebar();
                  }}
                >
                  <span className="nav-icon">
                    <Icon size={17} />
                  </span>
                  <span className="nav-label">{item.label}</span>
                  {badgeCount > 0 && (
                    <span className="nav-badge" aria-label={`${badgeCount} pending`}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Close navigation menu"
            onClick={closeSidebar}
          />
        )}

        <section className="dashboard-main">
          <header className="dashboard-topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setSidebarOpen((prev) => !prev)}
                ref={sidebarToggleRef}
                title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                aria-controls="dashboard-navigation"
                aria-expanded={sidebarOpen}
              >
                {sidebarOpen ? (
                  <PanelLeftClose size={16} />
                ) : (
                  <PanelLeftOpen size={16} />
                )}
              </button>

              {!sidebarOpen && (
                <button
                  type="button"
                  className="topbar-brand-inline"
                  onClick={() => changeSection("overview")}
                >
                  <img
                    src={logoImg}
                    alt="AcadLink"
                    className="topbar-logo-mini"
                  />
                  <span>AcadLink</span>
                </button>
              )}

              <span className="topbar-title">Peer Tutoring Matcher</span>
            </div>

            <div className="topbar-actions">
              {user.role === "tutee" && (
                <button
                  type="button"
                  className="topbar-quick-btn"
                  onClick={() => changeSection("tutors")}
                >
                  <Search size={14} />
                  <span>Find Tutor</span>
                </button>
              )}
              {user.role === "tutor" && (
                <button
                  type="button"
                  className="topbar-quick-btn"
                  onClick={() => changeSection("incoming-requests")}
                >
                  <Inbox size={14} />
                  <span>Requests</span>
                  {pendingIncomingCount > 0 && (
                    <span className="topbar-badge">{pendingIncomingCount}</span>
                  )}
                </button>
              )}
              {user.role === "adviser" && (
                <button
                  type="button"
                  className="topbar-quick-btn"
                  onClick={() => changeSection("monitor-sessions")}
                >
                  <Activity size={14} />
                  <span>Sessions</span>
                </button>
              )}



              <div className="account-dropdown" ref={accountMenuRef}>
                <button
                  type="button"
                  className={`account-trigger ${accountMenuOpen ? "open" : ""}`}
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                >
                  <span className="account-avatar">
                    {user.full_name?.charAt(0).toUpperCase()}
                  </span>
                  <span className="account-meta">
                    <strong>{user.full_name}</strong>
                    <span className="capitalize">{user.role}</span>
                  </span>
                  <ChevronDown size={15} className="account-chevron" />
                </button>

                {accountMenuOpen && (
                  <div className="account-menu" role="menu">
                    <div className="account-menu-header">
                      <strong>{user.full_name}</strong>
                      <span>{user.email}</span>
                      <span className="account-role-pill capitalize">
                        {user.role}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="account-menu-item"
                      role="menuitem"
                      onClick={() => changeSection("profile")}
                    >
                      <UserCog size={15} />
                      <span>Profile Settings</span>
                    </button>

                    

                    <div className="account-menu-divider" />

                    <button
                      type="button"
                      className="account-menu-item danger"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLogout();
                      }}
                      disabled={loading}
                    >
                      <LogOut size={15} />
                      <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <div className="dashboard-content">
            <div key={activeSection} className="dashboard-page-content">
              {renderDashboardContent()}
            </div>
          </div>
        </section>
      </main>

      {availModalMode && (
        <div
          className="avail-modal-backdrop"
          onClick={() => setAvailModalMode(null)}
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>
                  {availModalMode === "edit"
                    ? "Edit Availability Slot"
                    : availModalMode === "break"
                      ? "Block a Break / Time Off"
                      : "Add Availability Slots"}
                </h3>
                <p>
                  {availModalMode === "edit"
                    ? "Update the day or time range for this slot."
                    : availModalMode === "break"
                      ? "Select one or more days to carve out a break."
                      : "Select a day range or individual days to open."}
                </p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setAvailModalMode(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form
              className="avail-modal-form"
              onSubmit={handleSaveAvailabilityModal}
            >
              <div className="avail-field">
                <label>{availModalMode === "edit" ? "Day" : "Days"}</label>

                {availModalMode !== "edit" && (
                  <div className="day-presets">
                    <button
                      type="button"
                      className="day-preset-btn"
                      onClick={() =>
                        setSelectedDays([
                          "Monday",
                          "Tuesday",
                          "Wednesday",
                          "Thursday",
                          "Friday",
                        ])
                      }
                    >
                      Mon–Fri
                    </button>
                    <button
                      type="button"
                      className="day-preset-btn"
                      onClick={() =>
                        setSelectedDays([
                          "Monday",
                          "Tuesday",
                          "Wednesday",
                          "Thursday",
                          "Friday",
                          "Saturday",
                        ])
                      }
                    >
                      Mon–Sat
                    </button>
                    <button
                      type="button"
                      className="day-preset-btn"
                      onClick={() => setSelectedDays(["Saturday", "Sunday"])}
                    >
                      Weekends
                    </button>
                    <button
                      type="button"
                      className="day-preset-btn"
                      onClick={() => setSelectedDays([...ALL_DAYS])}
                    >
                      All days
                    </button>
                  </div>
                )}

                <div className="day-pill-grid">
                  {ALL_DAYS.map((day) => {
                    const active = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        className={`day-pill ${active ? "active" : ""}`}
                        onClick={() => toggleDaySelection(day)}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="avail-field">
                <label>Time range</label>
                <div className="slot-time-row">
                  <input
                    type="time"
                    value={availStart}
                    onChange={(e) => setAvailStart(e.target.value)}
                    required
                  />
                  <span>to</span>
                  <input
                    type="time"
                    value={availEnd}
                    onChange={(e) => setAvailEnd(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="avail-modal-actions">
                <button
                  type="button"
                  className="btn-incoming-decline"
                  onClick={() => setAvailModalMode(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-incoming-accept"
                  disabled={savingAvail}
                >
                  {savingAvail
                    ? "Saving..."
                    : availModalMode === "edit"
                      ? "Update slot"
                      : availModalMode === "break"
                        ? "Apply break"
                        : "Save availability"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmRequestTutor && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            sendingRequest === null && setConfirmRequestTutor(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>Confirm Tutoring Request</h3>
                <p>Review the details before sending your request.</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmRequestTutor(null)}
                disabled={sendingRequest !== null}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="confirm-summary">
              <div className="confirm-summary-row">
                <span>Tutor</span>
                <strong>{confirmRequestTutor.full_name}</strong>
              </div>
              <div className="confirm-summary-row">
                <span>Subject</span>
                <strong>
                  {confirmRequestTutor.matched_subject || subject}
                </strong>
              </div>
            </div>

            <form
              className="avail-modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!preferredDate || !startTime || !endTime) {
                  setError("Please select a valid date and time range.");
                  return;
                }
                if (startTime >= endTime) {
                  setError("End time must be later than start time.");
                  return;
                }
                const id = confirmRequestTutor.tutor_id;
                await handleSendRequest(id);
                setConfirmRequestTutor(null);
              }}
            >
              <div className="avail-field">
                <label htmlFor="confirmDate">Date</label>
                <input
                  id="confirmDate"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  required
                />
              </div>

              <div className="avail-field">
                <label>Time range</label>
                <div className="slot-time-row">
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                  <span>to</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="avail-modal-actions">
                <button
                  type="button"
                  className="btn-incoming-decline"
                  onClick={() => setConfirmRequestTutor(null)}
                  disabled={sendingRequest !== null}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-incoming-accept"
                  disabled={sendingRequest !== null}
                >
                  <Send size={14} />
                  {sendingRequest !== null ? "Sending..." : "Confirm & Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            cancellingRequest === null &&
            updatingRequest === null &&
            setConfirmDialog(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>{confirmDialog.title}</h3>
                <p>{confirmDialog.description}</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="avail-modal-actions">
              <button
                type="button"
                className="btn-incoming-decline"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
              >
                {confirmDialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={
                  confirmDialog.danger
                    ? "btn-incoming-danger"
                    : "btn-incoming-accept"
                }
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  await fn();
                  setConfirmDialog(null);
                }}
              >
                {cancellingRequest !== null || updatingRequest !== null
                  ? "Please wait..."
                  : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (authChecking && page === "dashboard") {
    return (
      <>
        <main className="auth-page">
          <div className="auth-minimal-loading">Loading...</div>
        </main>
        {confirmDialog && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            cancellingRequest === null &&
            updatingRequest === null &&
            setConfirmDialog(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>{confirmDialog.title}</h3>
                <p>{confirmDialog.description}</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="avail-modal-actions">
              <button
                type="button"
                className="btn-incoming-decline"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
              >
                {confirmDialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={
                  confirmDialog.danger
                    ? "btn-incoming-danger"
                    : "btn-incoming-accept"
                }
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  await fn();
                  setConfirmDialog(null);
                }}
              >
                {cancellingRequest !== null || updatingRequest !== null
                  ? "Please wait..."
                  : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // HOMEPAGE
  if (page === "home") {
    return (
      <>
        <HomePage user={user} onNavigate={changePage} />
        {confirmDialog && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            cancellingRequest === null &&
            updatingRequest === null &&
            setConfirmDialog(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>{confirmDialog.title}</h3>
                <p>{confirmDialog.description}</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="avail-modal-actions">
              <button
                type="button"
                className="btn-incoming-decline"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
              >
                {confirmDialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={
                  confirmDialog.danger
                    ? "btn-incoming-danger"
                    : "btn-incoming-accept"
                }
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  await fn();
                  setConfirmDialog(null);
                }}
              >
                {cancellingRequest !== null || updatingRequest !== null
                  ? "Please wait..."
                  : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // FORGOT PASSWORD
  if (page === "forgot-password") {
    return (
      <>
        <ForgotPasswordPage onNavigate={changePage} />
        {confirmDialog && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            cancellingRequest === null &&
            updatingRequest === null &&
            setConfirmDialog(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>{confirmDialog.title}</h3>
                <p>{confirmDialog.description}</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="avail-modal-actions">
              <button
                type="button"
                className="btn-incoming-decline"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
              >
                {confirmDialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={
                  confirmDialog.danger
                    ? "btn-incoming-danger"
                    : "btn-incoming-accept"
                }
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  await fn();
                  setConfirmDialog(null);
                }}
              >
                {cancellingRequest !== null || updatingRequest !== null
                  ? "Please wait..."
                  : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // RESET PASSWORD
  if (page === "reset-password") {
    return (
      <>
        <ResetPasswordPage onNavigate={changePage} />
        {confirmDialog && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            cancellingRequest === null &&
            updatingRequest === null &&
            setConfirmDialog(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>{confirmDialog.title}</h3>
                <p>{confirmDialog.description}</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="avail-modal-actions">
              <button
                type="button"
                className="btn-incoming-decline"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
              >
                {confirmDialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={
                  confirmDialog.danger
                    ? "btn-incoming-danger"
                    : "btn-incoming-accept"
                }
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  await fn();
                  setConfirmDialog(null);
                }}
              >
                {cancellingRequest !== null || updatingRequest !== null
                  ? "Please wait..."
                  : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // REGISTER
  if (page === "register") {
    return (
      <>
        <RegisterPage
          onRegisterSuccess={handleRegisterSuccess}
          onNavigate={changePage}
          onToast={pushToast}
        />
        {confirmDialog && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            cancellingRequest === null &&
            updatingRequest === null &&
            setConfirmDialog(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>{confirmDialog.title}</h3>
                <p>{confirmDialog.description}</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="avail-modal-actions">
              <button
                type="button"
                className="btn-incoming-decline"
                onClick={() => setConfirmDialog(null)}
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
              >
                {confirmDialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={
                  confirmDialog.danger
                    ? "btn-incoming-danger"
                    : "btn-incoming-accept"
                }
                disabled={
                  cancellingRequest !== null || updatingRequest !== null
                }
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  await fn();
                  setConfirmDialog(null);
                }}
              >
                {cancellingRequest !== null || updatingRequest !== null
                  ? "Please wait..."
                  : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // LOGIN
  return (
    <>
      <LoginPage
        onLoginSuccess={(u) => {
          pushToast("success", `Welcome back, ${u.full_name}!`);
          handleLoginSuccess(u);
        }}
        onNavigate={changePage}
        onToast={pushToast}
      />
      {confirmRequestTutor && (
        <div
          className="avail-modal-backdrop"
          onClick={() =>
            sendingRequest === null && setConfirmRequestTutor(null)
          }
        >
          <div
            className="avail-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="avail-modal-head">
              <div>
                <h3>Confirm Tutoring Request</h3>
                <p>Review the details before sending your request.</p>
              </div>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => setConfirmRequestTutor(null)}
                disabled={sendingRequest !== null}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="confirm-summary">
              <div className="confirm-summary-row">
                <span>Tutor</span>
                <strong>{confirmRequestTutor.full_name}</strong>
              </div>
              <div className="confirm-summary-row">
                <span>Subject</span>
                <strong>
                  {confirmRequestTutor.matched_subject || subject}
                </strong>
              </div>
            </div>

            <form
              className="avail-modal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!preferredDate || !startTime || !endTime) {
                  setError("Please select a valid date and time range.");
                  return;
                }
                if (startTime >= endTime) {
                  setError("End time must be later than start time.");
                  return;
                }
                const id = confirmRequestTutor.tutor_id;
                await handleSendRequest(id);
                setConfirmRequestTutor(null);
              }}
            >
              <div className="avail-field">
                <label htmlFor="confirmDate">Date</label>
                <input
                  id="confirmDate"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  required
                />
              </div>

              <div className="avail-field">
                <label>Time range</label>
                <div className="slot-time-row">
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                  <span>to</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="avail-modal-actions">
                <button
                  type="button"
                  className="btn-incoming-decline"
                  onClick={() => setConfirmRequestTutor(null)}
                  disabled={sendingRequest !== null}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-incoming-accept"
                  disabled={sendingRequest !== null}
                >
                  <Send size={14} />
                  {sendingRequest !== null ? "Sending..." : "Confirm & Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

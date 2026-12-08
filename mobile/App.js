import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import TutorScheduleCalendar from "./components/TutorScheduleCalendar";

const SECURITY_QUESTIONS = [
  "What was the name of your first school?",
  "What city were you born in?",
  "What was the name of your first pet?",
  "What is your mother's maiden name?",
];
const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const QUICK_SUBJECTS = [
  "Programming",
  "Mathematics",
  "Data Structures",
  "Web Development",
  "Database",
];
const QUICK_TIMES = [
  { label: "9–10 AM", start: "09:00", end: "10:00" },
  { label: "10–11 AM", start: "10:00", end: "11:00" },
  { label: "1–2 PM", start: "13:00", end: "14:00" },
  { label: "2–3 PM", start: "14:00", end: "15:00" },
  { label: "3–4 PM", start: "15:00", end: "16:00" },
];

const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL || "";

function normalizeApiUrl(value) {
  const cleaned = value.trim().replace(/\/+$/, "");
  if (!cleaned) return "";
  return cleaned.endsWith("/api") ? cleaned : `${cleaned}/api`;
}

function getStoredItem(key) {
  if (Platform.OS === "web") {
    return Promise.resolve(globalThis.sessionStorage.getItem(key));
  }
  return SecureStore.getItemAsync(key);
}

function setStoredItem(key, value) {
  if (Platform.OS === "web") {
    globalThis.sessionStorage.setItem(key, value);
    return Promise.resolve();
  }
  return SecureStore.setItemAsync(key, value);
}

function deleteStoredItem(key) {
  if (Platform.OS === "web") {
    globalThis.sessionStorage.removeItem(key);
    return Promise.resolve();
  }
  return SecureStore.deleteItemAsync(key);
}

function confirmAction(title, message, onConfirm) {
  if (Platform.OS === "web") {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: "Continue", style: "destructive", onPress: onConfirm },
  ]);
}

async function requestApi(baseUrl, path, { token, method = "GET", body } = {}) {
  if (!baseUrl) {
    throw new Error("Enter the PHP API URL for your computer.");
  }

  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = {};

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("The PHP API returned an invalid response.");
    }
  }

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

function localDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function ActionButton({ label, onPress, variant = "primary", disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        variant === "secondary" && styles.secondaryButton,
        variant === "danger" && styles.dangerButton,
        variant === "dark" && styles.darkButton,
        disabled && styles.disabledButton,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant === "secondary" && styles.secondaryButtonText,
          variant === "danger" && styles.dangerButtonText,
          variant === "dark" && styles.darkButtonText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Field({ label, value, onChangeText, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={COLORS.muted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

function DropdownField({ label, value, options, onChange, fieldStyle }) {
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.field, fieldStyle]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Choose ${label.toLowerCase()}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={styles.dropdownTrigger}
      >
        <Text style={styles.dropdownValue} numberOfLines={2}>
          {value || "Select an option"}
        </Text>
        <Text style={styles.dropdownChevron}>⌄</Text>
      </Pressable>
      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.dropdownOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close options"
            onPress={() => setOpen(false)}
            style={styles.dropdownBackdrop}
          />
          <View style={styles.dropdownPanel}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>{label}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close options"
                onPress={() => setOpen(false)}
                style={styles.dropdownClose}
              >
                <Text style={styles.dropdownCloseText}>×</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.dropdownOptions}>
              {options.map((option) => {
                const selected = option === value;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                    style={[
                      styles.dropdownOption,
                      selected && styles.dropdownOptionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dropdownOptionText,
                        selected && styles.dropdownOptionTextSelected,
                      ]}
                    >
                      {option}
                    </Text>
                    <Text
                      style={[
                        styles.dropdownCheck,
                        selected && styles.dropdownCheckSelected,
                      ]}
                    >
                      {selected ? "✓" : ""}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function PasswordField({
  label,
  value,
  onChangeText,
  visible,
  onToggle,
  secretName = "password",
  rightLabel,
  onRightPress,
  fieldStyle,
  compactToggle = false,
  ...props
}) {
  return (
    <View style={[styles.field, fieldStyle]}>
      <View style={styles.passwordLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {rightLabel && (
          <Pressable accessibilityRole="button" onPress={onRightPress}>
            <Text style={styles.authForgotLink}>{rightLabel}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.passwordInputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={COLORS.muted}
          style={[styles.input, styles.passwordInput]}
          secureTextEntry={!visible}
          autoCapitalize="none"
          {...props}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? `Hide ${secretName}` : `Show ${secretName}`}
          onPress={onToggle}
          style={styles.passwordToggle}
        >
          <Text style={styles.passwordToggleText}>
            {compactToggle
              ? visible
                ? "Hide"
                : "Show"
              : visible
                ? `Hide ${secretName}`
                : `Show ${secretName}`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function FilterChip({ label, active, onPress, count, variant = "default" }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.filterChip,
        variant === "segmented" && styles.segmentedFilterChip,
        active && (variant === "dark" ? styles.filterChipActiveDark : styles.filterChipActive),
      ]}
    >
      <View style={styles.filterChipContent}>
        <Text
          style={[
            styles.filterChipText,
            variant === "segmented" && styles.segmentedFilterChipText,
            active && (variant === "dark" ? styles.filterChipTextActiveDark : styles.filterChipTextActive),
          ]}
        >
          {label}
        </Text>
        {count !== undefined && (
          <Text style={[styles.filterCount, active && styles.filterCountActive]}>
            {count}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const COLORS = {
  ink: "#163f5a",
  muted: "#8499ac",
  blue: "#0787bd",
  pale: "#e8f4fb",
  border: "#dce8f1",
  white: "#ffffff",
  red: "#ad3535",
  green: "#24764d",
};

const NAV_ICONS = {
  home: "▦",
  find: "⌕",
  requests: "➤",
  schedule: "◷",
  sessions: "▣",
  feedback: "▱",
  "manage-tutors": "♙",
  profile: "⚙",
};

export default function App() {
  const { width } = useWindowDimensions();
  const desktopWeb = Platform.OS === "web" && width >= 900;
  const drawerWidth = Math.min(width * 0.72, 260);
  const drawerTranslateX = useRef(new Animated.Value(-drawerWidth)).current;
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [storageReady, setStorageReady] = useState(false);
  const [authScreen, setAuthScreen] = useState("login");
  const [connectionSettingsOpen, setConnectionSettingsOpen] = useState(false);
  const [section, setSection] = useState("home");
  const [recoveryStep, setRecoveryStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loadingSection, setLoadingSection] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoveryQuestion, setRecoveryQuestion] = useState("");
  const [recoveryAnswer, setRecoveryAnswer] = useState("");
  const [recoveryOtp, setRecoveryOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState("");
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("tutee");
  const [securityQuestion, setSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState("");

  const [requests, setRequests] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [tutorProfile, setTutorProfile] = useState(null);
  const [bio, setBio] = useState("");
  const [securityQuestions, setSecurityQuestions] = useState(SECURITY_QUESTIONS);
  const [profileSecurityQuestion, setProfileSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [profileSecurityAnswer, setProfileSecurityAnswer] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [securityQuestionConfigured, setSecurityQuestionConfigured] = useState(false);
  const [showProfileSecurityAnswer, setShowProfileSecurityAnswer] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [newSubject, setNewSubject] = useState("");
  const [availability, setAvailability] = useState([]);
  const [availabilityDay, setAvailabilityDay] = useState("Monday");
  const [availabilityStart, setAvailabilityStart] = useState("09:00");
  const [availabilityEnd, setAvailabilityEnd] = useState("17:00");
  const [editingAvailabilityId, setEditingAvailabilityId] = useState(null);
  const [availabilityMode, setAvailabilityMode] = useState("slot");
  const [dayOffBackups, setDayOffBackups] = useState({});
  const [feedbackSessions, setFeedbackSessions] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [feedbackRatings, setFeedbackRatings] = useState({});
  const [feedbackComments, setFeedbackComments] = useState({});
  const [managedTutors, setManagedTutors] = useState([]);
  const [tutorSearch, setTutorSearch] = useState("");
  const [tutorFilter, setTutorFilter] = useState("all");
  const [requestFilter, setRequestFilter] = useState("all");
  const [sessionFilter, setSessionFilter] = useState("all");
  const [sessionView, setSessionView] = useState("cards");
  const [sessionSort, setSessionSort] = useState("newest");
  const [scheduleTab, setScheduleTab] = useState("calendar");
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const [subject, setSubject] = useState("");
  const [preferredDate, setPreferredDate] = useState(localDate());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [matchingTutors, setMatchingTutors] = useState([]);

  const navigation = useMemo(() => {
    if (!user) return [];
    const items = [{ id: "home", label: "Overview" }];
    if (user.role === "tutee") items.push({ id: "find", label: "Find Tutors" });
    if (user.role === "tutee") items.push({ id: "requests", label: "My Requests" });
    if (user.role === "tutor") {
      items.push({ id: "requests", label: "Incoming Requests" });
      items.push({ id: "schedule", label: "Schedule" });
    }
    if (user.role === "adviser") items.push({ id: "manage-tutors", label: "Manage Tutors" });
    items.push({
      id: "sessions",
      label: user.role === "adviser" ? "Monitor Sessions" : "My Sessions",
    });
    items.push({ id: "feedback", label: "Feedback" });
    items.push({ id: "profile", label: "Profile" });
    return items;
  }, [user]);

  useEffect(() => {
    if (!navigationOpen) return;
    drawerTranslateX.setValue(-drawerWidth);
    Animated.timing(drawerTranslateX, {
      toValue: 0,
      duration: 220,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [drawerTranslateX, drawerWidth, navigationOpen]);

  function closeNavigation() {
    if (!navigationOpen) return;
    Animated.timing(drawerTranslateX, {
      toValue: -drawerWidth,
      duration: 180,
      useNativeDriver: Platform.OS !== "web",
    }).start(({ finished }) => {
      if (finished) setNavigationOpen(false);
    });
  }

  function navigateToSection(nextSection) {
    setError("");
    setNotice("");
    setSection(nextSection);
    closeNavigation();
    setAccountMenuOpen(false);
  }

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const [savedUrl, savedToken, savedUser] = await Promise.all([
          getStoredItem("acadlink_api_url"),
          getStoredItem("acadlink_token"),
          getStoredItem("acadlink_user"),
        ]);
        if (!active) return;

        if (savedUrl) setApiUrl(savedUrl);
        if (savedToken) setToken(savedToken);
        if (savedUser) setUser(JSON.parse(savedUser));
      } catch {
        if (active) setError("Could not restore the saved mobile session.");
      } finally {
        if (active) setStorageReady(true);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady || !user || user.role !== "tutor") return undefined;
    let active = true;
    getStoredItem(`acadlink_dayoff_backups_${user.id}`)
      .then((saved) => {
        if (!active || !saved) return;
        try {
          setDayOffBackups(JSON.parse(saved));
        } catch {
          setError("Saved day-off settings could not be read.");
        }
      })
      .catch(() => {
        if (active) setError("Saved day-off settings could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [storageReady, user?.id, user?.role]);

  useEffect(() => {
    if (!user) {
      setFullName("");
      return;
    }
    setFullName(user.full_name || "");
  }, [user]);

  useEffect(() => {
    if (!storageReady || !token || !apiUrl) return undefined;
    let active = true;

    async function verifySavedToken() {
      try {
        const result = await requestApi(apiUrl, "me.php", { token });
        if (active && result.user) {
          setUser(result.user);
          await setStoredItem(
            "acadlink_user",
            JSON.stringify(result.user),
          );
        }
      } catch (requestError) {
        if (!active) return;
        await deleteStoredItem("acadlink_token");
        await deleteStoredItem("acadlink_user");
        setToken("");
        setUser(null);
        setError(requestError.message);
      }
    }

    verifySavedToken();
    return () => {
      active = false;
    };
  }, [apiUrl, storageReady, token]);

  useEffect(() => {
    if (!user || !token || !apiUrl || section === "home" || section === "find") {
      return undefined;
    }
    let active = true;

    async function loadSection() {
      setLoadingSection(true);
      setError("");

      try {
        if (section === "requests") {
          const result = await requestApi(apiUrl, "tutoring-requests.php", { token });
          if (active) setRequests(result.requests || []);
        } else if (section === "sessions") {
          const result = await requestApi(apiUrl, "sessions.php", { token });
          if (active) setSessions(result.sessions || []);
        } else if (section === "feedback") {
          const result = await requestApi(apiUrl, "session-feedback.php", { token });
          if (active) {
            setFeedbackSessions(result.feedback_sessions || []);
            setFeedbackList(result.feedback_list || []);
          }
        } else if (section === "manage-tutors" && user.role === "adviser") {
          const result = await requestApi(apiUrl, "adviser.php", { token });
          if (active) setManagedTutors(result.tutors || []);
        } else if (section === "schedule" && user.role === "tutor") {
          try {
            const profileResult = await requestApi(apiUrl, "tutor-profile.php", { token });
            if (!active) return;
            setTutorProfile(profileResult.profile || null);
            const [availabilityResult, sessionResult, requestResult] = await Promise.all([
              requestApi(apiUrl, "tutor-availability.php", { token }),
              requestApi(apiUrl, "sessions.php", { token }),
              requestApi(apiUrl, "tutoring-requests.php", { token }),
            ]);
            if (active) {
              setAvailability(availabilityResult.availability || []);
              setSessions(sessionResult.sessions || []);
              setRequests(requestResult.requests || []);
            }
          } catch (requestError) {
            if (active && requestError.message === "Please create your tutor profile first") {
              setTutorProfile(null);
              setAvailability([]);
            } else {
              throw requestError;
            }
          }
        } else if (section === "profile") {
          const [result, securityResult] = await Promise.all([
            requestApi(apiUrl, "me.php", { token }),
            requestApi(apiUrl, "security-question.php", { token }),
          ]);
          if (active && result.user) setUser(result.user);
          if (active) {
            setSecurityQuestions(securityResult.questions || SECURITY_QUESTIONS);
            setProfileSecurityQuestion(
              securityResult.question || securityResult.questions?.[0] || SECURITY_QUESTIONS[0],
            );
            setSecurityQuestionConfigured(Boolean(securityResult.configured));
          }
          if (user.role === "tutor") {
            try {
              const profileResult = await requestApi(apiUrl, "tutor-profile.php", { token });
              if (!active) return;
              setTutorProfile(profileResult.profile || null);
              setBio(profileResult.profile?.bio || "");
              const [subjectResult, availabilityResult] = await Promise.all([
                requestApi(apiUrl, "tutor-subjects.php", { token }),
                requestApi(apiUrl, "tutor-availability.php", { token }),
              ]);
              if (active) {
                setSubjects(subjectResult.subjects || []);
                setAvailability(availabilityResult.availability || []);
              }
            } catch (requestError) {
              if (active && requestError.message === "Please create your tutor profile first") {
                setTutorProfile(null);
                setSubjects([]);
                setAvailability([]);
              } else {
                throw requestError;
              }
            }
          }
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoadingSection(false);
      }
    }

    loadSection();
    return () => {
      active = false;
    };
  }, [apiUrl, section, token, user?.role]);

  async function saveAuth(baseUrl, result) {
    await Promise.all([
      setStoredItem("acadlink_api_url", baseUrl),
      setStoredItem("acadlink_token", result.token),
      setStoredItem("acadlink_user", JSON.stringify(result.user)),
    ]);
    setAccountMenuOpen(false);
    setApiUrl(baseUrl);
    setToken(result.token);
    setUser(result.user);
    setSection("home");
    setPassword("");
    setShowPassword(false);
    setSecurityAnswer("");
    setError("");
    setNotice("Signed in successfully.");
  }

  async function handleLogin() {
    const baseUrl = normalizeApiUrl(apiUrl);
    if (!baseUrl) {
      setConnectionSettingsOpen(true);
      setError("Enter your computer's PHP API URL.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(baseUrl, "mobile-login.php", {
        method: "POST",
        body: { email, password },
      });
      await saveAuth(baseUrl, result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister() {
    const baseUrl = normalizeApiUrl(apiUrl);
    if (!baseUrl) {
      setConnectionSettingsOpen(true);
      setError("Enter your computer's PHP API URL.");
      return;
    }
    if (!fullName.trim() || !email.trim() || !securityAnswer.trim()) {
      setError("Complete all required fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (securityAnswer.trim().length < 2) {
      setError("Recovery answer must be at least 2 characters.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      await requestApi(baseUrl, "register.php", {
        method: "POST",
        body: {
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role,
          security_question: securityQuestion,
          security_answer: securityAnswer,
        },
      });
      const result = await requestApi(baseUrl, "mobile-login.php", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      await saveAuth(baseUrl, result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRecoveryContinue() {
    const baseUrl = normalizeApiUrl(apiUrl);
    if (!baseUrl) {
      setConnectionSettingsOpen(true);
      setError("Enter your computer's PHP API URL.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      let result;
      if (recoveryStep === 0) {
        result = await requestApi(baseUrl, "forgot-password.php", {
          method: "POST",
          body: { email: email.trim() },
        });
        setRecoveryToken(result.recovery_token);
        setRecoveryQuestion(result.security_question);
      } else if (recoveryStep === 1) {
        result = await requestApi(baseUrl, "verify-security-answer.php", {
          method: "POST",
          body: {
            recovery_token: recoveryToken,
            security_answer: recoveryAnswer,
          },
        });
        setDemoOtp(result.demo_otp || "");
        setNotice(result.message || "Enter the one-time code.");
      } else if (recoveryStep === 2) {
        result = await requestApi(baseUrl, "verify-recovery-otp.php", {
          method: "POST",
          body: { recovery_token: recoveryToken, otp: recoveryOtp },
        });
        setNotice(result.message || "OTP verified. Create a new password.");
      } else if (recoveryStep === 3) {
        result = await requestApi(baseUrl, "reset-password.php", {
          method: "POST",
          body: {
            recovery_token: recoveryToken,
            password: recoveryPassword,
            confirm_password: recoveryConfirmPassword,
          },
        });
        setRecoveryToken("");
        setRecoveryAnswer("");
        setRecoveryOtp("");
        setDemoOtp("");
        setRecoveryPassword("");
        setRecoveryConfirmPassword("");
        setNotice(result.message || "Password reset successful.");
      }

      setApiUrl(baseUrl);
      await setStoredItem("acadlink_api_url", baseUrl);
      setRecoveryStep((step) => step + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function cancelRecovery() {
    setRecoveryStep(0);
    setRecoveryToken("");
    setRecoveryQuestion("");
    setRecoveryAnswer("");
    setRecoveryOtp("");
    setDemoOtp("");
    setRecoveryPassword("");
    setRecoveryConfirmPassword("");
    setError("");
    setNotice("");
    setAuthScreen("login");
  }

  async function handleLogout() {
    setBusy(true);
    setError("");
    setAccountMenuOpen(false);
    try {
      await requestApi(apiUrl, "logout.php", { method: "POST", token });
    } catch (requestError) {
      setError(`Signed out locally; server token revocation failed: ${requestError.message}`);
    } finally {
      await Promise.all([
        deleteStoredItem("acadlink_token"),
        deleteStoredItem("acadlink_user"),
      ]);
      setToken("");
      setUser(null);
      setDayOffBackups({});
      setSection("home");
      setBusy(false);
    }
  }

  async function refreshRequests() {
    const result = await requestApi(apiUrl, "tutoring-requests.php", { token });
    setRequests(result.requests || []);
  }

  async function refreshSessions() {
    const result = await requestApi(apiUrl, "sessions.php", { token });
    setSessions(result.sessions || []);
  }

  async function searchTutors() {
    setBusy(true);
    setError("");
    setNotice("");
    setMatchingTutors([]);
    try {
      const query = [
        `subject=${encodeURIComponent(subject.trim())}`,
        `date=${encodeURIComponent(preferredDate)}`,
        `start_time=${encodeURIComponent(startTime)}`,
        `end_time=${encodeURIComponent(endTime)}`,
      ].join("&");
      const result = await requestApi(
        apiUrl,
        `tutoring-requests.php?${query}`,
        { token },
      );
      setMatchingTutors(result.matching_tutors || []);
      if (!result.matching_tutors?.length) {
        setNotice("No tutors match that subject and time.");
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendRequest(tutor) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(apiUrl, "tutoring-requests.php", {
        method: "POST",
        token,
        body: {
          tutor_id: tutor.tutor_id,
          subject: tutor.matched_subject || subject.trim(),
          preferred_date: preferredDate,
          preferred_start_time: startTime,
          preferred_end_time: endTime,
        },
      });
      setNotice(result.message || "Tutoring request sent.");
      setSection("requests");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function manageRequest(request, action) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let result;
      if (action === "accept") {
        result = await requestApi(apiUrl, "sessions.php", {
          method: "POST",
          token,
          body: { request_id: request.id },
        });
      } else if (action === "delete") {
        result = await requestApi(
          apiUrl,
          `tutoring-requests.php?id=${request.id}`,
          { method: "DELETE", token },
        );
      } else {
        result = await requestApi(apiUrl, "tutoring-requests.php", {
          method: "PATCH",
          token,
          body: { request_id: request.id, action },
        });
      }

      setNotice(result.message || "Request updated.");
      await refreshRequests();
      if (action === "accept") await refreshSessions();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function changeSessionStatus(session, status) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(apiUrl, "sessions.php", {
        method: "PATCH",
        token,
        body: { session_id: session.id, status },
      });
      setNotice(result.message || "Session updated.");
      await refreshSessions();
      if (status === "cancelled" && user.role === "tutee") await refreshRequests();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function deleteSession(session) {
    confirmAction(
      "Delete scheduled session?",
      "This removes the session and cancels its tutoring request.",
      async () => {
        setBusy(true);
        setError("");
        try {
          const result = await requestApi(
            apiUrl,
            `sessions.php?id=${session.id}`,
            { method: "DELETE", token },
          );
          setNotice(result.message || "Session deleted.");
          await refreshSessions();
          await refreshRequests();
        } catch (requestError) {
          setError(requestError.message);
        } finally {
          setBusy(false);
        }
      },
    );
  }

  async function saveProfile() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(apiUrl, "me.php", {
        method: "PATCH",
        token,
        body: { full_name: fullName.trim() },
      });
      setUser(result.user);
      await setStoredItem("acadlink_user", JSON.stringify(result.user));
      setNotice(result.message || "Profile updated.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveTutorBio() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = tutorProfile
        ? await requestApi(apiUrl, "tutor-profile.php", {
            method: "PUT",
            token,
            body: { bio: bio.trim() },
          })
        : await requestApi(apiUrl, "tutor-profile.php", {
            method: "POST",
            token,
            body: { bio: bio.trim() },
          });
      const profileResult = await requestApi(apiUrl, "tutor-profile.php", { token });
      setTutorProfile(profileResult.profile || null);
      setBio(profileResult.profile?.bio || "");
      const [subjectResult, availabilityResult] = await Promise.all([
        requestApi(apiUrl, "tutor-subjects.php", { token }),
        requestApi(apiUrl, "tutor-availability.php", { token }),
      ]);
      setSubjects(subjectResult.subjects || []);
      setAvailability(availabilityResult.availability || []);
      setNotice(result.message || "Tutor profile saved.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function deleteTutorProfile() {
    confirmAction(
      "Delete tutor profile?",
      "Pending requests or scheduled sessions must be resolved first. Your subjects and availability will also be removed.",
      async () => {
        setBusy(true);
        setError("");
        try {
          const result = await requestApi(apiUrl, "tutor-profile.php", {
            method: "DELETE",
            token,
          });
          setTutorProfile(null);
          setBio("");
          setSubjects([]);
          setAvailability([]);
          setNotice(result.message || "Tutor profile deleted.");
        } catch (requestError) {
          setError(requestError.message);
        } finally {
          setBusy(false);
        }
      },
    );
  }

  async function saveRecoveryQuestion() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(apiUrl, "security-question.php", {
        method: "POST",
        token,
        body: {
          question: profileSecurityQuestion,
          answer: profileSecurityAnswer,
          current_password: currentPassword,
        },
      });
      setCurrentPassword("");
      setShowCurrentPassword(false);
      setSecurityQuestionConfigured(true);
      setShowProfileSecurityAnswer(true);
      setNotice(result.message || "Security question saved.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function addTutorSubject() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(apiUrl, "tutor-subjects.php", {
        method: "POST",
        token,
        body: { subject: newSubject.trim() },
      });
      const refreshed = await requestApi(apiUrl, "tutor-subjects.php", { token });
      setSubjects(refreshed.subjects || []);
      setNewSubject("");
      setNotice(result.message || "Subject added.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteTutorSubject(subjectId) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(
        apiUrl,
        `tutor-subjects.php?id=${encodeURIComponent(subjectId)}`,
        { method: "DELETE", token },
      );
      setSubjects((items) => items.filter((item) => Number(item.id) !== Number(subjectId)));
      setNotice(result.message || "Subject removed.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAvailability() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const validTime = (value) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
      if (!validTime(availabilityStart) || !validTime(availabilityEnd)) {
        throw new Error("Enter valid 24-hour start and end times.");
      }
      if (availabilityStart >= availabilityEnd) {
        throw new Error("End time must be later than start time.");
      }
      const payload = {
        available_day: availabilityDay,
        start_time: availabilityStart,
        end_time: availabilityEnd,
      };
      let result;
      if (availabilityMode === "break") {
        const overlapping = availability.filter((slot) => {
          if (slot.available_day !== availabilityDay) return false;
          const start = slot.start_time.slice(0, 5);
          const end = slot.end_time.slice(0, 5);
          return start < availabilityEnd && end > availabilityStart;
        });
        if (!overlapping.length) {
          throw new Error("No availability overlaps the selected break time.");
        }
        for (const slot of overlapping) {
          const start = slot.start_time.slice(0, 5);
          const end = slot.end_time.slice(0, 5);
          const before = start < availabilityStart;
          const after = end > availabilityEnd;
          if (before && after) {
            await requestApi(apiUrl, "tutor-availability.php", {
              method: "PUT",
              token,
              body: {
                id: slot.id,
                available_day: availabilityDay,
                start_time: start,
                end_time: availabilityStart,
              },
            });
            await requestApi(apiUrl, "tutor-availability.php", {
              method: "POST",
              token,
              body: {
                available_day: availabilityDay,
                start_time: availabilityEnd,
                end_time: end,
              },
            });
          } else if (before || after) {
            await requestApi(apiUrl, "tutor-availability.php", {
              method: "PUT",
              token,
              body: {
                id: slot.id,
                available_day: availabilityDay,
                start_time: before ? start : availabilityEnd,
                end_time: after ? end : availabilityStart,
              },
            });
          } else {
            await requestApi(
              apiUrl,
              `tutor-availability.php?id=${encodeURIComponent(slot.id)}`,
              { method: "DELETE", token },
            );
          }
        }
        result = { message: "Break blocked from your availability." };
      } else {
        result = editingAvailabilityId
          ? await requestApi(apiUrl, "tutor-availability.php", {
              method: "PUT",
              token,
              body: { id: editingAvailabilityId, ...payload },
            })
          : await requestApi(apiUrl, "tutor-availability.php", {
              method: "POST",
              token,
              body: payload,
            });
      }
      const refreshed = await requestApi(apiUrl, "tutor-availability.php", { token });
      setAvailability(refreshed.availability || []);
      setEditingAvailabilityId(null);
      setAvailabilityMode("slot");
      setNotice(result.message || "Availability saved.");
    } catch (requestError) {
      let message = requestError.message;
      try {
        const refreshed = await requestApi(apiUrl, "tutor-availability.php", { token });
        setAvailability(refreshed.availability || []);
      } catch (refreshError) {
        message += ` Could not refresh availability: ${refreshError.message}`;
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function storeDayOffBackups(next) {
    setDayOffBackups(next);
    await setStoredItem(`acadlink_dayoff_backups_${user.id}`, JSON.stringify(next));
  }

  function markDayOff(day) {
    const slots = availability.filter((slot) => slot.available_day === day);
    if (!slots.length) return;
    confirmAction(
      `Mark ${day} as a day off?`,
      `This removes ${slots.length} availability slot${slots.length === 1 ? "" : "s"}. You can restore them later.`,
      async () => {
        setBusy(true);
        setError("");
        setNotice("");
        const removed = [];
        try {
          const backup = slots.map((slot) => ({
            available_day: slot.available_day,
            start_time: slot.start_time.slice(0, 5),
            end_time: slot.end_time.slice(0, 5),
          }));
          for (const slot of slots) {
            await requestApi(
              apiUrl,
              `tutor-availability.php?id=${encodeURIComponent(slot.id)}`,
              { method: "DELETE", token },
            );
            removed.push({
              available_day: slot.available_day,
              start_time: slot.start_time.slice(0, 5),
              end_time: slot.end_time.slice(0, 5),
            });
          }
          await storeDayOffBackups({ ...dayOffBackups, [day]: backup });
          const refreshed = await requestApi(apiUrl, "tutor-availability.php", { token });
          setAvailability(refreshed.availability || []);
          setNotice(`Marked ${day} as a day off.`);
        } catch (requestError) {
          let message = requestError.message;
          if (removed.length) {
            try {
              await storeDayOffBackups({ ...dayOffBackups, [day]: removed });
            } catch (storageError) {
              message += ` Could not save a restore copy: ${storageError.message}`;
            }
          }
          try {
            const refreshed = await requestApi(apiUrl, "tutor-availability.php", { token });
            setAvailability(refreshed.availability || []);
          } catch (refreshError) {
            message += ` Could not refresh availability: ${refreshError.message}`;
          }
          setError(message);
        } finally {
          setBusy(false);
        }
      },
    );
  }

  async function restoreDayOff(day) {
    const slots = dayOffBackups[day] || [];
    if (!slots.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    const restored = [];
    try {
      for (const slot of slots) {
        await requestApi(apiUrl, "tutor-availability.php", {
          method: "POST",
          token,
          body: slot,
        });
        restored.push(slot);
      }
      const next = { ...dayOffBackups };
      delete next[day];
      await storeDayOffBackups(next);
      const refreshed = await requestApi(apiUrl, "tutor-availability.php", { token });
      setAvailability(refreshed.availability || []);
      setNotice(`Restored availability for ${day}.`);
    } catch (requestError) {
      let message = requestError.message;
      if (restored.length) {
        try {
          await storeDayOffBackups({
            ...dayOffBackups,
            [day]: slots.slice(restored.length),
          });
        } catch (storageError) {
          message += ` Could not save remaining restore slots: ${storageError.message}`;
        }
      }
      try {
        const refreshed = await requestApi(apiUrl, "tutor-availability.php", { token });
        setAvailability(refreshed.availability || []);
      } catch (refreshError) {
        message += ` Could not refresh availability: ${refreshError.message}`;
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAvailability(slotId) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(
        apiUrl,
        `tutor-availability.php?id=${encodeURIComponent(slotId)}`,
        { method: "DELETE", token },
      );
      setAvailability((items) => items.filter((item) => Number(item.id) !== Number(slotId)));
      setNotice(result.message || "Availability removed.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitFeedback(sessionId) {
    const rating = feedbackRatings[sessionId] || 0;
    if (rating < 1 || rating > 5) {
      setError("Choose a rating from 1 to 5 stars.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestApi(apiUrl, "session-feedback.php", {
        method: "POST",
        token,
        body: {
          session_id: sessionId,
          rating,
          comment: (feedbackComments[sessionId] || "").trim(),
        },
      });
      const refreshed = await requestApi(apiUrl, "session-feedback.php", { token });
      setFeedbackSessions(refreshed.feedback_sessions || []);
      setFeedbackList(refreshed.feedback_list || []);
      setNotice(result.message || "Feedback submitted.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function deactivateTutor(tutor) {
    confirmAction(
      "Deactivate tutor account?",
      `This will deactivate ${tutor.full_name}'s account and profile.`,
      async () => {
        setBusy(true);
        setError("");
        setNotice("");
        try {
          const result = await requestApi(apiUrl, "adviser.php", {
            method: "PATCH",
            token,
            body: { tutor_id: tutor.id },
          });
          const refreshed = await requestApi(apiUrl, "adviser.php", { token });
          setManagedTutors(refreshed.tutors || []);
          setNotice(result.message || "Tutor deactivated.");
        } catch (requestError) {
          setError(requestError.message);
        } finally {
          setBusy(false);
        }
      },
    );
  }

  function renderAuth() {
    if (authScreen === "forgot") return renderRecovery();
    const registering = authScreen === "register";
    const showConnectionSettings = connectionSettingsOpen;
    return (
      <KeyboardAvoidingView
        style={styles.authWrap}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.authContent}>
          <View style={[styles.authSplitCard, desktopWeb && styles.authSplitCardWide]}>
            {registering && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setAuthScreen("login")}
                style={styles.authBackButton}
              >
                <Text style={styles.authBackButtonText}>‹  Back to sign in</Text>
              </Pressable>
            )}
            <View
              style={[
                styles.authWelcomePanel,
                desktopWeb && styles.authWelcomePanelWide,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                onPress={() => setAuthScreen("login")}
                style={styles.authBrand}
              >
                <Image
                  source={require("./assets/acadlink-logo.png")}
                  style={styles.authLogo}
                  resizeMode="contain"
                />
                <Text style={styles.authBrandText}>AcadLink</Text>
              </Pressable>
              <View style={styles.authHeroCopy}>
                <Text style={styles.authEyebrow}>PEER LEARNING, TOGETHER</Text>
                <Text style={styles.authHeroTitle}>
                  {registering ? "Find your people." : "Welcome back."}
                </Text>
                <Text style={styles.authHeroDescription}>
                  {registering
                    ? "Join a welcoming campus community where students learn and grow together."
                    : "Connect with your campus community and make every study session count."}
                </Text>
              </View>
              <View pointerEvents="none" style={styles.authDecorationLarge} />
              <View pointerEvents="none" style={styles.authDecorationSmall} />
            </View>

            <View
              style={[
                styles.authFormPanel,
                desktopWeb && styles.authFormPanelWide,
              ]}
            >
              <View style={styles.authFormHeading}>
                <Text style={styles.authFormTitle}>
                  {registering ? "Create account" : "Sign in"}
                </Text>
                <Text style={styles.authFormDescription}>
                  {registering
                    ? "Join AcadLink as a tutee or peer tutor."
                    : "Enter your credentials to continue."}
                </Text>
              </View>

              {registering ? (
                <>
                  <Field
                    label="Full name"
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Jane Doe"
                    autoCapitalize="words"
                    autoComplete="name"
                    maxLength={100}
                  />
                  <Field
                    label="Email"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@lcc.edu.ph"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    keyboardType="email-address"
                  />
                  <View style={styles.authRegisterRow}>
                    <DropdownField
                      label="Role"
                      value={role === "tutor" ? "Tutor" : "Tutee"}
                      options={["Tutee", "Tutor"]}
                      onChange={(value) => setRole(value.toLowerCase())}
                      fieldStyle={styles.authRoleField}
                    />
                    <PasswordField
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      visible={showPassword}
                      onToggle={() => setShowPassword((visible) => !visible)}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      minLength={8}
                      compactToggle
                      fieldStyle={styles.authPasswordField}
                    />
                  </View>
                  <Text style={styles.authHint}>At least 8 characters.</Text>
                  <DropdownField
                    label="Password recovery question"
                    value={securityQuestion}
                    options={SECURITY_QUESTIONS}
                    onChange={setSecurityQuestion}
                  />
                  <Field
                    label="Your answer"
                    value={securityAnswer}
                    onChangeText={setSecurityAnswer}
                    placeholder="Enter an answer you will remember"
                    autoCapitalize="sentences"
                    autoComplete="off"
                    minLength={2}
                    maxLength={200}
                  />
                  <Text style={styles.authHint}>
                    Your answer will be stored as a secure hash.
                  </Text>
                </>
              ) : (
                <>
                  <Field
                    label="Email"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@lcc.edu.ph"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    keyboardType="email-address"
                  />
                  <PasswordField
                    label="Password"
                    value={password}
                    onChangeText={setPassword}
                    visible={showPassword}
                    onToggle={() => setShowPassword((visible) => !visible)}
                    onRightPress={() => {
                      setError("");
                      setNotice("");
                      setRecoveryStep(0);
                      setAuthScreen("forgot");
                    }}
                    rightLabel="Forgot password?"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </>
              )}

              <View style={styles.connectionSettings}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showConnectionSettings }}
                  onPress={() => setConnectionSettingsOpen((open) => !open)}
                  style={styles.connectionSettingsToggle}
                >
                  <View style={styles.connectionSettingsCopy}>
                    <Text style={styles.connectionSettingsTitle}>
                      {apiUrl ? "Connection settings" : "Connect to server"}
                    </Text>
                    <Text style={styles.connectionSettingsSubtitle}>
                      {apiUrl ? "API URL configured" : "Set a PHP API URL to continue"}
                    </Text>
                  </View>
                  <Text style={styles.dropdownChevron}>
                    {showConnectionSettings ? "⌃" : "⌄"}
                  </Text>
                </Pressable>
                {showConnectionSettings && (
                  <View style={styles.connectionSettingsBody}>
                    <Field
                      label="PHP API URL"
                      value={apiUrl}
                      onChangeText={setApiUrl}
                      placeholder="http://192.168.1.20/it304-3d-labis-mica-joy/api"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                    />
                    <Text style={styles.authHint}>
                      Use your computer’s LAN IP, not localhost. You can omit “/api”; it is added automatically.
                    </Text>
                  </View>
                )}
              </View>

              {!!error && <Text style={styles.errorText}>{error}</Text>}
              {!!notice && <Text style={styles.successText}>{notice}</Text>}

              <ActionButton
                label={
                  busy
                    ? registering
                      ? "Creating account..."
                      : "Signing in..."
                    : registering
                      ? "Create account"
                      : "Sign in"
                }
                onPress={registering ? handleRegister : handleLogin}
                disabled={busy || !storageReady}
                variant="dark"
              />
              <View style={styles.authFooter}>
                <Text style={styles.authFooterText}>
                  {registering ? "Already have an account? " : "New to AcadLink? "}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setError("");
                    setNotice("");
                    setShowPassword(false);
                    setAuthScreen(registering ? "login" : "register");
                  }}
                >
                  <Text style={styles.authFooterLink}>
                    {registering ? "Sign in" : "Create account"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
          {!storageReady && <ActivityIndicator color={COLORS.blue} />}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  function renderRecovery() {
    const steps = ["Account", "Security question", "OTP", "New password"];
    const complete = recoveryStep >= steps.length;
    return (
      <KeyboardAvoidingView
        style={styles.authWrap}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.authContent}>
          <View style={styles.brandMark}>
            <Text style={styles.brandInitial}>A</Text>
          </View>
          <Text style={styles.title}>AcadLink</Text>
          <Text style={styles.subtitle}>Recover your account securely.</Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {complete ? "Password updated" : "Forgot password"}
            </Text>
            <Text style={styles.helper}>
              {complete
                ? "Sign in with your new password."
                : "Verify your recovery question and one-time code."}
            </Text>
            {!apiUrl && (
              <>
                <Field
                  label="PHP API URL"
                  value={apiUrl}
                  onChangeText={setApiUrl}
                  placeholder="http://192.168.1.20/it304-3d-labis-mica-joy/api"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
                <Text style={styles.authHint}>
                  Use your computer’s LAN IP, not localhost.
                </Text>
              </>
            )}
            {!complete && (
              <View style={styles.recoverySteps}>
                {steps.map((step, index) => (
                  <Text
                    key={step}
                    style={[
                      styles.recoveryStep,
                      index === recoveryStep && styles.recoveryStepActive,
                      index < recoveryStep && styles.recoveryStepDone,
                    ]}
                  >
                    {index + 1}. {step}
                  </Text>
                ))}
              </View>
            )}
            {!!error && <Text style={styles.errorText}>{error}</Text>}
            {!!notice && <Text style={styles.successText}>{notice}</Text>}
            {demoOtp && recoveryStep === 2 && (
              <View style={styles.demoOtp}>
                <Text style={styles.demoOtpText}>Demo OTP: {demoOtp}</Text>
                <Text style={styles.hint}>Use this code within five minutes.</Text>
              </View>
            )}
            {!complete && recoveryStep === 0 && (
              <Field
                label="Registered email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
              />
            )}
            {!complete && recoveryStep === 1 && (
              <>
                <Text style={styles.recoveryQuestion}>{recoveryQuestion}</Text>
                <Field
                  label="Your answer"
                  value={recoveryAnswer}
                  onChangeText={setRecoveryAnswer}
                  autoCapitalize="sentences"
                  autoComplete="off"
                />
              </>
            )}
            {!complete && recoveryStep === 2 && (
              <Field
                label="Six-digit OTP"
                value={recoveryOtp}
                onChangeText={(value) => setRecoveryOtp(value.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                autoComplete="one-time-code"
              />
            )}
            {!complete && recoveryStep === 3 && (
              <>
                <PasswordField
                  label="New password"
                  value={recoveryPassword}
                  onChangeText={setRecoveryPassword}
                  visible={showRecoveryPassword}
                  onToggle={() => setShowRecoveryPassword((visible) => !visible)}
                  minLength={8}
                  autoComplete="new-password"
                />
                <PasswordField
                  label="Confirm password"
                  value={recoveryConfirmPassword}
                  onChangeText={setRecoveryConfirmPassword}
                  visible={showRecoveryPassword}
                  onToggle={() => setShowRecoveryPassword((visible) => !visible)}
                  minLength={8}
                  autoComplete="new-password"
                />
              </>
            )}
            {!complete ? (
              <>
                <ActionButton
                  label={busy ? "Please wait..." : ["Continue", "Verify answer", "Verify OTP", "Set new password"][recoveryStep]}
                  onPress={handleRecoveryContinue}
                  disabled={busy || !storageReady}
                />
                <ActionButton
                  label="Cancel"
                  variant="secondary"
                  onPress={cancelRecovery}
                  disabled={busy}
                />
              </>
            ) : (
              <ActionButton
                label="Go to sign in"
                onPress={() => {
                  setRecoveryStep(0);
                  setAuthScreen("login");
                }}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  function renderHome() {
    const descriptions = {
      find: ["Find Tutors", "Match with available tutors by subject and schedule.", "Browse tutors"],
      requests: user.role === "tutor"
        ? ["Incoming Requests", "Accept or decline tutoring requests sent by students.", "View requests"]
        : ["My Requests", "Track pending, accepted, or declined tutoring requests.", "View requests"],
      sessions: user.role === "adviser"
        ? ["Monitor Sessions", "Track scheduled, completed, and cancelled sessions.", "View sessions"]
        : ["My Sessions", user.role === "tutor"
          ? "Check your upcoming schedule and session history."
          : "View your upcoming and completed tutoring schedule.", "View sessions"],
      feedback: ["Session Feedback", user.role === "tutee"
        ? "Rate completed sessions and share feedback with tutors."
        : user.role === "tutor"
          ? "Read ratings and comments from students you have tutored."
          : "Review tutee ratings and comments across sessions.", "View feedback"],
      "manage-tutors": ["Manage Tutors", "Review tutor profiles and manage account status.", "Manage tutors"],
      profile: ["Profile Settings", user.role === "tutor"
        ? "Update your bio, teaching subjects, and availability."
        : "View your adviser account details.", user.role === "tutor" ? "Manage profile" : "View profile"],
    };
    const overviewIds = user.role === "tutee"
      ? ["find", "requests", "sessions", "feedback"]
      : user.role === "tutor"
        ? ["requests", "sessions", "feedback", "profile"]
        : ["manage-tutors", "sessions", "feedback", "profile"];
    const overviewItems = overviewIds
      .map((id) => navigation.find((item) => item.id === id))
      .filter(Boolean);

    return (
      <>
        <View style={styles.pageHeading}>
          <Text style={styles.eyebrow}>
            {user.role === "tutee" ? "TUTEE" : user.role.toUpperCase()} DASHBOARD
          </Text>
          <Text style={styles.pageTitle}>Welcome, {user.full_name}</Text>
          <Text style={styles.helper}>
            {user.role === "tutee"
              ? "Find peer tutors, manage your requests, and track your sessions."
              : user.role === "tutor"
                  ? "Respond to student requests, manage your sessions, and review feedback."
                : "Oversee tutors, monitor sessions, and review student feedback."}
          </Text>
        </View>
        <View style={styles.dashboardGrid}>
          {overviewItems.map((item) => {
            const [title, description, link] = descriptions[item.id];
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => setSection(item.id)}
                style={styles.summaryCard}
              >
                <View style={styles.summaryIcon}>
                  <Text style={styles.summaryIconText}>{NAV_ICONS[item.id]}</Text>
                </View>
                <Text style={styles.summaryTitle}>{title}</Text>
                <Text style={styles.summaryDescription}>
                  {description}
                </Text>
                <Text style={styles.summaryLink}>{link}  →</Text>
              </Pressable>
            );
          })}
        </View>
        <View
          style={[
            styles.overviewBanner,
            desktopWeb && styles.overviewBannerWide,
          ]}
        >
          <View style={styles.overviewBannerCopy}>
            <Text style={styles.overviewBannerTitle}>
              {user.role === "tutee"
                ? "Need help with a subject?"
                : user.role === "tutor"
                  ? "Ready to help students?"
                  : "Academic oversight at a glance"}
            </Text>
            <Text style={styles.helper}>
              {user.role === "tutee"
                ? "Search by subject and preferred time to see conflict-free peer tutors ready to help."
                : user.role === "tutor"
                  ? "Keep your availability up to date and check incoming requests so students can book sessions."
                  : "Monitor tutoring activity and review session feedback to keep peer tutoring quality high."}
            </Text>
          </View>
          <ActionButton
            label={
              user.role === "tutee"
                ? "Find a Tutor  →"
                : user.role === "tutor"
                  ? "Check Requests  →"
                  : "Monitor Sessions  →"
            }
            onPress={() =>
              setSection(
                user.role === "tutee"
                  ? "find"
                  : user.role === "tutor"
                    ? "requests"
                    : "sessions",
              )
            }
            variant="dark"
          />
        </View>
      </>
    );
  }

  function renderFindTutors() {
    return (
      <>
        <View style={styles.finderCard}>
          <Field
            label="Subject"
            value={subject}
            onChangeText={setSubject}
            placeholder="e.g. Programming, Math"
          />
          <Field
            label="Date"
            value={preferredDate}
            onChangeText={setPreferredDate}
            placeholder="2026-12-20"
            maxLength={10}
            keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "default"}
          />
          <Field
            label="Start"
            value={startTime}
            onChangeText={setStartTime}
            placeholder="09:00"
            maxLength={5}
            keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "default"}
          />
          <Field
            label="End"
            value={endTime}
            onChangeText={setEndTime}
            placeholder="10:00"
            maxLength={5}
            keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "default"}
          />
          <ActionButton
            label={busy ? "Searching..." : "⌕  Search"}
            onPress={searchTutors}
            disabled={busy}
            variant="dark"
          />
          <View style={styles.finderPresets}>
            <View style={styles.presetGroup}>
              <Text style={styles.presetLabel}>Subjects:</Text>
              <View style={styles.filterRow}>
                {QUICK_SUBJECTS.map((item) => (
                  <FilterChip
                    key={item}
                    label={item}
                    active={subject.toLowerCase() === item.toLowerCase()}
                    onPress={() => setSubject(item)}
                    variant="dark"
                  />
                ))}
              </View>
            </View>
            <View style={styles.presetGroup}>
              <Text style={styles.presetLabel}>Time:</Text>
              <View style={styles.filterRow}>
            {QUICK_TIMES.map((slot) => (
              <FilterChip
                key={slot.label}
                label={slot.label}
                active={startTime === slot.start && endTime === slot.end}
                onPress={() => {
                  setStartTime(slot.start);
                  setEndTime(slot.end);
                }}
                variant="dark"
              />
            ))}
              </View>
            </View>
          </View>
        </View>

        {matchingTutors.map((tutor) => (
          <View key={tutor.tutor_id} style={styles.card}>
            <View style={styles.cardHeadingRow}>
              <View style={styles.tutorHeading}>
                <View style={styles.tutorAvatar}>
                  <Text style={styles.tutorAvatarText}>
                    {tutor.full_name?.charAt(0).toUpperCase() || "T"}
                  </Text>
                </View>
                <View style={styles.tutorHeadingCopy}>
                  <Text style={styles.cardTitle}>{tutor.full_name}</Text>
                  <Text style={styles.subjectBadge}>{tutor.matched_subject}</Text>
                </View>
              </View>
            </View>
            <Text style={styles.helper}>
              {tutor.available_day} · {tutor.available_start_time}–{tutor.available_end_time}
            </Text>
            {!!tutor.bio && <Text style={styles.bodyText}>{tutor.bio}</Text>}
            <ActionButton
              label={busy ? "Sending..." : "Send Request"}
              onPress={() => sendRequest(tutor)}
              disabled={busy}
            />
          </View>
        ))}
      </>
    );
  }

  function renderRequests() {
    const isTutor = user.role === "tutor";
    const pendingCount = requests.filter((request) => request.status === "pending").length;
    const acceptedCount = requests.filter((request) => request.status === "accepted").length;
    const declinedCount = requests.filter((request) =>
      ["declined", "cancelled"].includes(request.status),
    ).length;
    const filteredRequests =
      requestFilter === "all"
        ? requests
        : requests.filter((request) => request.status === requestFilter);
    const requestTabs = [
      { id: "all", label: "All", count: requests.length },
      { id: "pending", label: "Pending", count: pendingCount },
      { id: "accepted", label: "Accepted", count: acceptedCount },
      {
        id: "declined",
        label: "Declined",
        count: requests.filter((request) => request.status === "declined").length,
      },
      {
        id: "cancelled",
        label: "Cancelled",
        count: requests.filter((request) => request.status === "cancelled").length,
      },
    ];

    if (loadingSection) return <ActivityIndicator color={COLORS.blue} />;
    return (
      <View style={styles.sectionStack}>
        <View style={styles.statsGrid}>
          {[
            ["Total Requests", requests.length, "All submitted requests", "➤", "blue"],
            ["Pending", pendingCount, "Waiting for tutor response", "◷", "amber"],
            ["Accepted", acceptedCount, "Approved & scheduled", "✓", "green"],
            ["Declined / Cancelled", declinedCount, "Closed requests", "×", "red"],
          ].map(([label, count, caption, icon, tone]) => (
            <View key={label} style={styles.requestStatCard}>
              <View style={styles.statTopRow}>
                <Text style={styles.statLabel}>{label}</Text>
                <View style={[styles.statIcon, styles[`statIcon_${tone}`]]}>
                  <Text style={[styles.statIconText, styles[`statIconText_${tone}`]]}>
                    {icon}
                  </Text>
                </View>
              </View>
              <Text style={styles.statValue}>{count}</Text>
              <Text style={styles.statCaption}>{caption}</Text>
            </View>
          ))}
        </View>

        <View style={styles.requestToolbar}>
          <View style={styles.segmentedFilters}>
            {requestTabs.map((tab) => (
              <FilterChip
                key={tab.id}
                label={tab.label}
                count={tab.count}
                active={requestFilter === tab.id}
                variant="segmented"
                onPress={() => setRequestFilter(tab.id)}
              />
            ))}
          </View>
          {!isTutor && (
            <ActionButton
              label="＋  New Request"
              onPress={() => setSection("find")}
              variant="dark"
            />
          )}
        </View>

        {!filteredRequests.length ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconGlyph}>➤</Text>
            </View>
            <Text style={styles.emptyTitle}>
              {requestFilter === "all" ? "No tutoring requests yet" : `No ${requestFilter} requests`}
            </Text>
            <Text style={styles.helper}>
              {isTutor
                ? "Incoming student requests will appear here."
                : "Find a peer tutor by subject and schedule to send your first request."}
            </Text>
            {!isTutor && (
              <ActionButton label="Find a Tutor  →" onPress={() => setSection("find")} variant="dark" />
            )}
          </View>
        ) : (
          filteredRequests.map((request) => (
            <View key={request.id} style={styles.requestCard}>
              <View style={styles.requestCardTop}>
                <View style={styles.requestSubjectGroup}>
                  <View style={styles.requestAvatar}>
                    <Text style={styles.requestAvatarText}>
                      {request.subject?.charAt(0).toUpperCase() || "S"}
                    </Text>
                  </View>
                  <View style={styles.requestSubjectCopy}>
                    <View style={styles.requestTitleRow}>
                      <Text style={styles.cardTitle}>{request.subject}</Text>
                      <Text style={[styles.status, styles[`status_${request.status}`]]}>
                        {request.status}
                      </Text>
                    </View>
                    <Text style={styles.helper}>
                      {isTutor
                        ? `From ${request.tutee_name || "student"}`
                        : `With ${request.tutor_name || `Tutor #${request.tutor_id}`}`}
                      {" · Req #"}{request.id}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>▣  {request.preferred_date}</Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>
                    ◷  {request.preferred_start_time?.slice(0, 5)}–{request.preferred_end_time?.slice(0, 5)}
                  </Text>
                </View>
              </View>
              {isTutor && request.status === "pending" && (
                <View style={styles.actionRow}>
                <ActionButton
                  label={busy ? "Working..." : "Accept"}
                  onPress={() => manageRequest(request, "accept")}
                  disabled={busy}
                />
                <ActionButton
                  label="Decline"
                  variant="danger"
                  onPress={() => manageRequest(request, "decline")}
                  disabled={busy}
                />
                </View>
              )}
              {!isTutor && request.status === "pending" && (
                <ActionButton
                  label="Cancel request"
                  variant="danger"
                  onPress={() => manageRequest(request, "cancel")}
                  disabled={busy}
                />
              )}
              {!isTutor && ["declined", "cancelled"].includes(request.status) && (
                <ActionButton
                  label="Delete request"
                  variant="danger"
                  onPress={() => manageRequest(request, "delete")}
                  disabled={busy}
                />
              )}
            </View>
          ))
        )}
      </View>
    );
  }

  function renderSessions() {
    const filteredSessions =
      sessionFilter === "all"
        ? sessions
        : sessions.filter((session) => session.status === sessionFilter);
    const sortedSessions = [...filteredSessions].sort((a, b) => {
      const dateOrder = String(a.session_date || "").localeCompare(String(b.session_date || ""));
      return sessionSort === "oldest" ? dateOrder : -dateOrder;
    });
    const scheduledCount = sessions.filter((session) => session.status === "scheduled").length;
    const completedCount = sessions.filter((session) => session.status === "completed").length;
    const cancelledCount = sessions.filter((session) => session.status === "cancelled").length;
    const sessionTabs = [
      { id: "all", label: "All", count: sessions.length },
      { id: "scheduled", label: "Scheduled", count: scheduledCount },
      { id: "completed", label: "Completed", count: completedCount },
      { id: "cancelled", label: "Cancelled", count: cancelledCount },
    ];
    if (loadingSection) return <ActivityIndicator color={COLORS.blue} />;
    return (
      <View style={styles.sectionStack}>
        <View style={styles.statsGrid}>
          {[
            ["Scheduled", scheduledCount, "Upcoming sessions", "01", "blue"],
            ["Completed", completedCount, "Finished sessions", "02", "green"],
            ["Cancelled", cancelledCount, "Cancelled sessions", "03", "red"],
            ["Total Sessions", sessions.length, "All recorded sessions", "04", "purple"],
          ].map(([label, count, caption, index, tone]) => (
            <View key={label} style={styles.sessionStatCard}>
              <View style={[styles.sessionStatNumber, styles[`statIcon_${tone}`]]}>
                <Text style={[styles.sessionStatNumberText, styles[`statIconText_${tone}`]]}>
                  {index}
                </Text>
              </View>
              <View style={styles.sessionStatCopy}>
                <Text style={styles.statCaption}>{label}</Text>
                <Text style={styles.sessionStatValue}>{count}</Text>
                <Text style={styles.statCaption}>{caption}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.sessionsPanel}>
          <View style={styles.segmentedFilters}>
            {sessionTabs.map((tab) => (
              <FilterChip
                key={tab.id}
                label={tab.label}
                count={tab.count}
                active={sessionFilter === tab.id}
                variant="segmented"
                onPress={() => setSessionFilter(tab.id)}
              />
            ))}
          </View>

          <View style={styles.sessionsControls}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSessionSort((value) => value === "newest" ? "oldest" : "newest")}
              style={styles.sortButton}
            >
              <Text style={styles.sortButtonText}>
                Sort: {sessionSort === "newest" ? "Newest" : "Oldest"}  ⌄
              </Text>
            </Pressable>
            <View style={styles.viewToggle}>
              {["cards", "table"].map((view) => (
                <Pressable
                  key={view}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sessionView === view }}
                  onPress={() => setSessionView(view)}
                  style={[styles.viewToggleButton, sessionView === view && styles.viewToggleButtonActive]}
                >
                  <Text style={[styles.viewToggleText, sessionView === view && styles.viewToggleTextActive]}>
                    {view === "cards" ? "▦  Cards" : "▤  Table"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {!sortedSessions.length ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconGlyph}>▣</Text>
              </View>
              <Text style={styles.emptyTitle}>
                {sessions.length ? `No ${sessionFilter} sessions` : "No sessions yet"}
              </Text>
              <Text style={styles.helper}>
                {sessions.length
                  ? "Choose another status filter to see more sessions."
                  : "Your tutoring sessions will appear here once a tutor accepts your request."}
              </Text>
            </View>
          ) : sessionView === "cards" ? (
            sortedSessions.map((session) => {
              const otherPerson =
                user.role === "tutee"
                  ? session.tutor_name
                  : user.role === "tutor"
                    ? session.tutee_name
                    : `${session.tutor_name} → ${session.tutee_name}`;
              return (
                <View key={session.id} style={styles.sessionCard}>
                  <View style={styles.sessionCardTop}>
                    <Text style={styles.sessionId}>SESSION #{session.id}</Text>
                    <Text style={[styles.status, styles[`status_${session.status}`]]}>
                      {session.status}
                    </Text>
                  </View>
                  <Text style={styles.sessionTitle}>{otherPerson || "Assigned user"}</Text>
                  <Text style={styles.helper}>
                    {user.role === "tutee" ? "Peer Tutor" : user.role === "tutor" ? "Tutee" : "Tutoring session"}
                    {" · Req #"}{session.request_id}
                  </Text>
                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <Text style={styles.metaChipText}>▣  {session.session_date}</Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Text style={styles.metaChipText}>
                        ◷  {session.start_time?.slice(0, 5)}–{session.end_time?.slice(0, 5)}
                      </Text>
                    </View>
                  </View>
                  {session.status === "scheduled" && user.role !== "adviser" && (
                    <View style={styles.actionRow}>
                      <ActionButton
                        label="Mark completed"
                        onPress={() => changeSessionStatus(session, "completed")}
                        disabled={busy}
                        variant="dark"
                      />
                      <ActionButton
                        label="Cancel session"
                        variant="secondary"
                        onPress={() => changeSessionStatus(session, "cancelled")}
                        disabled={busy}
                      />
                      {user.role === "tutor" && (
                        <ActionButton
                          label="Delete"
                          variant="danger"
                          onPress={() => deleteSession(session)}
                          disabled={busy}
                        />
                      )}
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View style={styles.sessionTable}>
                <View style={[styles.sessionTableRow, styles.sessionTableHeader]}>
                  {["ID", user.role === "tutee" ? "Tutor" : "Tutee", "Date", "Time", "Status"].map((label) => (
                    <Text key={label} style={[styles.sessionTableCell, styles.sessionTableHeaderText]}>
                      {label}
                    </Text>
                  ))}
                </View>
                {sortedSessions.map((session) => (
                  <View key={session.id} style={styles.sessionTableRow}>
                    {[`#${session.id}`, user.role === "tutee" ? session.tutor_name : session.tutee_name, session.session_date, `${session.start_time?.slice(0, 5)}–${session.end_time?.slice(0, 5)}`, session.status].map((value, index) => (
                      <Text key={`${session.id}-${index}`} style={styles.sessionTableCell}>
                        {value || "—"}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    );
  }

  function prepareAvailabilityEditor(day, hour, mode) {
    setAvailabilityDay(day);
    setAvailabilityStart(
      typeof hour === "number"
        ? `${String(hour).padStart(2, "0")}:00`
        : mode === "break"
          ? "12:00"
          : "08:00",
    );
    setAvailabilityEnd(
      typeof hour === "number"
        ? `${String(hour + 1).padStart(2, "0")}:00`
        : mode === "break"
          ? "13:00"
          : "17:00",
    );
    setAvailabilityMode(mode);
    setEditingAvailabilityId(null);
    setScheduleTab("availability");
  }

  function renderSchedule() {
    if (loadingSection) return <ActivityIndicator color={COLORS.blue} />;
    if (!tutorProfile) {
      return (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create your tutor profile first</Text>
          <Text style={styles.helper}>
            Add a tutor bio in Profile before setting your weekly availability.
          </Text>
          <ActionButton
            label="Open profile settings"
            onPress={() => setSection("profile")}
          />
        </View>
      );
    }

    const scheduledSessions = sessions.filter((session) => session.status === "scheduled");
    const tabs = [
      { id: "calendar", label: "Calendar" },
      { id: "availability", label: "Availability", count: availability.length },
      { id: "booked", label: "Booked", count: scheduledSessions.length },
    ];

    return (
      <View style={styles.scheduleStack}>
        <View style={styles.scheduleTabs}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.id}
              accessibilityRole="button"
              accessibilityState={{ selected: scheduleTab === tab.id }}
              onPress={() => setScheduleTab(tab.id)}
              style={[
                styles.scheduleTab,
                scheduleTab === tab.id && styles.scheduleTabActive,
              ]}
            >
              <Text
                style={[
                  styles.scheduleTabText,
                  scheduleTab === tab.id && styles.scheduleTabTextActive,
                ]}
              >
                {tab.label}
              </Text>
              {tab.count !== undefined && (
                <Text
                  style={[
                    styles.scheduleTabCount,
                    scheduleTab === tab.id && styles.scheduleTabCountActive,
                  ]}
                >
                  {tab.count}
                </Text>
              )}
            </Pressable>
          ))}
        </View>

        {scheduleTab === "calendar" && (
          <TutorScheduleCalendar
            availability={availability}
            sessions={sessions}
            requests={requests}
            dayOffBackups={dayOffBackups}
            busy={busy}
            onAcceptRequest={(requestId) => {
              const request = requests.find((item) => item.id === requestId);
              if (request) manageRequest(request, "accept");
            }}
            onDayOff={markDayOff}
            onRestoreDayOff={restoreDayOff}
            onQuickOpenSlot={(day, hour) =>
              prepareAvailabilityEditor(day, hour, "slot")
            }
            onQuickBreak={(day, hour) =>
              prepareAvailabilityEditor(day, hour, "break")
            }
          />
        )}

        {scheduleTab === "availability" && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Weekly availability</Text>
              <Text style={styles.helper}>
                Add open slots, block breaks, and mark days off.
              </Text>
              {!editingAvailabilityId && (
                <View style={styles.filterRow}>
                  <FilterChip
                    label="Add open time"
                    active={availabilityMode === "slot"}
                    onPress={() => setAvailabilityMode("slot")}
                  />
                  <FilterChip
                    label="Block a break"
                    active={availabilityMode === "break"}
                    onPress={() => setAvailabilityMode("break")}
                  />
                </View>
              )}
              <View style={styles.filterRow}>
                {WEEK_DAYS.map((day) => (
                  <FilterChip
                    key={day}
                    label={day.slice(0, 3)}
                    active={availabilityDay === day}
                    onPress={() => setAvailabilityDay(day)}
                  />
                ))}
              </View>
              <View style={styles.twoColumns}>
                <Field
                  label="Start time"
                  value={availabilityStart}
                  onChangeText={setAvailabilityStart}
                  placeholder="09:00"
                  keyboardType="numbers-and-punctuation"
                />
                <Field
                  label="End time"
                  value={availabilityEnd}
                  onChangeText={setAvailabilityEnd}
                  placeholder="17:00"
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              <View style={styles.actionRow}>
                <ActionButton
                  label={
                    busy
                      ? "Saving..."
                      : editingAvailabilityId
                        ? "Update slot"
                        : availabilityMode === "break"
                          ? "Block break"
                          : "Add availability"
                  }
                  onPress={saveAvailability}
                  disabled={busy}
                />
                {editingAvailabilityId && (
                  <ActionButton
                    label="Cancel edit"
                    variant="secondary"
                    onPress={() => setEditingAvailabilityId(null)}
                    disabled={busy}
                  />
                )}
              </View>
            </View>

            {WEEK_DAYS.map((day) => {
              const slots = availability.filter((slot) => slot.available_day === day);
              const canRestore = Boolean(dayOffBackups[day]?.length);
              if (!slots.length && !canRestore) return null;
              return (
                <View key={day} style={styles.card}>
                  <View style={styles.cardHeadingRow}>
                    <Text style={styles.cardTitle}>{day}</Text>
                    <View style={styles.compactActions}>
                      {!!slots.length && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => markDayOff(day)}
                          disabled={busy}
                        >
                          <Text style={styles.dangerText}>Day off</Text>
                        </Pressable>
                      )}
                      {canRestore && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => restoreDayOff(day)}
                          disabled={busy}
                        >
                          <Text style={styles.linkText}>Restore</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                  <Text style={styles.hint}>
                    {slots.length} open slot{slots.length === 1 ? "" : "s"}
                  </Text>
                  {slots.map((slot) => (
                    <View key={slot.id} style={styles.listRow}>
                      <Text style={styles.bodyText}>
                        {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                      </Text>
                      <View style={styles.compactActions}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            setAvailabilityDay(slot.available_day);
                            setAvailabilityStart(slot.start_time.slice(0, 5));
                            setAvailabilityEnd(slot.end_time.slice(0, 5));
                            setAvailabilityMode("slot");
                            setEditingAvailabilityId(slot.id);
                          }}
                        >
                          <Text style={styles.linkText}>Edit</Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => deleteAvailability(slot.id)}
                          disabled={busy}
                        >
                          <Text style={styles.dangerText}>Remove</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
            {!availability.length && !Object.keys(dayOffBackups).length && (
              <View style={styles.card}>
                <Text style={styles.helper}>No availability slots yet.</Text>
              </View>
            )}
          </>
        )}

        {scheduleTab === "booked" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Booked sessions</Text>
            {!scheduledSessions.length ? (
              <Text style={styles.helper}>There are no upcoming booked sessions.</Text>
            ) : (
              scheduledSessions.map((session) => (
                <View key={session.id} style={styles.bookedSessionRow}>
                  <View style={styles.bookedSessionCopy}>
                    <Text style={styles.bodyText}>{session.tutee_name || "Student"}</Text>
                    <Text style={styles.helper}>
                      {session.session_date} · {session.start_time.slice(0, 5)}–
                      {session.end_time.slice(0, 5)}
                    </Text>
                  </View>
                  <Text style={styles.bookedStatus}>Booked</Text>
                </View>
              ))
            )}
          </View>
        )}
      </View>
    );
  }

  function renderFeedback() {
    if (loadingSection) return <ActivityIndicator color={COLORS.blue} />;
    if (user.role === "tutee") {
      return (
        <View style={styles.feedbackPanel}>
          <View style={styles.feedbackHeading}>
            <View style={styles.feedbackHeadingCopy}>
              <Text style={styles.cardTitle}>Sessions Awaiting Feedback</Text>
              <Text style={styles.helper}>
                Your completed sessions that still need a review.
              </Text>
            </View>
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>
                {feedbackSessions.length} Pending
              </Text>
            </View>
          </View>
          {!feedbackSessions.length ? (
            <View style={styles.feedbackEmpty}>
              <View style={styles.emptyCircle} />
              <Text style={styles.emptyTitle}>You're all caught up!</Text>
              <Text style={styles.helper}>
                There are no completed sessions waiting for feedback.
              </Text>
            </View>
          ) : (
            feedbackSessions.map((session) => (
              <View key={session.session_id} style={styles.feedbackSessionCard}>
                <View style={styles.feedbackSessionHeading}>
                  <View>
                    <Text style={styles.feedbackLabel}>COMPLETED SESSION</Text>
                    <Text style={styles.sessionTitle}>{session.tutor_name}</Text>
                    <Text style={styles.helper}>Your tutoring session with this tutor</Text>
                  </View>
                  <Text style={styles.feedbackStatus}>Awaiting Review</Text>
                </View>
                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>▣  {session.session_date}</Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>
                      ◷  {session.start_time.slice(0, 5)}–{session.end_time.slice(0, 5)}
                    </Text>
                  </View>
                </View>
                <View style={styles.feedbackField}>
                  <Text style={styles.fieldLabel}>Your Rating</Text>
                  <View style={styles.ratingRow}>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <Pressable
                        key={rating}
                        accessibilityRole="button"
                        accessibilityLabel={`Rate ${rating} out of 5`}
                        onPress={() =>
                          setFeedbackRatings((items) => ({
                            ...items,
                            [session.session_id]: rating,
                          }))
                        }
                      >
                        <Text
                          style={[
                            styles.ratingStar,
                            rating <= (feedbackRatings[session.session_id] || 0) &&
                              styles.ratingStarActive,
                          ]}
                        >
                          ★
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.hint}>
                    {feedbackRatings[session.session_id]
                      ? `${feedbackRatings[session.session_id]} out of 5 stars`
                      : "Select your rating"}
                  </Text>
                </View>
                <Field
                  label="Your Comments (Optional)"
                  value={feedbackComments[session.session_id] || ""}
                  onChangeText={(comment) =>
                    setFeedbackComments((items) => ({
                      ...items,
                      [session.session_id]: comment,
                    }))
                  }
                  placeholder="Share your experience with this tutor..."
                  multiline
                  maxLength={2000}
                  textAlignVertical="top"
                />
                <ActionButton
                  label={busy ? "Submitting..." : "Submit Feedback"}
                  onPress={() => submitFeedback(session.session_id)}
                  disabled={busy}
                  variant="dark"
                />
              </View>
            ))
          )}
        </View>
      );
    }

    const average = feedbackList.length
      ? (
          feedbackList.reduce((total, item) => total + Number(item.rating), 0) /
          feedbackList.length
        ).toFixed(1)
      : "0.0";
    return (
      <>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {user.role === "adviser" ? "Platform feedback" : "Student reviews"}
          </Text>
          <Text style={styles.helper}>
            {average} average · {feedbackList.length} review{feedbackList.length === 1 ? "" : "s"}
          </Text>
        </View>
        {feedbackList.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.cardHeadingRow}>
              <Text style={styles.cardTitle}>Session #{item.session_id}</Text>
              <Text style={styles.ratingDisplay}>
                {"★".repeat(Number(item.rating))}{"☆".repeat(5 - Number(item.rating))}
              </Text>
            </View>
            <Text style={styles.helper}>
              {user.role === "adviser"
                ? `${item.tutee_name || "Tutee"} → ${item.tutor_name || "Tutor"}`
                : item.tutee_name || "Student"}
            </Text>
            <Text style={styles.bodyText}>{item.comment || "No written comment provided."}</Text>
            <Text style={styles.hint}>
              {item.session_date} · {item.start_time.slice(0, 5)}–{item.end_time.slice(0, 5)}
            </Text>
          </View>
        ))}
        {!feedbackList.length && (
          <View style={styles.card}>
            <Text style={styles.helper}>No feedback has been submitted yet.</Text>
          </View>
        )}
      </>
    );
  }

  function renderManagedTutors() {
    if (loadingSection) return <ActivityIndicator color={COLORS.blue} />;
    const query = tutorSearch.trim().toLowerCase();
    const filtered = managedTutors.filter((tutor) => {
      const active = tutor.account_status === "active";
      const matchesStatus =
        tutorFilter === "all" ||
        (tutorFilter === "active" && active) ||
        (tutorFilter === "deactivated" && !active);
      const matchesSearch =
        !query ||
        [tutor.full_name, tutor.email, tutor.subjects]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
    return (
      <>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Manage tutors</Text>
          <Text style={styles.helper}>
            Review tutor profiles and account activity.
          </Text>
          <Field
            label="Search tutors"
            value={tutorSearch}
            onChangeText={setTutorSearch}
            placeholder="Name, email, or subject"
          />
          <View style={styles.filterRow}>
            {["all", "active", "deactivated"].map((filter) => (
              <FilterChip
                key={filter}
                label={filter}
                active={tutorFilter === filter}
                onPress={() => setTutorFilter(filter)}
              />
            ))}
          </View>
        </View>
        {filtered.map((tutor) => (
          <View key={tutor.id} style={styles.card}>
            <View style={styles.cardHeadingRow}>
              <Text style={styles.cardTitle}>{tutor.full_name}</Text>
              <Text
                style={[
                  styles.status,
                  tutor.account_status !== "active" && styles.status_cancelled,
                ]}
              >
                {tutor.account_status}
              </Text>
            </View>
            <Text style={styles.helper}>{tutor.email}</Text>
            <Text style={styles.bodyText}>
              Subjects: {tutor.subjects || "None listed"}
            </Text>
            <Text style={styles.hint}>
              {tutor.completed_sessions || 0} completed of {tutor.total_sessions || 0} sessions
            </Text>
            {tutor.account_status === "active" && (
              <ActionButton
                label={busy ? "Updating..." : "Deactivate tutor"}
                variant="danger"
                onPress={() => deactivateTutor(tutor)}
                disabled={busy}
              />
            )}
          </View>
        ))}
        {!filtered.length && (
          <View style={styles.card}>
            <Text style={styles.helper}>No tutors match those filters.</Text>
          </View>
        )}
      </>
    );
  }

  function renderProfile() {
    const initials = user.full_name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");

    return (
      <>
        <View style={styles.profileSummaryCard}>
          <View style={styles.profileIdentity}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>{initials || "U"}</Text>
            </View>
            <Text style={styles.profileName}>{user.full_name}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
            <View style={styles.profileRolePill}>
              <Text style={styles.profileRoleText}>{user.role}</Text>
            </View>
          </View>
          <View style={styles.profileSummaryMeta}>
            <View style={styles.profileMetaRow}>
              <Text style={styles.profileMetaLabel}>Account status</Text>
              <View style={styles.profileActiveState}>
                <View style={styles.profileStatusDot} />
                <Text style={styles.profileMetaValue}>Active</Text>
              </View>
            </View>
            <View style={styles.profileMetaRow}>
              <Text style={styles.profileMetaLabel}>User ID</Text>
              <Text style={styles.profileMetaValue}>#{user.id}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, styles.profilePanel]}>
          <View style={styles.profileSectionHeader}>
            <Text style={styles.cardTitle}>Personal Information</Text>
            <Text style={styles.helper}>
              Update the details associated with your account.
            </Text>
          </View>
          <View style={styles.profilePanelBody}>
            <Field
              label="Full name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              maxLength={100}
            />
            <Field
              label="Email address"
              value={user.email}
              editable={false}
              style={[styles.input, styles.readOnlyInput]}
            />
            <Text style={styles.profileFieldHint}>Email addresses cannot be changed.</Text>
            <Field
              label="Account type"
              value={user.role}
              editable={false}
              style={[styles.input, styles.readOnlyInput, styles.capitalizeInput]}
            />
            <View style={styles.actionRow}>
              <ActionButton
                label="Cancel"
                variant="secondary"
                onPress={() => setFullName(user.full_name || "")}
                disabled={busy}
              />
              <ActionButton
                label={busy ? "Saving..." : "Save changes"}
                onPress={saveProfile}
                disabled={busy || !fullName.trim() || fullName.trim() === user.full_name}
              />
            </View>
          </View>
        </View>

        {user.role === "tutor" && (
          <View style={[styles.card, styles.profilePanel]}>
            <View style={styles.profileSectionHeader}>
              <Text style={styles.cardTitle}>Tutor Profile</Text>
              <Text style={styles.helper}>
                {tutorProfile
                  ? "Update the bio shown to students."
                  : "Create a profile so students can find and request you."}
              </Text>
            </View>
            <View style={styles.profilePanelBody}>
              <Field
                label="Bio"
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={1000}
                textAlignVertical="top"
              />
              <Text style={styles.profileFieldHint}>{bio.length}/1000 characters</Text>
              <View style={styles.actionRow}>
                {tutorProfile && (
                  <ActionButton
                    label="Delete profile"
                    variant="danger"
                    onPress={deleteTutorProfile}
                    disabled={busy}
                  />
                )}
                <ActionButton
                  label="Cancel"
                  variant="secondary"
                  onPress={() => setBio(tutorProfile?.bio || "")}
                  disabled={busy}
                />
                <ActionButton
                  label={busy ? "Saving..." : tutorProfile ? "Save bio" : "Create profile"}
                  onPress={saveTutorBio}
                  disabled={busy || !bio.trim() || (tutorProfile && bio.trim() === tutorProfile.bio)}
                />
              </View>
            </View>
          </View>
        )}

        {user.role === "tutor" && tutorProfile && (
          <View style={[styles.card, styles.profilePanel]}>
            <View style={styles.profileSectionHeader}>
              <Text style={styles.cardTitle}>Teaching subjects</Text>
              <Text style={styles.helper}>
                Add subjects students can search for.
              </Text>
            </View>
            <View style={styles.profilePanelBody}>
              <View style={styles.subjectList}>
                {subjects.map((item) => (
                  <View key={item.id} style={styles.subjectChip}>
                    <Text style={styles.subjectChipText}>{item.subject}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.subject}`}
                      onPress={() => deleteTutorSubject(item.id)}
                      disabled={busy}
                    >
                      <Text style={styles.dangerText}>×</Text>
                    </Pressable>
                  </View>
                ))}
                {!subjects.length && (
                  <Text style={styles.hint}>No teaching subjects added yet.</Text>
                )}
              </View>
              <Field
                label="New subject"
                value={newSubject}
                onChangeText={setNewSubject}
                placeholder="e.g. Mathematics"
                maxLength={100}
              />
              <ActionButton
                label={busy ? "Adding..." : "Add subject"}
                onPress={addTutorSubject}
                disabled={busy || !newSubject.trim()}
              />
            </View>
          </View>
        )}

        <View style={[styles.card, styles.profilePanel]}>
          <View style={styles.profileSectionHeader}>
            <Text style={styles.cardTitle}>Password Recovery</Text>
            <Text style={styles.helper}>
              {securityQuestionConfigured
                ? "Update your recovery question or answer."
                : "Set a recovery question so you can reset your password if you forget it."}
            </Text>
          </View>
          <View style={styles.profilePanelBody}>
            <DropdownField
              label="Security question"
              value={profileSecurityQuestion}
              options={securityQuestions}
              onChange={setProfileSecurityQuestion}
            />
            <PasswordField
              label="Recovery answer"
              value={profileSecurityAnswer}
              onChangeText={setProfileSecurityAnswer}
              visible={showProfileSecurityAnswer}
              onToggle={() => setShowProfileSecurityAnswer((visible) => !visible)}
              secretName="answer"
              autoComplete="off"
              minLength={2}
              maxLength={200}
            />
            <Text style={styles.profileFieldHint}>
              Stored as a secure hash; the entered answer stays visible here after saving.
            </Text>
            <PasswordField
              label="Current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              visible={showCurrentPassword}
              onToggle={() => setShowCurrentPassword((visible) => !visible)}
              autoComplete="current-password"
            />
            <Text style={styles.profileFieldHint}>
              Required to confirm this change.
            </Text>
            <View style={styles.profileFormActions}>
              <ActionButton
                label={busy ? "Saving..." : "Save recovery question"}
                onPress={saveRecoveryQuestion}
                disabled={busy || !profileSecurityQuestion || !profileSecurityAnswer.trim() || !currentPassword}
                variant="dark"
              />
            </View>
          </View>
        </View>
      </>
    );
  }

  function renderContent() {
    if (section === "home") return renderHome();
    const headings = {
      find: ["TUTOR DIRECTORY", "Find Tutors", "Match with available peer tutors by subject and schedule."],
      requests: [
        user.role === "tutor" ? "TUTOR ACTIVITY" : "YOUR ACTIVITY",
        user.role === "tutor" ? "Incoming Requests" : "My Tutoring Requests",
        user.role === "tutor"
          ? "Review and respond to requests sent by students."
          : "View and track the tutoring requests you have sent.",
      ],
      schedule: ["YOUR SCHEDULE", "Availability & Calendar", "Manage weekly open slots and booked sessions."],
      sessions: [
        user.role === "adviser" ? "ACADEMIC MONITORING" : "YOUR SCHEDULE",
        user.role === "adviser" ? "Monitor Sessions" : "My Sessions",
        user.role === "adviser"
          ? "Monitor tutoring sessions and track their progress."
          : "Keep track of your tutoring schedules and session history.",
      ],
      feedback: [
        "YOUR REVIEWS",
        "Session Feedback",
        user.role === "tutee"
          ? "Rate your tutoring experience and share your thoughts with your tutor."
          : "See ratings and comments from students you have tutored.",
      ],
      "manage-tutors": ["ACADEMIC OVERSIGHT", "Manage Tutors", "Review tutor profiles and account activity."],
      profile: ["ACCOUNT SETTINGS", "Profile Settings", "Manage your personal account information."],
    };
    const [eyebrow, title, description] =
      headings[section] || ["", "Section not available", "This section is not available for your account."];
    let content = null;
    if (section === "find") content = renderFindTutors();
    else if (section === "requests") content = renderRequests();
    else if (section === "schedule") content = renderSchedule();
    else if (section === "sessions") content = renderSessions();
    else if (section === "feedback") content = renderFeedback();
    else if (section === "manage-tutors") content = renderManagedTutors();
    else if (section === "profile") content = renderProfile();
    return (
      <>
        <View style={styles.pageHeading}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.pageTitle}>{title}</Text>
          <Text style={styles.helper}>{description}</Text>
        </View>
        {content || (
          <View style={styles.card}>
            <Text style={styles.helper}>This section is not available for your account.</Text>
          </View>
        )}
      </>
    );
  }

  if (!user) return (
    <>
      {renderAuth()}
      <StatusBar style="dark" />
    </>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={[styles.dashboardLayout, desktopWeb && styles.dashboardLayoutWide]}>
        {desktopWeb && (
          <View style={styles.sidebar}>
            <View style={styles.sidebarBrand}>
              <View style={styles.appBrandMark}>
                <Text style={styles.appBrandInitial}>A</Text>
              </View>
              <Text style={styles.appName}>AcadLink</Text>
            </View>
            <Text style={styles.sidebarLabel}>MENU</Text>
            <View style={styles.desktopNav}>
              {navigation.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setError("");
                    setNotice("");
                    setSection(item.id);
                  }}
                  style={[
                    styles.desktopNavItem,
                    section === item.id && styles.desktopNavItemActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.desktopNavText,
                      section === item.id && styles.desktopNavTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <View style={styles.mainColumn}>
          <View style={[styles.appHeader, desktopWeb && styles.appHeaderDesktop]}>
            {desktopWeb ? (
              <View style={styles.desktopHeaderCopy}>
                <Text style={styles.appName}>Peer Tutoring Matcher</Text>
                <Text style={styles.appRole}>
                  {user.full_name} · {user.role}
                </Text>
              </View>
            ) : (
              <View style={styles.mobileHeaderLeft}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open navigation menu"
                  onPress={() => setNavigationOpen(true)}
                  style={styles.headerIconButton}
                >
                  <Text style={styles.headerIconText}>◧</Text>
                </Pressable>
                <View style={styles.appBrandGroup}>
                  <Image
                    source={require("./assets/acadlink-logo.png")}
                    style={styles.brandImage}
                    resizeMode="contain"
                  />
                  <Text style={styles.brandWordmark}>AcadLink</Text>
                </View>
              </View>
            )}

            <View style={styles.headerActions}>
              {!desktopWeb && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    user.role === "tutee"
                      ? "Find tutors"
                      : user.role === "tutor"
                        ? "View incoming requests"
                        : "Monitor sessions"
                  }
                  onPress={() =>
                    navigateToSection(
                      user.role === "tutee"
                        ? "find"
                        : user.role === "tutor"
                          ? "requests"
                          : "sessions",
                    )
                  }
                  style={styles.headerIconButton}
                >
                  <Text style={styles.headerIconText}>
                    {user.role === "tutee" ? "⌕" : user.role === "tutor" ? "➤" : "◷"}
                  </Text>
                </Pressable>
              )}
              {desktopWeb ? (
                <Pressable onPress={handleLogout} disabled={busy}>
                  <Text style={styles.linkText}>
                    {busy ? "Please wait..." : "Sign out"}
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.accountDropdown}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open account menu"
                    accessibilityState={{ expanded: accountMenuOpen }}
                    onPress={() => setAccountMenuOpen((open) => !open)}
                    style={styles.accountTrigger}
                  >
                    <View style={styles.accountAvatar}>
                      <Text style={styles.accountAvatarText}>
                        {user.full_name?.charAt(0).toUpperCase() || "A"}
                      </Text>
                    </View>
                    <Text style={styles.accountChevron}>⌄</Text>
                  </Pressable>
                  {accountMenuOpen && (
                    <View style={styles.accountMenu}>
                      <View style={styles.accountMenuHeader}>
                        <Text style={styles.accountMenuName}>{user.full_name}</Text>
                        <Text style={styles.accountMenuEmail}>{user.email}</Text>
                        <Text style={styles.accountMenuRole}>{user.role}</Text>
                      </View>
                      <Pressable
                        onPress={() => navigateToSection("profile")}
                        style={styles.accountMenuItem}
                      >
                        <Text style={styles.accountMenuItemText}>⚙  Profile Settings</Text>
                      </Pressable>
                      <Pressable
                        onPress={handleLogout}
                        disabled={busy}
                        style={styles.accountMenuItem}
                      >
                        <Text style={styles.accountMenuDanger}>
                          {busy ? "Please wait..." : "⇥  Sign out"}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            {!!error && <Text style={styles.errorBanner}>{error}</Text>}
            {!!notice && <Text style={styles.noticeBanner}>{notice}</Text>}
            {renderContent()}
          </ScrollView>
        </View>
      </View>
      <Modal
        transparent
        visible={navigationOpen}
        animationType="none"
        onRequestClose={closeNavigation}
      >
        <View style={styles.drawerRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close navigation menu"
            onPress={closeNavigation}
            style={styles.drawerBackdrop}
          />
          <Animated.View
            style={[
              styles.drawerPanel,
              {
                width: drawerWidth,
                transform: [{ translateX: drawerTranslateX }],
              },
            ]}
          >
            <View style={styles.drawerHeader}>
              <View style={styles.drawerBrand}>
                <Image
                  source={require("./assets/acadlink-logo.png")}
                  style={styles.drawerLogo}
                  resizeMode="contain"
                />
                <Text style={styles.drawerBrandText}>AcadLink</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close navigation menu"
                onPress={closeNavigation}
                style={styles.drawerCloseButton}
              >
                <Text style={styles.drawerCloseText}>×</Text>
              </Pressable>
            </View>
            <View style={styles.drawerNav}>
              {navigation.filter((item) => item.id !== "profile").map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: section === item.id }}
                  onPress={() => navigateToSection(item.id)}
                  style={[
                    styles.drawerNavItem,
                    section === item.id && styles.drawerNavItemActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.drawerNavIcon,
                      section === item.id && styles.drawerNavIconActive,
                    ]}
                  >
                    {NAV_ICONS[item.id]}
                  </Text>
                  <Text
                    style={[
                      styles.drawerNavText,
                      section === item.id && styles.drawerNavTextActive,
                    ]}
                  >
                    {item.id === "find" ? "Find Tutors" : item.id === "feedback" ? "Feedback" : item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f7fafc",
  },
  dashboardLayout: {
    flex: 1,
  },
  dashboardLayoutWide: {
    flexDirection: "row",
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  sidebar: {
    width: 238,
    paddingHorizontal: 18,
    paddingVertical: 20,
    backgroundColor: COLORS.white,
    borderRightWidth: 1,
    borderColor: COLORS.border,
  },
  sidebarBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 42,
  },
  sidebarLabel: {
    color: "#9aaaba",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 12,
    paddingHorizontal: 12,
  },
  desktopNav: {
    gap: 6,
  },
  desktopNavItem: {
    minHeight: 41,
    justifyContent: "center",
    borderRadius: 7,
    paddingHorizontal: 12,
  },
  desktopNavItemActive: {
    backgroundColor: "#eaf3fb",
  },
  desktopNavText: {
    color: "#65788b",
    fontSize: 13,
    fontWeight: "500",
  },
  desktopNavTextActive: {
    color: COLORS.blue,
    fontWeight: "600",
  },
  authWrap: {
    flex: 1,
    backgroundColor: "#f4f8fc",
  },
  authContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 20,
  },
  authSplitCard: {
    width: "100%",
    maxWidth: 620,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5edf5",
    borderRadius: 16,
    backgroundColor: COLORS.white,
    shadowColor: "#204369",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 3,
  },
  authSplitCardWide: {
    maxWidth: 1060,
    minHeight: 560,
    flexDirection: "row",
  },
  authBackButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#dce6ef",
    borderRadius: 999,
    backgroundColor: COLORS.white,
  },
  authBackButtonText: {
    color: "#52677a",
    fontSize: 12,
    fontWeight: "600",
  },
  authWelcomePanel: {
    position: "relative",
    minHeight: 205,
    justifyContent: "space-between",
    gap: 20,
    paddingHorizontal: 22,
    paddingVertical: 22,
    overflow: "hidden",
    backgroundColor: "#0d659b",
  },
  authWelcomePanelWide: {
    width: "42%",
    minHeight: 560,
    paddingHorizontal: 42,
    paddingVertical: 40,
  },
  authBrand: {
    zIndex: 1,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authLogo: {
    width: 40,
    height: 40,
    padding: 4,
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },
  authBrandText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "700",
  },
  authHeroCopy: {
    zIndex: 1,
    maxWidth: 360,
    marginTop: 16,
    marginBottom: 4,
  },
  authEyebrow: {
    marginBottom: 12,
    color: "rgba(220, 241, 255, 0.9)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  authHeroTitle: {
    marginBottom: 8,
    color: COLORS.white,
    fontSize: 29,
    fontWeight: "800",
    letterSpacing: -0.8,
    lineHeight: 34,
  },
  authHeroDescription: {
    maxWidth: 330,
    color: "rgba(239, 248, 255, 0.86)",
    fontSize: 13,
    lineHeight: 20,
  },
  authDecorationLarge: {
    position: "absolute",
    right: -78,
    bottom: -96,
    width: 240,
    height: 240,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    borderRadius: 120,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  authDecorationSmall: {
    position: "absolute",
    right: 28,
    bottom: 10,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(30,151,207,0.28)",
  },
  authFormPanel: {
    gap: 15,
    paddingHorizontal: 22,
    paddingVertical: 28,
    backgroundColor: COLORS.white,
  },
  authFormPanelWide: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 48,
    paddingVertical: 42,
  },
  authFormHeading: {
    gap: 4,
    marginBottom: 4,
  },
  authFormTitle: {
    color: "#0f172a",
    fontSize: 23,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  authFormDescription: {
    color: "#64748b",
    fontSize: 13,
    lineHeight: 19,
  },
  authRegisterRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    minWidth: 0,
    gap: 12,
  },
  authRoleField: {
    flex: 0.8,
    minWidth: 0,
  },
  authPasswordField: {
    flex: 1.2,
    minWidth: 0,
  },
  authHint: {
    marginTop: -10,
    color: "#8999a9",
    fontSize: 11,
    lineHeight: 15,
  },
  authFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 3,
    marginTop: 2,
  },
  authFooterText: {
    color: "#64748b",
    fontSize: 12,
  },
  authFooterLink: {
    color: "#3576ad",
    fontSize: 12,
    fontWeight: "700",
  },
  authForgotLink: {
    color: "#52677a",
    fontSize: 11,
    fontWeight: "500",
  },
  passwordLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  connectionSettings: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e6edf4",
    borderRadius: 10,
    backgroundColor: "#f8fafc",
  },
  connectionSettingsToggle: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  connectionSettingsCopy: {
    gap: 2,
  },
  connectionSettingsTitle: {
    color: "#344c65",
    fontSize: 12,
    fontWeight: "700",
  },
  connectionSettingsSubtitle: {
    color: "#8999a9",
    fontSize: 10,
  },
  connectionSettingsBody: {
    gap: 10,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#e6edf4",
  },
  dropdownTrigger: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "#dbe5ef",
    borderRadius: 8,
    backgroundColor: COLORS.white,
  },
  dropdownValue: {
    flex: 1,
    color: "#1e3a52",
    fontSize: 13,
    lineHeight: 18,
  },
  dropdownChevron: {
    color: "#52677a",
    fontSize: 18,
    fontWeight: "600",
  },
  dropdownOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
  },
  dropdownBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  dropdownPanel: {
    width: "100%",
    maxWidth: 460,
    maxHeight: "75%",
    padding: 16,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
  dropdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#edf2f7",
  },
  dropdownTitle: {
    color: "#294661",
    fontSize: 15,
    fontWeight: "700",
  },
  dropdownClose: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "#f1f5f9",
  },
  dropdownCloseText: {
    color: "#64748b",
    fontSize: 21,
    lineHeight: 24,
  },
  dropdownOptions: {
    marginTop: 8,
  },
  dropdownOption: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  dropdownOptionSelected: {
    backgroundColor: "#eff6fc",
  },
  dropdownOptionText: {
    flex: 1,
    color: "#52677a",
    fontSize: 13,
    lineHeight: 18,
  },
  dropdownOptionTextSelected: {
    color: "#245b91",
    fontWeight: "700",
  },
  dropdownCheck: {
    width: 20,
    color: "transparent",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  dropdownCheckSelected: {
    color: "#245b91",
  },
  brandMark: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  brandInitial: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: "800",
  },
  title: {
    color: COLORS.ink,
    fontSize: 30,
    fontWeight: "800",
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 22,
  },
  card: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    gap: 12,
    shadowColor: "#204369",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 1,
  },
  profileSummaryCard: {
    gap: 18,
    padding: 22,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e5edf5",
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },
  profileIdentity: {
    alignItems: "center",
    gap: 6,
  },
  profileAvatar: {
    width: 82,
    height: 82,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
    borderWidth: 4,
    borderColor: "#f5f9fc",
    borderRadius: 41,
    backgroundColor: "#dfeef9",
  },
  profileAvatarText: {
    color: "#245b91",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  profileName: {
    color: "#1e3a52",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  profileEmail: {
    color: "#7d90a2",
    fontSize: 12,
    textAlign: "center",
  },
  profileRolePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#eef6fc",
  },
  profileRoleText: {
    color: "#356b96",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  profileSummaryMeta: {
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#edf2f7",
  },
  profileMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  profileMetaLabel: {
    color: "#8999a9",
    fontSize: 12,
  },
  profileMetaValue: {
    color: "#344c65",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  profileActiveState: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  profileStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#27a36a",
  },
  profilePanel: {
    padding: 0,
    gap: 0,
    borderColor: "#e5edf5",
    borderRadius: 10,
    shadowOpacity: 0,
    elevation: 0,
  },
  profileSectionHeader: {
    gap: 5,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#edf2f7",
  },
  profilePanelBody: {
    gap: 14,
    padding: 18,
  },
  profileFieldHint: {
    marginTop: -10,
    color: "#8999a9",
    fontSize: 11,
    lineHeight: 15,
  },
  readOnlyInput: {
    backgroundColor: "#f8fafc",
    color: "#7d8e9d",
  },
  capitalizeInput: {
    textTransform: "capitalize",
  },
  profileFormActions: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#edf2f7",
  },
  cardTitle: {
    color: COLORS.ink,
    fontSize: 18,
    fontWeight: "700",
  },
  helper: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  hint: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: -7,
  },
  field: {
    gap: 6,
    flex: 1,
  },
  fieldLabel: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: "700",
  },
  input: {
    minHeight: 38,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#f6f9fc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.ink,
    fontSize: 14,
  },
  passwordInputRow: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    paddingRight: 10,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  passwordToggle: {
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  passwordToggleText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: "700",
  },
  button: {
    minHeight: 40,
    borderRadius: 9,
    paddingHorizontal: 15,
    paddingVertical: 11,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: COLORS.pale,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryButtonText: {
    color: COLORS.ink,
  },
  darkButton: {
    backgroundColor: "#0c1729",
    borderColor: "#0c1729",
    borderWidth: 1,
  },
  darkButtonText: {
    color: COLORS.white,
  },
  dangerButton: {
    backgroundColor: "#fff1f1",
    borderWidth: 1,
    borderColor: "#f1cccc",
  },
  dangerButtonText: {
    color: COLORS.red,
  },
  disabledButton: {
    opacity: 0.5,
  },
  linkButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  linkText: {
    color: COLORS.blue,
    fontSize: 13,
    fontWeight: "700",
  },
  errorText: {
    color: COLORS.red,
    fontSize: 12,
  },
  successText: {
    color: COLORS.green,
    fontSize: 12,
  },
  footerText: {
    marginTop: 18,
    color: COLORS.muted,
    textAlign: "center",
    fontSize: 11,
  },
  choiceRow: {
    flexDirection: "row",
    gap: 8,
  },
  choice: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    padding: 11,
    alignItems: "center",
  },
  choiceSelected: {
    backgroundColor: COLORS.pale,
    borderColor: COLORS.blue,
  },
  choiceText: {
    color: COLORS.muted,
    fontSize: 13,
    textTransform: "capitalize",
  },
  choiceTextSelected: {
    color: COLORS.blue,
    fontWeight: "700",
  },
  questionChoice: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    paddingVertical: 4,
  },
  questionRadio: {
    width: 18,
    color: COLORS.blue,
  },
  questionText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
  },
  recoverySteps: {
    gap: 6,
    paddingVertical: 4,
  },
  recoveryStep: {
    color: COLORS.muted,
    fontSize: 11,
  },
  recoveryStepActive: {
    color: COLORS.blue,
    fontWeight: "800",
  },
  recoveryStepDone: {
    color: COLORS.green,
  },
  recoveryQuestion: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.blue,
    padding: 12,
    backgroundColor: COLORS.pale,
    color: COLORS.ink,
    fontSize: 13,
  },
  demoOtp: {
    backgroundColor: COLORS.pale,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  demoOtpText: {
    color: COLORS.blue,
    fontWeight: "800",
    fontSize: 15,
  },
  appHeader: {
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    zIndex: 5,
  },
  appHeaderDesktop: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    minHeight: 60,
  },
  desktopHeaderCopy: {
    gap: 2,
  },
  appBrandGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  appBrandMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.blue,
  },
  appBrandInitial: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "800",
  },
  appName: {
    color: COLORS.ink,
    fontSize: 19,
    fontWeight: "800",
  },
  appRole: {
    color: COLORS.muted,
    fontSize: 11,
    textTransform: "capitalize",
    marginTop: 2,
  },
  navBar: {
    height: 62,
    flexGrow: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  navItem: {
    height: 38,
    minWidth: 74,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#f2f6f9",
  },
  navItemActive: {
    backgroundColor: COLORS.blue,
  },
  navText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "700",
  },
  navTextActive: {
    color: COLORS.white,
  },
  content: {
    width: "100%",
    maxWidth: 1120,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingTop: 24,
    paddingBottom: 36,
  },
  pageHeading: {
    gap: 4,
    marginBottom: 22,
    paddingHorizontal: 2,
  },
  pageTitle: {
    color: COLORS.ink,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  dashboardGrid: {
    flexDirection: "column",
    gap: 16,
  },
  summaryCard: {
    minHeight: 190,
    justifyContent: "flex-start",
    borderWidth: 1,
    borderColor: "#e5edf5",
    borderRadius: 10,
    backgroundColor: COLORS.white,
    padding: 22,
    shadowColor: "#204369",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 1,
    alignItems: "flex-start",
  },
  summaryTitle: {
    marginBottom: 8,
    color: "#294661",
    fontSize: 15,
    fontWeight: "700",
  },
  summaryDescription: {
    color: "#8494a4",
    fontSize: 12,
    lineHeight: 18,
  },
  summaryLink: {
    marginTop: "auto",
    paddingTop: 17,
    color: "#3576ad",
    fontSize: 12,
    fontWeight: "700",
  },
  eyebrow: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  quickLinks: {
    gap: 8,
    marginTop: 4,
  },
  twoColumns: {
    flexDirection: "row",
    gap: 10,
  },
  bodyText: {
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
  },
  cardHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  status: {
    overflow: "hidden",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: COLORS.pale,
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  status_completed: {
    backgroundColor: "#eaf7ef",
    color: COLORS.green,
  },
  status_pending: {
    backgroundColor: "#fff6e5",
    color: "#b98220",
  },
  status_scheduled: {
    backgroundColor: "#eaf3fc",
    color: "#3478bd",
  },
  status_cancelled: {
    backgroundColor: "#fff1f1",
    color: COLORS.red,
  },
  status_declined: {
    backgroundColor: "#fff1f1",
    color: COLORS.red,
  },
  status_accepted: {
    backgroundColor: "#eaf7ef",
    color: COLORS.green,
  },
  actionRow: {
    gap: 8,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: "#dce8f1",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#f8fafc",
  },
  segmentedFilterChip: {
    borderWidth: 0,
    borderColor: "transparent",
    paddingHorizontal: 9,
    backgroundColor: "transparent",
  },
  filterChipActive: {
    borderColor: COLORS.white,
    backgroundColor: COLORS.white,
  },
  filterChipActiveDark: {
    borderColor: "#0c1729",
    backgroundColor: "#0c1729",
  },
  filterChipText: {
    color: "#405a72",
    fontSize: 13,
    fontWeight: "500",
    textTransform: "capitalize",
  },
  segmentedFilterChipText: {
    fontSize: 13,
  },
  filterChipTextActive: {
    color: "#0f172a",
  },
  filterChipTextActiveDark: {
    color: COLORS.white,
  },
  listRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 10,
  },
  compactActions: {
    flexDirection: "row",
    gap: 14,
  },
  dangerText: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: "700",
  },
  sectionTitle: {
    color: COLORS.ink,
    fontSize: 16,
    fontWeight: "800",
    marginHorizontal: 2,
    marginBottom: 10,
  },
  feedbackCard: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
    gap: 10,
  },
  ratingRow: {
    flexDirection: "row",
    gap: 8,
  },
  ratingStar: {
    color: "#cbd5e1",
    fontSize: 28,
  },
  ratingStarActive: {
    color: "#f59e0b",
  },
  ratingDisplay: {
    color: "#f59e0b",
    fontSize: 16,
    fontWeight: "800",
  },
  subjectList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  subjectChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: COLORS.pale,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  subjectChipText: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: "700",
  },
  mobileHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  brandImage: {
    width: 23,
    height: 23,
  },
  brandWordmark: {
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerIconButton: {
    width: 38,
    height: 38,
    flexShrink: 0,
    borderWidth: 1,
    borderColor: "#e1e9f0",
    borderRadius: 999,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
  },
  headerIconText: {
    color: "#0f172a",
    fontSize: 19,
    lineHeight: 23,
  },
  accountDropdown: {
    position: "relative",
    zIndex: 20,
  },
  accountTrigger: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 3,
    paddingLeft: 4,
    paddingRight: 9,
    borderWidth: 1,
    borderColor: "#e1e9f0",
    borderRadius: 999,
    backgroundColor: COLORS.white,
  },
  accountAvatar: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0c1729",
  },
  accountAvatarText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },
  accountChevron: {
    color: "#64748b",
    fontSize: 15,
    lineHeight: 18,
  },
  accountMenu: {
    position: "absolute",
    top: 46,
    right: 0,
    width: 232,
    padding: 6,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    backgroundColor: COLORS.white,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  accountMenuHeader: {
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    marginBottom: 5,
  },
  accountMenuName: {
    color: "#0f172a",
    fontSize: 13,
    fontWeight: "700",
  },
  accountMenuEmail: {
    color: COLORS.muted,
    fontSize: 11,
  },
  accountMenuRole: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: COLORS.pale,
    color: COLORS.blue,
    fontSize: 10,
    textTransform: "capitalize",
  },
  accountMenuItem: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
  },
  accountMenuItemText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "600",
  },
  accountMenuDanger: {
    color: "#dc2626",
    fontSize: 12,
    fontWeight: "600",
  },
  drawerRoot: {
    flex: 1,
    flexDirection: "row",
  },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.38)",
  },
  drawerPanel: {
    width: "72%",
    maxWidth: 260,
    height: "100%",
    paddingHorizontal: 12,
    paddingTop: 16,
    backgroundColor: COLORS.white,
    shadowColor: "#0f172a",
    shadowOffset: { width: 8, height: 0 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 12,
  },
  drawerHeader: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 6,
    marginBottom: 20,
  },
  drawerBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  drawerLogo: {
    width: 23,
    height: 23,
  },
  drawerBrandText: {
    color: COLORS.blue,
    fontSize: 16,
    fontWeight: "800",
  },
  drawerCloseButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e1e9f0",
    borderRadius: 999,
    backgroundColor: COLORS.white,
  },
  drawerCloseText: {
    color: "#475569",
    fontSize: 23,
    lineHeight: 26,
  },
  drawerNav: {
    gap: 4,
  },
  drawerNavItem: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    borderRadius: 9,
  },
  drawerNavItemActive: {
    backgroundColor: "#eef4f8",
  },
  drawerNavIcon: {
    width: 17,
    color: "#475569",
    fontSize: 16,
    textAlign: "center",
  },
  drawerNavIconActive: {
    color: "#0f172a",
  },
  drawerNavText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "500",
  },
  drawerNavTextActive: {
    color: "#0f172a",
    fontWeight: "600",
  },
  summaryIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
    borderRadius: 9,
    backgroundColor: "#eaf3fb",
  },
  summaryIconText: {
    color: "#245b91",
    fontSize: 19,
    fontWeight: "600",
  },
  overviewBanner: {
    gap: 14,
    padding: 22,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 16,
    backgroundColor: COLORS.white,
  },
  overviewBannerWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  overviewBannerCopy: {
    flex: 1,
    gap: 5,
  },
  overviewBannerTitle: {
    color: "#0f172a",
    fontSize: 17,
    fontWeight: "700",
  },
  finderCard: {
    gap: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.white,
  },
  finderPresets: {
    gap: 12,
    paddingTop: 12,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: "#eef2f6",
  },
  presetGroup: {
    gap: 7,
  },
  presetLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "600",
  },
  tutorHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tutorHeadingCopy: {
    flex: 1,
    gap: 4,
  },
  tutorAvatar: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: COLORS.pale,
  },
  tutorAvatarText: {
    color: COLORS.blue,
    fontSize: 16,
    fontWeight: "700",
  },
  subjectBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: COLORS.pale,
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: "600",
  },
  sectionStack: {
    gap: 14,
  },
  scheduleStack: {
    gap: 0,
  },
  scheduleTabs: {
    flexDirection: "row",
    gap: 3,
    padding: 4,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: "#eff4f8",
  },
  scheduleTab: {
    minHeight: 38,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 5,
    borderRadius: 9,
  },
  scheduleTabActive: {
    backgroundColor: COLORS.white,
    shadowColor: "#24496c",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  scheduleTabText: {
    color: "#647d94",
    fontSize: 12,
    fontWeight: "600",
  },
  scheduleTabTextActive: {
    color: COLORS.ink,
  },
  scheduleTabCount: {
    color: "#647d94",
    fontSize: 10,
    fontWeight: "600",
  },
  scheduleTabCountActive: {
    color: COLORS.blue,
  },
  bookedSessionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bookedSessionCopy: {
    flex: 1,
    gap: 3,
  },
  bookedStatus: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#eaf7ef",
    color: COLORS.green,
    fontSize: 11,
    fontWeight: "700",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  requestStatCard: {
    flexGrow: 1,
    flexBasis: "46%",
    minWidth: 0,
    minHeight: 112,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    shadowColor: "#24496c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  statTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  statLabel: {
    flex: 1,
    color: "#647d94",
    fontSize: 13,
    fontWeight: "600",
  },
  statIcon: {
    width: 30,
    height: 30,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  statIcon_blue: { backgroundColor: "#eaf3ff" },
  statIcon_amber: { backgroundColor: "#fff5e3" },
  statIcon_green: { backgroundColor: "#e7f7f0" },
  statIcon_red: { backgroundColor: "#fff0f0" },
  statIcon_purple: { backgroundColor: "#f1edfc" },
  statIconText: {
    fontSize: 14,
    fontWeight: "700",
  },
  statIconText_blue: { color: "#2864a8" },
  statIconText_amber: { color: "#bd8424" },
  statIconText_green: { color: "#278354" },
  statIconText_red: { color: "#c45b5b" },
  statIconText_purple: { color: "#7765b5" },
  statValue: {
    marginTop: 7,
    color: COLORS.ink,
    fontSize: 25,
    fontWeight: "700",
    lineHeight: 30,
  },
  statCaption: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  requestToolbar: {
    gap: 10,
  },
  segmentedFilters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 3,
    padding: 4,
    borderRadius: 24,
    backgroundColor: "#eff4f8",
  },
  filterChipContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  filterCount: {
    minWidth: 19,
    paddingHorizontal: 6,
    paddingVertical: 2,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "#e2e8f0",
    color: "#64748b",
    fontSize: 11,
    textAlign: "center",
  },
  filterCountActive: {
    backgroundColor: "#eaf3ff",
    color: "#1d4ed8",
  },
  requestCard: {
    gap: 13,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    shadowColor: "#24496c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 1,
  },
  requestCardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  requestSubjectGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  requestAvatar: {
    width: 40,
    height: 40,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: COLORS.pale,
  },
  requestAvatarText: {
    color: COLORS.blue,
    fontSize: 15,
    fontWeight: "700",
  },
  requestSubjectCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  requestTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  metaChip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#e8eef5",
    borderRadius: 8,
    backgroundColor: "#f8fafc",
  },
  metaChipText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "500",
  },
  emptyState: {
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#dce6ef",
    borderRadius: 12,
    backgroundColor: "#fbfcfe",
  },
  emptyIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 3,
    borderRadius: 999,
    backgroundColor: COLORS.pale,
  },
  emptyIconGlyph: {
    color: COLORS.blue,
    fontSize: 20,
  },
  emptyTitle: {
    color: "#294661",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  sessionStatCard: {
    flexGrow: 1,
    flexBasis: "46%",
    minWidth: 0,
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    shadowColor: "#24496c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  sessionStatNumber: {
    width: 34,
    height: 34,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  sessionStatNumberText: {
    fontSize: 10,
    fontWeight: "700",
  },
  sessionStatCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  sessionStatValue: {
    color: COLORS.ink,
    fontSize: 22,
    fontWeight: "700",
    lineHeight: 25,
  },
  sessionsPanel: {
    gap: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.white,
  },
  sessionsControls: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  sortButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.white,
  },
  sortButtonText: {
    color: "#334155",
    fontSize: 11,
  },
  viewToggle: {
    flexDirection: "row",
    gap: 2,
    padding: 3,
    borderRadius: 9,
    backgroundColor: "#eff4f8",
  },
  viewToggleButton: {
    minHeight: 28,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderRadius: 7,
  },
  viewToggleButtonActive: {
    backgroundColor: COLORS.white,
  },
  viewToggleText: {
    color: "#475569",
    fontSize: 10,
    fontWeight: "600",
  },
  viewToggleTextActive: {
    color: "#0f172a",
  },
  sessionCard: {
    gap: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
  sessionCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sessionId: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  sessionTitle: {
    color: "#0f172a",
    fontSize: 15,
    fontWeight: "700",
  },
  sessionTable: {
    minWidth: 620,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: "hidden",
  },
  sessionTableRow: {
    flexDirection: "row",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#eef2f6",
  },
  sessionTableHeader: {
    backgroundColor: "#f8fafc",
  },
  sessionTableHeaderText: {
    color: "#64748b",
    fontWeight: "700",
  },
  sessionTableCell: {
    width: 120,
    paddingHorizontal: 10,
    color: "#334155",
    fontSize: 11,
  },
  feedbackPanel: {
    gap: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    backgroundColor: COLORS.white,
  },
  feedbackHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
  },
  feedbackHeadingCopy: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  pendingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#d8e8f8",
    borderRadius: 999,
    backgroundColor: "#eaf3ff",
  },
  pendingBadgeText: {
    color: "#0876bd",
    fontSize: 10,
    fontWeight: "600",
  },
  feedbackEmpty: {
    minHeight: 200,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#dce6ef",
    borderRadius: 12,
    backgroundColor: "#fbfcfe",
  },
  emptyCircle: {
    width: 42,
    height: 42,
    marginBottom: 8,
    borderRadius: 999,
    backgroundColor: COLORS.pale,
  },
  feedbackSessionCard: {
    gap: 13,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
  feedbackSessionHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  feedbackLabel: {
    marginBottom: 4,
    color: COLORS.blue,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  feedbackStatus: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: "#fff7e8",
    color: "#a87527",
    fontSize: 9,
    fontWeight: "600",
  },
  feedbackField: {
    gap: 7,
  },
  errorBanner: {
    color: COLORS.red,
    backgroundColor: "#fff1f1",
    borderColor: "#f1cccc",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 12,
  },
  noticeBanner: {
    color: COLORS.green,
    backgroundColor: "#edf8f1",
    borderColor: "#cfe8d8",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 12,
  },
});

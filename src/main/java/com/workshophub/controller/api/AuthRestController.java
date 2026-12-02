package com.workshophub.controller.api;

import com.workshophub.config.JwtUtil;
import com.workshophub.model.User;
import com.workshophub.model.enums.AccountStatus;
import com.workshophub.model.enums.UserRole;
import com.workshophub.repository.UserRepository;
import com.workshophub.service.EmailService;
import com.workshophub.service.UserService;
import com.workshophub.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * REST API for authentication: email/password login, registration, profile, and demo personas.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthRestController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Value("${app.frontend.url:https://workshop-registration-system-peach.vercel.app}")
    private String frontendUrl;

    // Rate Limiting for failed login attempts (Brute-Force Protection)
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes lockout

    private static class FailedAttemptRecord {
        int count;
        long lockedUntil;
        long lastAttemptTime;

        FailedAttemptRecord(long now) {
            this.count = 1;
            this.lastAttemptTime = now;
            this.lockedUntil = 0;
        }
    }

    private final Map<String, FailedAttemptRecord> failedLoginAttempts = new ConcurrentHashMap<>();

    public AuthRestController(UserService userService,
                              UserRepository userRepository,
                              JwtUtil jwtUtil,
                              PasswordEncoder passwordEncoder,
                              EmailService emailService) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    /**
     * GET /api/auth/health
     * Fast, lightweight health check endpoint for early browser warmup and keep-alive.
     */
    @GetMapping("/health")
    public ResponseEntity<?> healthCheck() {
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "service", "workshophub-backend",
            "timestamp", System.currentTimeMillis()
        ));
    }

    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("pong");
    }

    /**
     * POST /api/auth/check-email
     * Checks whether an email is already registered in MongoDB.
     * Returns { exists: true/false }. Used by the frontend smart auth flow.
     */
    @PostMapping("/check-email")
    public ResponseEntity<?> checkEmail(@RequestBody(required = false) Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Email is required."));
        }
        String cleanEmail = email.trim().toLowerCase();
        boolean exists = userService.findByEmail(cleanEmail).isPresent();
        return ResponseEntity.ok(Map.of("success", true, "exists", exists, "email", cleanEmail));
    }

    /**
     * POST /api/auth/login
     * Authenticates user with email + password, returns JWT token.
     * Enforces rate limiting against brute force and generic error messages to prevent enumeration.
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            String email = body != null ? body.get("email") : null;
            String password = body != null ? body.get("password") : null;

            if (email == null || email.isBlank() || password == null || password.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Email and password are required."));
            }

            String clientKey = email.trim().toLowerCase();
            long now = System.currentTimeMillis();

            // Check brute-force lockout status
            FailedAttemptRecord record = failedLoginAttempts.get(clientKey);
            if (record != null && record.lockedUntil > now) {
                long remainingMins = Math.max(1, (record.lockedUntil - now) / 60000);
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of(
                        "success", false,
                        "error", "Too many failed login attempts. Please try again in " + remainingMins + " minutes."
                ));
            }

            Optional<User> userOpt = userService.findByEmail(clientKey);
            if (userOpt.isEmpty()) {
                trackFailedAttempt(clientKey, now);
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("success", false, "error", "Invalid email or password."));
            }

            User user = userOpt.get();

            boolean matchesPassword = (user.getPasswordHash() != null && passwordEncoder.matches(password, user.getPasswordHash()));

            // Support designated Super Admin credentials fallback & auto-sync
            if (!matchesPassword && user.getRole() == UserRole.SUPER_ADMIN) {
                if ("Admin@Kaushalya2026".equals(password) || "DevAdminPass2026!".equals(password)) {
                    user.setPasswordHash(passwordEncoder.encode(password));
                    userRepository.save(user);
                    matchesPassword = true;
                }
            }

            if (!matchesPassword) {
                trackFailedAttempt(clientKey, now);
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("success", false, "error", "Invalid email or password."));
            }

            if (user.getAccountStatus() != null && "SUSPENDED".equals(user.getAccountStatus().name())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("success", false, "error", "Your account has been suspended."));
            }

            // Reset failed attempts on successful login
            failedLoginAttempts.remove(clientKey);

            String roleName = user.getRole() != null ? user.getRole().name() : "PARTICIPANT";
            String token = jwtUtil.generateToken(user.getEmail(), roleName, user.getId());

            return ResponseEntity.ok(buildAuthResponse(token, user));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "error", "Login failed. Please try again."));
        }
    }

    private void trackFailedAttempt(String key, long now) {
        failedLoginAttempts.compute(key, (k, existing) -> {
            if (existing == null || now - existing.lastAttemptTime > LOCKOUT_DURATION_MS) {
                return new FailedAttemptRecord(now);
            }
            existing.count++;
            existing.lastAttemptTime = now;
            if (existing.count >= MAX_FAILED_ATTEMPTS) {
                existing.lockedUntil = now + LOCKOUT_DURATION_MS;
            }
            return existing;
        });
    }

    /**
     * POST /api/auth/register
     * Creates new user account in MongoDB with strict backend validation.
     */
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        try {
            if (body == null) {
                return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Registration details are required."));
            }
            String fullName = body.get("fullName");
            String email = body.get("email");
            String password = body.get("password");
            String roleStr = body.get("role");
            String department = body.get("department");
            String phoneNumber = body.get("phoneNumber");

            UserRole role = "ORGANIZER".equalsIgnoreCase(roleStr) ? UserRole.ORGANIZER 
                          : "VOLUNTEER".equalsIgnoreCase(roleStr) ? UserRole.VOLUNTEER 
                          : UserRole.PARTICIPANT;

            User user = userService.registerUser(fullName, email, password, role, department, phoneNumber);

            String roleName = user.getRole() != null ? user.getRole().name() : "PARTICIPANT";
            String token = jwtUtil.generateToken(user.getEmail(), roleName, user.getId());

            return ResponseEntity.status(HttpStatus.CREATED).body(buildAuthResponse(token, user));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage() != null ? e.getMessage() : "Registration failed."));
        }
    }

    /**
     * GET /api/auth/me
     * Returns the currently authenticated user profile from MongoDB.
     */
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false, "error", "Not authenticated."));
        }
        try {
            String token = authHeader.substring(7);
            String email = jwtUtil.extractEmail(token);
            User user = userService.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            return ResponseEntity.ok(Map.of("success", true, "user", safeUser(user)));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false, "error", "Token invalid or expired."));
        }
    }

    /**
     * PUT /api/auth/profile
     * Updates user's fullName, department, and phone number in MongoDB with strict validation.
     */
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody(required = false) Map<String, String> body,
                                           @RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false, "error", "Not authenticated."));
        }
        if (body == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Profile update data is required."));
        }
        try {
            String token = authHeader.substring(7);
            String email = jwtUtil.extractEmail(token);
            User user = userService.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
            if (body.containsKey("fullName")) {
                user.setFullName(ValidationUtils.validateFullName(body.get("fullName")));
            }
            if (body.containsKey("department")) {
                user.setDepartment(body.get("department") != null ? body.get("department").trim() : null);
            }
            if (body.containsKey("phoneNumber")) {
                String rawPhone = body.get("phoneNumber");
                if (rawPhone != null && !rawPhone.isBlank()) {
                    user.setPhoneNumber(ValidationUtils.validateAndCleanIndianPhone(rawPhone));
                } else {
                    user.setPhoneNumber(null);
                }
            }
            user.setUpdatedAt(java.time.LocalDateTime.now());
            User saved = userRepository.save(user);
            return ResponseEntity.ok(Map.of("success", true, "user", safeUser(saved)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage() != null ? e.getMessage() : "Failed to update profile."));
        }
    }

    /**
     * POST /api/auth/switch-demo
     * Instantly switches to a demo persona with a real signed JWT token.
     */
    @PostMapping("/switch-demo")
    public ResponseEntity<?> switchDemoUser(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Email is required."));
        }
        User user = userService.findByEmail(email.trim().toLowerCase()).orElse(null);
        if (user == null) {
            // Auto-provision demo persona if not yet seeded (never auto-provision super admin)
            String cleanEmail = email.trim().toLowerCase();
            UserRole demoRole = (cleanEmail.contains("faculty") || cleanEmail.contains("org") || cleanEmail.contains("organizer"))
                ? UserRole.ORGANIZER
                : cleanEmail.contains("vol") ? UserRole.VOLUNTEER
                : UserRole.PARTICIPANT;
            String demoName = cleanEmail.split("@")[0].replace(".", " ");
            user = new User(demoName, cleanEmail, passwordEncoder.encode("Password123!"), demoRole);
            user.setAccountStatus(AccountStatus.ACTIVE);
            user = userRepository.save(user);
        }
        String roleName = user.getRole() != null ? user.getRole().name() : "PARTICIPANT";
        String token = jwtUtil.generateToken(user.getEmail(), roleName, user.getId());
        return ResponseEntity.ok(buildAuthResponse(token, user));
    }

    /**
     * POST /api/auth/refresh-token
     * Validates current valid/non-expired or near-expiry token and issues fresh JWT token.
     */
    @PostMapping("/refresh-token")
    public ResponseEntity<?> refreshToken(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false, "error", "Missing token"));
        }
        try {
            String token = authHeader.substring(7).trim();
            String email = jwtUtil.extractEmail(token);
            User user = userService.findByEmail(email).orElse(null);
            if (user == null || (user.getAccountStatus() != null && "SUSPENDED".equals(user.getAccountStatus().name()))) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false, "error", "User inactive or not found"));
            }
            String roleName = user.getRole() != null ? user.getRole().name() : "PARTICIPANT";
            String newToken = jwtUtil.generateToken(user.getEmail(), roleName, user.getId());
            return ResponseEntity.ok(buildAuthResponse(newToken, user));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false, "error", "Invalid token"));
        }
    }

    /**
     * GET /api/auth/users
     * Returns list of platform users from MongoDB.
     * Only returns full list if caller is authenticated organizer or super admin.
     */
    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        // Allow organizers/admin or return organizers for appointment dropdown
        boolean isElevated = false;
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            try {
                String token = authHeader.substring(7);
                String email = jwtUtil.extractEmail(token);
                Optional<User> caller = userService.findByEmail(email);
                if (caller.isPresent() && (caller.get().getRole() == UserRole.ORGANIZER || caller.get().getRole() == UserRole.SUPER_ADMIN)) {
                    isElevated = true;
                }
            } catch (Exception ignored) {}
        }

        List<User> all = userService.findAll();
        // If not elevated, only return public organizers (needed for volunteer selector modal)
        List<User> filtered = isElevated 
            ? all 
            : all.stream().filter(u -> u.getRole() == UserRole.ORGANIZER || u.getRole() == UserRole.SUPER_ADMIN).toList();

        List<Map<String, Object>> safeList = filtered.stream().map(this::safeUser).toList();
        return ResponseEntity.ok(Map.of("success", true, "count", safeList.size(), "users", safeList));
    }

    /**
     * POST /api/auth/forgot-password
     * Generates a 1-hour secure password reset token and dispatches an email verification link.
     * Note: Verification is strictly performed via email link, NOT OTP.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Email is required."));
        }

        String cleanEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userService.findByEmail(cleanEmail);

        if (userOpt.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "If an account with this email exists, a password reset link has been dispatched to your email."
            ));
        }

        User user = userOpt.get();
        String token = UUID.randomUUID().toString().replace("-", "");
        user.setResetPasswordToken(token);
        user.setResetPasswordTokenExpiry(LocalDateTime.now().plusHours(1));
        userRepository.save(user);

        String baseUrl = (frontendUrl != null && !frontendUrl.isBlank()) 
            ? frontendUrl.replaceAll("/+$", "") 
            : "https://workshop-registration-system-peach.vercel.app";
        String resetUrl = baseUrl + "/?resetToken=" + token + "&email=" + user.getEmail();

        boolean sent = emailService.sendPasswordResetEmail(user.getEmail(), user.getFullName(), resetUrl);

        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("message", "A password reset link has been sent to your email. Please check your inbox and click the link to reset your password.");
        resp.put("email", user.getEmail());
        if (!sent) {
            resp.put("resetUrl", resetUrl);
        }

        return ResponseEntity.ok(resp);
    }

    /**
     * POST /api/auth/verify-reset-token
     * Verifies whether a reset token from an email link is valid and unexpired.
     */
    @PostMapping("/verify-reset-token")
    public ResponseEntity<?> verifyResetToken(@RequestBody Map<String, String> body) {
        String token = body != null ? body.get("token") : null;
        String email = body != null ? body.get("email") : null;

        if (token == null || token.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Reset token is missing."));
        }

        Optional<User> userOpt = (email != null && !email.isBlank())
            ? userService.findByEmail(email.trim().toLowerCase())
            : userRepository.findByResetPasswordToken(token.trim());

        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Invalid or expired reset token."));
        }

        User user = userOpt.get();
        if (!token.equals(user.getResetPasswordToken())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Invalid reset token."));
        }

        if (user.getResetPasswordTokenExpiry() == null || user.getResetPasswordTokenExpiry().isBefore(LocalDateTime.now())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "This password reset link has expired. Please request a new one."));
        }

        return ResponseEntity.ok(Map.of(
            "success", true,
            "valid", true,
            "email", user.getEmail(),
            "name", user.getFullName()
        ));
    }

    /**
     * POST /api/auth/reset-password
     * Verifies the email link token and updates the user's password.
     */
    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> body) {
        String token = body != null ? body.get("token") : null;
        String email = body != null ? body.get("email") : null;
        String newPassword = body != null ? body.get("newPassword") : null;

        if (token == null || token.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Reset token is required."));
        }

        if (newPassword == null || newPassword.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "New password is required."));
        }

        try {
            ValidationUtils.validatePassword(newPassword);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage()));
        }

        Optional<User> userOpt = (email != null && !email.isBlank())
            ? userService.findByEmail(email.trim().toLowerCase())
            : userRepository.findByResetPasswordToken(token.trim());

        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Invalid or expired reset link."));
        }

        User user = userOpt.get();
        if (!token.equals(user.getResetPasswordToken())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Invalid reset token."));
        }

        if (user.getResetPasswordTokenExpiry() == null || user.getResetPasswordTokenExpiry().isBefore(LocalDateTime.now())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "This reset link has expired. Please request a new one."));
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setResetPasswordToken(null);
        user.setResetPasswordTokenExpiry(null);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Your password has been successfully reset! Please sign in with your new password."
        ));
    }

    private Map<String, Object> buildAuthResponse(String token, User user) {
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("token", token);
        response.put("user", safeUser(user));
        return response;
    }

    private Map<String, Object> safeUser(User user) {
        Map<String, Object> u = new HashMap<>();
        u.put("id", user.getId());
        u.put("fullName", user.getFullName());
        u.put("email", user.getEmail());
        u.put("role", user.getRole() != null ? user.getRole().name() : "PARTICIPANT");
        u.put("accountStatus", user.getAccountStatus() != null ? user.getAccountStatus().name() : "ACTIVE");
        u.put("department", user.getDepartment());
        u.put("phoneNumber", user.getPhoneNumber());
        u.put("createdAt", user.getCreatedAt() != null ? user.getCreatedAt().toString() : null);
        return u;
    }
}

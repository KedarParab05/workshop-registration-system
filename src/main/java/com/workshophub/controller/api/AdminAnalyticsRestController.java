package com.workshophub.controller.api;

import com.workshophub.config.JwtUtil;
import com.workshophub.model.AuditLog;
import com.workshophub.model.User;
import com.workshophub.model.enums.RegistrationStatus;
import com.workshophub.model.enums.UserRole;
import com.workshophub.model.enums.WorkshopStatus;
import com.workshophub.repository.AuditLogRepository;
import com.workshophub.repository.RegistrationRepository;
import com.workshophub.repository.UserRepository;
import com.workshophub.repository.WorkshopRepository;
import com.workshophub.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * RESTful Web Service Controller delivering platform KPI metrics, governance, and audit trail.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminAnalyticsRestController {

    private final UserRepository userRepository;
    private final WorkshopRepository workshopRepository;
    private final RegistrationRepository registrationRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserService userService;
    private final JwtUtil jwtUtil;

    public AdminAnalyticsRestController(UserRepository userRepository,
                                        WorkshopRepository workshopRepository,
                                        RegistrationRepository registrationRepository,
                                        AuditLogRepository auditLogRepository,
                                        UserService userService,
                                        JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.workshopRepository = workshopRepository;
        this.registrationRepository = registrationRepository;
        this.auditLogRepository = auditLogRepository;
        this.userService = userService;
        this.jwtUtil = jwtUtil;
    }

    /**
     * GET /api/admin/analytics
     * Returns platform-wide KPI counts using fast count queries instead of loading full collections.
     */
    @GetMapping("/analytics")
    public ResponseEntity<Map<String, Object>> getPlatformAnalytics() {
        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalUsers", userRepository.count());
        metrics.put("totalParticipants", userRepository.countByRole(UserRole.PARTICIPANT));
        metrics.put("totalOrganizers", userRepository.countByRole(UserRole.ORGANIZER));
        metrics.put("totalSuperAdmins", userRepository.countByRole(UserRole.SUPER_ADMIN));
        metrics.put("totalWorkshops", workshopRepository.count());
        metrics.put("activePublishedWorkshops", workshopRepository.countByStatus(WorkshopStatus.PUBLISHED));
        metrics.put("totalRegistrations", registrationRepository.count());
        metrics.put("activeConfirmedBookings", registrationRepository.countByStatus(RegistrationStatus.CONFIRMED));

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("timestamp", System.currentTimeMillis());
        response.put("analytics", metrics);

        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/admin/audit-logs
     * Returns the latest audit logs from MongoDB.
     */
    @GetMapping("/audit-logs")
    public ResponseEntity<?> getAuditLogs(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            Principal principal) {
        User caller = resolveCaller(authHeader, principal);
        if (caller == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "error", "Authentication required."));
        }
        if (caller.getRole() != UserRole.SUPER_ADMIN && caller.getRole() != UserRole.ORGANIZER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "error", "Organizer or Super Admin access required."));
        }
        List<AuditLog> logs = auditLogRepository.findTop20ByOrderByCreatedAtDesc();
        return ResponseEntity.ok(Map.of(
                "success", true,
                "count", logs.size(),
                "auditLogs", logs
        ));
    }

    /**
     * PUT /api/admin/users/{id}/toggle-status
     * Suspends or activates a user account (Super Admin only).
     */
    @PutMapping("/users/{id}/toggle-status")
    public ResponseEntity<?> toggleUserStatus(@PathVariable("id") String userId,
                                              @RequestHeader(value = "Authorization", required = false) String authHeader,
                                              Principal principal) {
        User admin = resolveCaller(authHeader, principal);
        if (admin == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "error", "Authentication required."));
        }
        if (admin.getRole() != UserRole.SUPER_ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "error", "Only super administrators can alter account status."));
        }
        User updated = userService.toggleAccountStatus(userId, admin);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "User account status changed to " + updated.getAccountStatus(),
                "accountStatus", updated.getAccountStatus().name()
        ));
    }

    /**
     * PUT /api/admin/users/{id}/change-role
     * Updates a user's role (Super Admin only).
     */
    @PutMapping("/users/{id}/change-role")
    public ResponseEntity<?> changeUserRole(@PathVariable("id") String userId,
                                            @RequestBody(required = false) Map<String, String> body,
                                            @RequestHeader(value = "Authorization", required = false) String authHeader,
                                            Principal principal) {
        User admin = resolveCaller(authHeader, principal);
        if (admin == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "error", "Authentication required."));
        }
        if (admin.getRole() != UserRole.SUPER_ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "error", "Only super administrators can modify roles."));
        }
        String roleStr = body != null ? body.get("role") : null;
        if (roleStr == null || roleStr.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Target role is required."));
        }
        UserRole role;
        try {
            role = UserRole.valueOf(roleStr.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Invalid role: " + roleStr));
        }
        User updated = userService.changeUserRole(userId, role, admin);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "User role changed to " + updated.getRole(),
                "role", updated.getRole().name()
        ));
    }

    private User resolveCaller(String authHeader, Principal principal) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            try {
                String token = authHeader.substring(7).trim();
                String email = jwtUtil.extractEmail(token);
                User user = userService.findByEmail(email).orElse(null);
                if (user != null) return user;
            } catch (Exception ignored) {}
        }
        if (principal != null && principal.getName() != null) {
            return userService.findByEmail(principal.getName()).orElse(null);
        }
        return null;
    }
}

package com.workshophub.controller.api;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Lightweight health and readiness endpoints for Render health checks and frontend cold-start detection.
 */
@RestController
@RequestMapping("/api")
public class HealthRestController {

    private final MongoTemplate mongoTemplate;

    public HealthRestController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        long start = System.currentTimeMillis();
        try {
            mongoTemplate.executeCommand(new Document("ping", 1));
            long dbLatencyMs = System.currentTimeMillis() - start;
            return ResponseEntity.ok(Map.of(
                    "status", "UP",
                    "database", "CONNECTED",
                    "dbLatencyMs", dbLatencyMs,
                    "timestamp", System.currentTimeMillis()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                    "status", "DEGRADED",
                    "database", "DISCONNECTED",
                    "error", e.getMessage() != null ? e.getMessage() : "MongoDB ping failed",
                    "timestamp", System.currentTimeMillis()
            ));
        }
    }
}

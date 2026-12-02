package com.workshophub.config;

import org.springframework.boot.autoconfigure.mongo.MongoClientSettingsBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.TimeUnit;

/**
 * MongoDB Atlas connection pooling and timeout tuning for Render cloud deployment.
 * Prevents connection leaks, stale sockets, and indefinite hangs on transient network issues.
 */
@Configuration
public class MongoConfig {

    @Bean
    public MongoClientSettingsBuilderCustomizer mongoClientCustomizer() {
        return builder -> builder
                .applyToConnectionPoolSettings(pool -> pool
                        .maxSize(20)
                        .minSize(2)
                        .maxConnectionIdleTime(60, TimeUnit.SECONDS)
                        .maxWaitTime(10, TimeUnit.SECONDS))
                .applyToSocketSettings(socket -> socket
                        .connectTimeout(10, TimeUnit.SECONDS)
                        .readTimeout(15, TimeUnit.SECONDS))
                .applyToClusterSettings(cluster -> cluster
                        .serverSelectionTimeout(10, TimeUnit.SECONDS));
    }
}

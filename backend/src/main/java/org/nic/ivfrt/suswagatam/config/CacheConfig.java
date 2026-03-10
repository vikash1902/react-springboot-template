package org.nic.ivfrt.suswagatam.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * In-process Caffeine cache for @Cacheable annotations.
 * Redis is used ONLY for distributed state (mfaTokens, rate limiting).
 *
 * Using Caffeine avoids all Redis serialization issues with Java records,
 * and is faster for single-instance deployments. For multi-instance, swap
 * this out for Redis + proper type-safe serialization.
 */
@EnableCaching
@Configuration
public class CacheConfig {

    @Bean
    @Primary
    public CacheManager caffeineCacheManager() {
        SimpleCacheManager cacheManager = new SimpleCacheManager();
        cacheManager.setCaches(List.of(
                // Individual user responses — 5 min TTL, max 500 entries
                caffeine("user", 5, TimeUnit.MINUTES, 500),
                // User list pages — 30s TTL (refreshed on mutations via @CacheEvict)
                caffeine("users", 30, TimeUnit.SECONDS, 50),
                // Dashboard stats — 2 min TTL
                caffeine("dashboard", 2, TimeUnit.MINUTES, 10)
        ));
        return cacheManager;
    }

    private CaffeineCache caffeine(String name, long duration, TimeUnit unit, long maxSize) {
        return new CaffeineCache(name,
                Caffeine.newBuilder()
                        .expireAfterWrite(duration, unit)
                        .maximumSize(maxSize)
                        .recordStats()
                        .build());
    }
}

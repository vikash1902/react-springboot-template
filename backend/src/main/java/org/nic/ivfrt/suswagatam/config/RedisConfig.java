package org.nic.ivfrt.suswagatam.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.StringRedisSerializer;

/**
 * Redis is used ONLY for distributed state:
 *   - MFA pending tokens (mfa:pending:{uuid} → userId)
 *   - Login rate-limit counters (login:attempts:{ip})
 *   - MFA attempt counters (mfa:attempts:{userId})
 *
 * All values stored are plain Strings (UUIDs, counts).
 * Spring @Cacheable uses Caffeine (see CacheConfig) — no Redis serialization complexity.
 */
@Configuration
public class RedisConfig {

    @Bean
    public RedisTemplate<String, String> redisTemplate(RedisConnectionFactory factory) {
        RedisTemplate<String, String> template = new RedisTemplate<>();
        template.setConnectionFactory(factory);
        // Store everything as plain UTF-8 strings — no JSON serialization needed
        StringRedisSerializer str = new StringRedisSerializer();
        template.setKeySerializer(str);
        template.setValueSerializer(str);
        template.setHashKeySerializer(str);
        template.setHashValueSerializer(str);
        template.afterPropertiesSet();
        return template;
    }
}

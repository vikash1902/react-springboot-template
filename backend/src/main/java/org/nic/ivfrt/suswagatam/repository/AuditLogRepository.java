package org.nic.ivfrt.suswagatam.repository;

import org.nic.ivfrt.suswagatam.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    /**
     * Paginated audit log with optional filters using manual pagination.
     * Uses native SQL with OFFSET/LIMIT to properly handle null dates in PostgreSQL.
     */
    @Query(nativeQuery = true, value = """
            SELECT a.* FROM audit_logs a
            WHERE (:eventType IS NULL OR :eventType = '' OR a.event_type = :eventType)
            AND   (:actorId   IS NULL OR a.actor_id = CAST(:actorId AS UUID))
            AND   (:entityId  IS NULL OR :entityId = '' OR a.entity_id = :entityId)
            AND   (CAST(:from AS TIMESTAMP WITH TIME ZONE) IS NULL OR a.created_at >= CAST(:from AS TIMESTAMP WITH TIME ZONE))
            AND   (CAST(:to AS TIMESTAMP WITH TIME ZONE) IS NULL OR a.created_at <= CAST(:to AS TIMESTAMP WITH TIME ZONE))
            ORDER BY a.created_at DESC
            OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
            """)
    List<AuditLog> findAllWithFilters(
            @Param("eventType") String eventType,
            @Param("actorId")   UUID actorId,
            @Param("entityId")  String entityId,
            @Param("from")      Instant from,
            @Param("to")        Instant to,
            @Param("offset")    long offset,
            @Param("limit")     int limit);

    @Query(nativeQuery = true, value = """
            SELECT COUNT(*) FROM audit_logs a
            WHERE (:eventType IS NULL OR :eventType = '' OR a.event_type = :eventType)
            AND   (:actorId   IS NULL OR a.actor_id = CAST(:actorId AS UUID))
            AND   (:entityId  IS NULL OR :entityId = '' OR a.entity_id = :entityId)
            AND   (CAST(:from AS TIMESTAMP WITH TIME ZONE) IS NULL OR a.created_at >= CAST(:from AS TIMESTAMP WITH TIME ZONE))
            AND   (CAST(:to AS TIMESTAMP WITH TIME ZONE) IS NULL OR a.created_at <= CAST(:to AS TIMESTAMP WITH TIME ZONE))
            """)
    long countWithFilters(
            @Param("eventType") String eventType,
            @Param("actorId")   UUID actorId,
            @Param("entityId")  String entityId,
            @Param("from")      Instant from,
            @Param("to")        Instant to);

    @Query("SELECT COUNT(a) FROM AuditLog a WHERE a.success = false AND a.createdAt >= :since")
    long countFailedSince(@Param("since") Instant since);

    /**
     * Count login/failure events grouped by hour-of-day for the last 24h.
     * Returns [hourOfDay (int), count (long)] pairs.
     */
    @Query("""
            SELECT EXTRACT(HOUR FROM a.createdAt) AS hr, COUNT(a) AS cnt
            FROM AuditLog a
            WHERE a.eventType = :eventType
              AND a.createdAt >= :since
            GROUP BY EXTRACT(HOUR FROM a.createdAt)
            ORDER BY hr
            """)
    List<Object[]> countLoginsByHourSince(
            @Param("since")     Instant since,
            @Param("eventType") String eventType);

    @Query("""
            SELECT a.eventType, COUNT(a)
            FROM AuditLog a
            WHERE a.createdAt >= :since
            GROUP BY a.eventType
            ORDER BY COUNT(a) DESC
            """)
    List<Object[]> eventTypeSummary(@Param("since") Instant since);
}

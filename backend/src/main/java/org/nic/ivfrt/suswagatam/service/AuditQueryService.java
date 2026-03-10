package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.mapper.UserMapper;
import org.nic.ivfrt.suswagatam.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuditQueryService {

    private final AuditLogRepository auditLogRepository;
    private final UserMapper         userMapper;

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> listLogs(String eventType, UUID actorId,
                                                    String entityId, Instant from, Instant to,
                                                    int page, int size) {
        int pageSize = Math.min(size, 100);
        long offset = (long) page * pageSize;

        // Get total count
        long totalCount = auditLogRepository.countWithFilters(eventType, actorId, entityId, from, to);

        // Get paginated results
        var logs = auditLogRepository.findAllWithFilters(
                eventType, actorId, entityId, from, to, offset, pageSize);

        // Map to response DTOs
        var mapped = logs.stream()
                .map(userMapper::toAuditLogResponse)
                .toList();

        // Calculate total pages
        int totalPages = (int) Math.ceil((double) totalCount / pageSize);

        // Build page response using record constructor
        return new PageResponse<>(mapped, totalCount, totalPages, page, pageSize);
    }
}

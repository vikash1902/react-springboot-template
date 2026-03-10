package org.nic.ivfrt.suswagatam.controller;

import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.service.AuditQueryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@Tag(name = "Audit", description = "Security event log")
@PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
public class AuditController {

    private final AuditQueryService auditQueryService;

    @Operation(summary = "List audit log entries with filters")
    @GetMapping
    public ResponseEntity<PageResponse<AuditLogResponse>> listLogs(
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) UUID   actorId,
            @RequestParam(required = false) String entityId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(
                auditQueryService.listLogs(eventType, actorId, entityId, from, to, page, size));
    }
}

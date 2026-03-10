package org.nic.ivfrt.suswagatam.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.actuate.health.HealthEndpoint;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryMXBean;
import java.lang.management.RuntimeMXBean;
import java.lang.management.ThreadMXBean;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/system")
@RequiredArgsConstructor
@Tag(name = "System", description = "Server health and system metrics")
public class SystemController {

    private final HealthEndpoint healthEndpoint;
    private final ObjectMapper objectMapper;

    @Operation(summary = "Get server health status")
    @GetMapping("/health")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<HealthStatusResponse> getHealth() {
        var health = healthEndpoint.health();
        String status = health.getStatus().toString();
        
        // Convert to map for serialization
        JsonNode node = objectMapper.valueToTree(health);
        Map<String, Object> components = objectMapper.convertValue(node.get("components"), Map.class);
        if (components == null) {
            components = new HashMap<>();
        }

        return ResponseEntity.ok(new HealthStatusResponse(status, components));
    }

    @Operation(summary = "Get system metrics and performance statistics")
    @GetMapping("/metrics")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<SystemMetricsResponse> getMetrics() {
        MemoryMXBean memory = ManagementFactory.getMemoryMXBean();
        RuntimeMXBean runtime = ManagementFactory.getRuntimeMXBean();
        ThreadMXBean threads = ManagementFactory.getThreadMXBean();
        com.sun.management.OperatingSystemMXBean osBean =
                (com.sun.management.OperatingSystemMXBean) ManagementFactory.getOperatingSystemMXBean();

        long heapUsed = memory.getHeapMemoryUsage().getUsed();
        long heapMax = memory.getHeapMemoryUsage().getMax();
        long nonHeapUsed = memory.getNonHeapMemoryUsage().getUsed();

        return ResponseEntity.ok(new SystemMetricsResponse(
                runtime.getUptime() / 1000,                           // uptime in seconds
                osBean.getProcessCpuTime() / 1_000_000_000,          // cpu time in seconds
                heapUsed / (1024 * 1024),                            // heap used in MB
                heapMax / (1024 * 1024),                             // heap max in MB
                nonHeapUsed / (1024 * 1024),                         // non-heap used in MB
                (heapUsed * 100.0) / heapMax,                        // heap usage percent
                threads.getThreadCount(),
                threads.getPeakThreadCount(),
                Runtime.getRuntime().availableProcessors(),
                System.getProperty("java.version"),
                System.getProperty("os.name"),
                System.getProperty("os.version")
        ));
    }
}

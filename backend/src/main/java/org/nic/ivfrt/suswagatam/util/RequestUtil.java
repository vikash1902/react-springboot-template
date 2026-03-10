package org.nic.ivfrt.suswagatam.util;

import jakarta.servlet.http.HttpServletRequest;

public final class RequestUtil {
    private RequestUtil() {}

    public static String extractIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip != null && !ip.isBlank()) return ip.split(",")[0].trim();
        ip = request.getHeader("X-Real-IP");
        if (ip != null && !ip.isBlank()) return ip.trim();
        return request.getRemoteAddr();
    }

    public static String extractBrowser(String ua) {
        if (ua == null) return "Unknown";
        if (ua.contains("Chrome"))  return "Chrome";
        if (ua.contains("Firefox")) return "Firefox";
        if (ua.contains("Safari"))  return "Safari";
        if (ua.contains("Edge"))    return "Edge";
        return "Browser";
    }

    public static String extractOs(String ua) {
        if (ua == null) return "Unknown";
        if (ua.contains("Windows")) return "Windows";
        if (ua.contains("Mac"))     return "macOS";
        if (ua.contains("Linux"))   return "Linux";
        if (ua.contains("Android")) return "Android";
        if (ua.contains("iOS"))     return "iOS";
        return "Unknown OS";
    }

    public static String extractDevice(String ua) {
        if (ua == null) return "Unknown Device";
        if (ua.contains("Mobile") || ua.contains("Android")) return "Mobile";
        if (ua.contains("iPad") || ua.contains("Tablet"))    return "Tablet";
        return "Desktop";
    }
}

package org.nic.ivfrt.suswagatam.mapper;

import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.entity.AuditLog;
import org.nic.ivfrt.suswagatam.entity.Role;
import org.nic.ivfrt.suswagatam.entity.User;
import org.nic.ivfrt.suswagatam.entity.UserSession;
import org.nic.ivfrt.suswagatam.entity.UserAllowedIp;
import org.mapstruct.*;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface UserMapper {

    @Mapping(target = "roles", expression = "java(mapRoles(user.getRoles()))")
    UserResponse toResponse(User user);

    List<UserResponse> toResponseList(List<User> users);

    @Mapping(target = "isCurrent",       ignore = true)
    @Mapping(target = "isTrusted",       source = "trusted")
    SessionResponse toSessionResponse(UserSession session);

    List<SessionResponse> toSessionResponseList(List<UserSession> sessions);

    @Mapping(target = "isActive", source = "active")
    AllowedIpResponse toAllowedIpResponse(UserAllowedIp ip);

    List<AllowedIpResponse> toAllowedIpResponseList(List<UserAllowedIp> ips);

    AuditLogResponse toAuditLogResponse(AuditLog log);

    List<AuditLogResponse> toAuditLogResponseList(List<AuditLog> logs);

    default Set<String> mapRoles(Set<Role> roles) {
        if (roles == null) return Set.of();
        return roles.stream()
                .map(r -> r.getName().replace("ROLE_", "").toLowerCase())
                .collect(Collectors.toSet());
    }

    default <T> PageResponse<T> toPageResponse(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.getNumber(),
                page.getSize()
        );
    }
}

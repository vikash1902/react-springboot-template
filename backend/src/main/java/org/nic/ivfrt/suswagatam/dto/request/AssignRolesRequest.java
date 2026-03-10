package org.nic.ivfrt.suswagatam.dto.request;
import jakarta.validation.constraints.*;
import lombok.Data;
import java.util.Set;

@Data
public class AssignRolesRequest {
    @NotEmpty(message="At least one role is required")
    private Set<String> roles;
}

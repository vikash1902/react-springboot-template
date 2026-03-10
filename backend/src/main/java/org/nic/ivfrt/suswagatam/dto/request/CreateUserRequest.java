package org.nic.ivfrt.suswagatam.dto.request;
import jakarta.validation.constraints.*;
import lombok.Data;
import java.util.Set;

@Data
public class CreateUserRequest {
    @NotBlank @Size(min=3,max=50)
    @Pattern(regexp="^[a-z0-9._-]+$",message="Username may only contain lowercase letters, numbers, dots, hyphens and underscores")
    private String username;
    @NotBlank @Email @Size(max=255)
    private String email;
    @NotBlank @Size(min=12) @Pattern(regexp="^(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z0-9]).+$",message="Password must contain uppercase, number and special character")
    private String password;
    @NotBlank @Size(min=1,max=100) private String firstName;
    @NotBlank @Size(min=1,max=100) private String lastName;
    @Size(max=30) private String phone;
    @NotEmpty(message="At least one role is required")
    private Set<String> roles;
    private boolean mustChangePassword = false;
}

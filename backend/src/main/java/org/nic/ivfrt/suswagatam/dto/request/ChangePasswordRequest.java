package org.nic.ivfrt.suswagatam.dto.request;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class ChangePasswordRequest {
    @NotBlank private String currentPassword;
    @NotBlank @Size(min=12) @Pattern(regexp="^(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z0-9]).+$",message="Password must contain uppercase, number and special character")
    private String newPassword;
}

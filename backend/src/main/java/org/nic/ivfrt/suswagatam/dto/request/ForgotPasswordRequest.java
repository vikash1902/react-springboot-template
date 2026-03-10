package org.nic.ivfrt.suswagatam.dto.request;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class ForgotPasswordRequest {
    @NotBlank @Email(message = "Valid email required")
    private String email;
}

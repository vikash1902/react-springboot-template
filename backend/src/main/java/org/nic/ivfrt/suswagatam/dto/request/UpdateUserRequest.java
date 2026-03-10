package org.nic.ivfrt.suswagatam.dto.request;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class UpdateUserRequest {
    @Size(min=1,max=100) private String firstName;
    @Size(min=1,max=100) private String lastName;
    @Size(max=30) private String phone;
    @Size(max=50) private String timezone;
}

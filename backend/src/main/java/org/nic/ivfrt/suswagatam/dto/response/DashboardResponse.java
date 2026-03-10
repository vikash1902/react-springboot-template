package org.nic.ivfrt.suswagatam.dto.response;
import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data @Builder
public class DashboardResponse {
    private long totalUsers;
    private long activeUsers;
    private long newUsersToday;
    private long mfaAdoption;
    private long activeSessions;
    private long failedLoginsToday;
    private int securityScore;
    private List<UserGrowthPoint> userGrowth;
    private List<LoginActivityPoint> loginActivity;
    private List<RoleDistributionItem> roleDistribution;

    @Data @Builder public static class UserGrowthPoint { private String date; private long users; }
    @Data @Builder public static class LoginActivityPoint { private String hour; private long logins; private long failures; }
    @Data @Builder public static class RoleDistributionItem { private String name; private long value; private String color; }
}

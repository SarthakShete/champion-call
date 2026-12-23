
package com.champions_Call.Form.Managing_Score.Cricket;

// Contains individual player details and live batting information.
public class CricketSquadPlayerDTO {

    // Existing player details
    private Long playerId;
    private String fullName;
    private String playerRole;
    private String jerseyNumber;
    private String roleInTeam;
    private String profileImage;

    // New batting statistics
    private int runs;
    private int ballsFaced;

    // New dismissal information
    private boolean dismissed;
    private String dismissalType;
    private String bowlerName;
    private String fielderName;

    // Current batting status
    private boolean currentlyBatting;

    public CricketSquadPlayerDTO() {
    }

    // Existing constructor - keeps your current service code compatible.
    public CricketSquadPlayerDTO(
            Long playerId,
            String fullName,
            String playerRole,
            String jerseyNumber,
            String roleInTeam,
            String profileImage) {

        this.playerId = playerId;
        this.fullName = fullName;
        this.playerRole = playerRole;
        this.jerseyNumber = jerseyNumber;
        this.roleInTeam = roleInTeam;
        this.profileImage = profileImage;
    }

    // Existing getters and setters

    public Long getPlayerId() {
        return playerId;
    }

    public void setPlayerId(Long playerId) {
        this.playerId = playerId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPlayerRole() {
        return playerRole;
    }

    public void setPlayerRole(String playerRole) {
        this.playerRole = playerRole;
    }

    public String getJerseyNumber() {
        return jerseyNumber;
    }

    public void setJerseyNumber(String jerseyNumber) {
        this.jerseyNumber = jerseyNumber;
    }

    public String getRoleInTeam() {
        return roleInTeam;
    }

    public void setRoleInTeam(String roleInTeam) {
        this.roleInTeam = roleInTeam;
    }

    public String getProfileImage() {
        return profileImage;
    }

    public void setProfileImage(String profileImage) {
        this.profileImage = profileImage;
    }

    // New batting statistics getters and setters

    public int getRuns() {
        return runs;
    }

    public void setRuns(int runs) {
        this.runs = runs;
    }

    public int getBallsFaced() {
        return ballsFaced;
    }

    public void setBallsFaced(int ballsFaced) {
        this.ballsFaced = ballsFaced;
    }

    // New dismissal getters and setters

    public boolean isDismissed() {
        return dismissed;
    }

    public void setDismissed(boolean dismissed) {
        this.dismissed = dismissed;
    }

    public String getDismissalType() {
        return dismissalType;
    }

    public void setDismissalType(String dismissalType) {
        this.dismissalType = dismissalType;
    }

    public String getBowlerName() {
        return bowlerName;
    }

    public void setBowlerName(String bowlerName) {
        this.bowlerName = bowlerName;
    }

    public String getFielderName() {
        return fielderName;
    }

    public void setFielderName(String fielderName) {
        this.fielderName = fielderName;
    }

    // Current batting status getters and setters

    public boolean isCurrentlyBatting() {
        return currentlyBatting;
    }

    public void setCurrentlyBatting(boolean currentlyBatting) {
        this.currentlyBatting = currentlyBatting;
    }
}

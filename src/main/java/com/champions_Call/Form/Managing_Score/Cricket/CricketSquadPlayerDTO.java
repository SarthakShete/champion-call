package com.champions_Call.Form.Managing_Score.Cricket;


//contains individual player details.
public class CricketSquadPlayerDTO {

  private Long playerId;
  private String fullName;
  private String playerRole;
  private String jerseyNumber;
  private String roleInTeam;
  private String profileImage;

  public CricketSquadPlayerDTO() {
  }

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

  // Getters and Setters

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
}
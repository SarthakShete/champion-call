package com.champions_Call.Form.Managing_Score.Cricket;

public class TossRequest {

  private Long matchId;
  private Long tossWinnerTeamId;
  private String tossDecision;

  public Long getMatchId() {
      return matchId;
  }

  public void setMatchId(Long matchId) {
      this.matchId = matchId;
  }

  public Long getTossWinnerTeamId() {
      return tossWinnerTeamId;
  }

  public void setTossWinnerTeamId(Long tossWinnerTeamId) {
      this.tossWinnerTeamId = tossWinnerTeamId;
  }

  public String getTossDecision() {
      return tossDecision;
  }

  public void setTossDecision(String tossDecision) {
      this.tossDecision = tossDecision;
  }
}

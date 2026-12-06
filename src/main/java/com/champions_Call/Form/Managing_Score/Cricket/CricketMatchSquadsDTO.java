package com.champions_Call.Form.Managing_Score.Cricket;

import java.util.List;


//contains Team A and Team B details along with their player lists.
public class CricketMatchSquadsDTO {

    private Long teamAId;
    private String teamAName;
    private List<CricketSquadPlayerDTO> teamASquad;

    private Long teamBId;
    private String teamBName;
    private List<CricketSquadPlayerDTO> teamBSquad;

    public CricketMatchSquadsDTO() {
    }

    // Getters and Setters

    public Long getTeamAId() {
        return teamAId;
    }

    public void setTeamAId(Long teamAId) {
        this.teamAId = teamAId;
    }

    public String getTeamAName() {
        return teamAName;
    }

    public void setTeamAName(String teamAName) {
        this.teamAName = teamAName;
    }

    public List<CricketSquadPlayerDTO> getTeamASquad() {
        return teamASquad;
    }

    public void setTeamASquad(List<CricketSquadPlayerDTO> teamASquad) {
        this.teamASquad = teamASquad;
    }

    public Long getTeamBId() {
        return teamBId;
    }

    public void setTeamBId(Long teamBId) {
        this.teamBId = teamBId;
    }

    public String getTeamBName() {
        return teamBName;
    }

    public void setTeamBName(String teamBName) {
        this.teamBName = teamBName;
    }

    public List<CricketSquadPlayerDTO> getTeamBSquad() {
        return teamBSquad;
    }

    public void setTeamBSquad(List<CricketSquadPlayerDTO> teamBSquad) {
        this.teamBSquad = teamBSquad;
    }
}

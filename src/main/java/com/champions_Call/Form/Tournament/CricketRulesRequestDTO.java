
package com.champions_Call.Form.Tournament;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CricketRulesRequestDTO {

    private String formatPreset;

    private Integer oversPerInnings;
    private Integer playersPerTeam;
    private Integer maxWickets;
    private Integer ballsPerOver;
    private Integer maxOversPerBowler;
    private Integer powerplayOvers;

    private Integer wideExtraRuns;
    private Integer noBallExtraRuns;

    private Boolean freeHitAfterNoBall;
    private Boolean superOverOnTie;

    private Integer minimumOversForResult;

    private Integer pointsForWin;
    private Integer pointsForTie;
    private Integer pointsForNoResult;
    private Integer pointsForLoss;

    private String tableTieBreakers;
}

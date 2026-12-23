
package com.champions_Call.model.Tournament;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "cricket_tournament_rules")
@Getter
@Setter
@NoArgsConstructor
public class CricketTournamentRules {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // One rules record belongs to one tournament
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tournament_id", nullable = false, unique = true)
    private Tournament tournament;

    // Preset: T20, T10, FIVE_OVERS, CUSTOM
    private String formatPreset = "T20";

    // Match format
    private Integer oversPerInnings = 20;
    private Integer playersPerTeam = 11;
    private Integer maxWickets = 10;
    private Integer ballsPerOver = 6;

    // Bowling and powerplay
    private Integer maxOversPerBowler = 4;
    private Integer powerplayOvers = 6;

    // Extras
    private Integer wideExtraRuns = 1;
    private Integer noBallExtraRuns = 1;
    private boolean freeHitAfterNoBall = true;

    // Tie and rain rules
    private boolean superOverOnTie = true;
    private Integer minimumOversForResult = 5;

    // Tournament points
    private Integer pointsForWin = 2;
    private Integer pointsForTie = 1;
    private Integer pointsForNoResult = 1;
    private Integer pointsForLoss = 0;

    // Example: POINTS,NET_RUN_RATE
    private String tableTieBreakers = "POINTS,NET_RUN_RATE";
}

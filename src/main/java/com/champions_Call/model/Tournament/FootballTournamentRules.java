
package com.champions_Call.model.Tournament;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "football_tournament_rules")
@Getter
@Setter
@NoArgsConstructor
public class FootballTournamentRules {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tournament_id", nullable = false, unique = true)
    private Tournament tournament;

    // Preset: ELEVEN_A_SIDE, SEVEN_A_SIDE, FIVE_A_SIDE, CUSTOM
    private String formatPreset = "ELEVEN_A_SIDE";

    // Team setup
    private Integer playersOnField = 11;
    private Integer squadSize = 16;
    private Integer substitutesAllowed = 5;

    // Match duration
    private Integer numberOfHalves = 2;
    private Integer minutesPerHalf = 45;
    private Integer halfTimeBreakMinutes = 15;

    // Draw rules
    private boolean drawAllowed = true;

    // Extra time
    private boolean extraTimeEnabled = false;
    private Integer extraTimeMinutesPerHalf = 15;

    // Penalty shootout
    private boolean penaltyShootoutEnabled = false;
    private Integer kicksBeforeSuddenDeath = 5;

    // Gameplay rules
    private boolean offsideEnabled = true;
    private Integer yellowCardsForSendingOff = 2;

    // Tournament points
    private Integer pointsForWin = 3;
    private Integer pointsForDraw = 1;
    private Integer pointsForLoss = 0;

    // Example:
    // POINTS,GOAL_DIFFERENCE,GOALS_SCORED,HEAD_TO_HEAD,FEWEST_CARDS
    private String tableTieBreakers =
            "POINTS,GOAL_DIFFERENCE,GOALS_SCORED,HEAD_TO_HEAD,FEWEST_CARDS";
}

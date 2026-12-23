
package com.champions_Call.model.Tournament;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "kabaddi_tournament_rules")
@Getter
@Setter
@NoArgsConstructor
public class KabaddiTournamentRules {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tournament_id", nullable = false, unique = true)
    private Tournament tournament;

    // Preset: STANDARD_SIMPLE, PRO_STYLE, CUSTOM
    private String formatPreset = "STANDARD_SIMPLE";

    // Team setup
    private Integer playersOnMat = 7;
    private Integer squadSize = 12;
    private Integer substitutesAllowed = 5;

    // Match duration
    private Integer numberOfHalves = 2;
    private Integer minutesPerHalf = 20;
    private Integer halfTimeBreakMinutes = 5;

    // Raid rules
    // 0 means no raid timer
    private Integer raidTimeLimitSeconds = 30;
    private boolean doOrDieOnThirdEmptyRaid = true;

    // Bonus and tackle rules
    private Integer defendersRequiredForBonus = 6;
    private Integer superTackleDefenderCount = 3;
    private Integer allOutBonusPoints = 2;

    // Timeout rules
    private Integer timeoutsPerHalf = 1;
    private Integer timeoutLengthMinutes = 1;

    // Tie-break: GOLDEN_RAID or FIVE_RAIDS_EACH
    private String tieBreakMethod = "FIVE_RAIDS_EACH";

    // Points style: SIMPLE or PRO
    private String pointsStyle = "SIMPLE";

    // Simple points system
    private Integer simpleWinPoints = 2;
    private Integer simpleTiePoints = 1;
    private Integer simpleLossPoints = 0;

    // Pro points system
    private Integer proWinPoints = 5;
    private Integer proTiePoints = 3;
    private Integer proCloseLossMaxMargin = 7;
    private Integer proCloseLossPoints = 1;
    private Integer proBigLossPoints = 0;


    
}



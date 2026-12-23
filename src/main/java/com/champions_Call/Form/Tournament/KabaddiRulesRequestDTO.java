
package com.champions_Call.Form.Tournament;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class KabaddiRulesRequestDTO {

    private String formatPreset;

    private Integer playersOnMat;
    private Integer squadSize;
    private Integer substitutesAllowed;

    private Integer numberOfHalves;
    private Integer minutesPerHalf;
    private Integer halfTimeBreakMinutes;

    private Integer raidTimeLimitSeconds;
    private Boolean doOrDieOnThirdEmptyRaid;

    private Integer defendersRequiredForBonus;
    private Integer superTackleDefenderCount;
    private Integer allOutBonusPoints;

    private Integer timeoutsPerHalf;
    private Integer timeoutLengthMinutes;

    private String tieBreakMethod;
    private String pointsStyle;

    private Integer simpleWinPoints;
    private Integer simpleTiePoints;
    private Integer simpleLossPoints;

    private Integer proWinPoints;
    private Integer proTiePoints;
    private Integer proCloseLossMaxMargin;
    private Integer proCloseLossPoints;
    private Integer proBigLossPoints;
}


package com.champions_Call.Form.Tournament;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FootballRulesRequestDTO {

    private String formatPreset;

    private Integer playersOnField;
    private Integer squadSize;
    private Integer substitutesAllowed;

    private Integer numberOfHalves;
    private Integer minutesPerHalf;
    private Integer halfTimeBreakMinutes;

    private Boolean drawAllowed;
    private Boolean extraTimeEnabled;
    private Integer extraTimeMinutesPerHalf;

    private Boolean penaltyShootoutEnabled;
    private Integer kicksBeforeSuddenDeath;

    private Boolean offsideEnabled;
    private Integer yellowCardsForSendingOff;

    private Integer pointsForWin;
    private Integer pointsForDraw;
    private Integer pointsForLoss;

    private String tableTieBreakers;
}

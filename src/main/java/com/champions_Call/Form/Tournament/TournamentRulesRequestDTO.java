
package com.champions_Call.Form.Tournament;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TournamentRulesRequestDTO {

    private String tournamentType;

    private Integer minPlayers;
    private Integer maxPlayers;

    private String category;

    private String walkoverRule;
    private String abandonedRule;
}

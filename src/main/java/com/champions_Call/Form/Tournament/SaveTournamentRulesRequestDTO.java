
package com.champions_Call.Form.Tournament;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SaveTournamentRulesRequestDTO {

    private TournamentRulesRequestDTO tournament;

    private CricketRulesRequestDTO cricket;

    private FootballRulesRequestDTO football;

    private KabaddiRulesRequestDTO kabaddi;
}

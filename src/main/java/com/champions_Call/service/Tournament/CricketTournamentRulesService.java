package com.champions_Call.service.Tournament;

import com.champions_Call.model.Tournament.CricketTournamentRules;

public interface CricketTournamentRulesService {

  CricketTournamentRules getCricketRules(Long tournamentId);

  public CricketTournamentRules saveCricketRules(
            Long tournamentId,
            CricketTournamentRules rules);

    
  boolean existsByTournamentId(Long tournamentId);

}

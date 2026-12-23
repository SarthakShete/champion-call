package com.champions_Call.service.Tournament;

import com.champions_Call.model.Tournament.FootballTournamentRules;

public interface FootballTournamentRulesService {

  FootballTournamentRules getFootballRules(Long tournamentId);

  FootballTournamentRules saveFootballRules(
        Long tournamentId,
        FootballTournamentRules rules);

  boolean existsByTournamentId(Long tournamentId);

  
}

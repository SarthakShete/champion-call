package com.champions_Call.service.Tournament;

import com.champions_Call.model.Tournament.KabaddiTournamentRules;

public interface KabaddiTournamentRulesService {

    KabaddiTournamentRules getKabaddiRules(Long tournamentId);

    KabaddiTournamentRules saveKabaddiRules(
        Long tournamentId,
        KabaddiTournamentRules rules);


    boolean existsByTournamentId(Long tournamentId);
}

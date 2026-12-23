package com.champions_Call.service.impl.Tournament;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.champions_Call.model.Tournament.CricketTournamentRules;
import com.champions_Call.repository.Tournament.CricketTournamentRulesRepository;
import com.champions_Call.service.Tournament.CricketTournamentRulesService;

@Service 
public class CricketTournamentRulesServiceImpl implements CricketTournamentRulesService {

    @Autowired
    private CricketTournamentRulesRepository cricketRulesRepo;

    @Override
    public CricketTournamentRules getCricketRules(Long tournamentId) {

        return cricketRulesRepo.findByTournament_Id(tournamentId)
                .orElse(null);
    }
    @Override
    public CricketTournamentRules saveCricketRules(
            Long tournamentId,
            CricketTournamentRules rules) {

        CricketTournamentRules existingRules =
                cricketRulesRepo.findByTournament_Id(tournamentId)
                        .orElse(rules);

        // Update existing record with incoming values
        existingRules.setFormatPreset(rules.getFormatPreset());
        existingRules.setOversPerInnings(rules.getOversPerInnings());
        existingRules.setPlayersPerTeam(rules.getPlayersPerTeam());
        existingRules.setMaxWickets(rules.getMaxWickets());
        existingRules.setBallsPerOver(rules.getBallsPerOver());
        existingRules.setMaxOversPerBowler(rules.getMaxOversPerBowler());
        existingRules.setPowerplayOvers(rules.getPowerplayOvers());
        existingRules.setWideExtraRuns(rules.getWideExtraRuns());
        existingRules.setNoBallExtraRuns(rules.getNoBallExtraRuns());
        existingRules.setFreeHitAfterNoBall(rules.isFreeHitAfterNoBall());
        existingRules.setSuperOverOnTie(rules.isSuperOverOnTie());
        existingRules.setMinimumOversForResult(rules.getMinimumOversForResult());

        existingRules.setPointsForWin(rules.getPointsForWin());
        existingRules.setPointsForTie(rules.getPointsForTie());
        existingRules.setPointsForNoResult(rules.getPointsForNoResult());
        existingRules.setPointsForLoss(rules.getPointsForLoss());

        existingRules.setTableTieBreakers(rules.getTableTieBreakers());

        return cricketRulesRepo.save(existingRules);
    }
    
    @Override
    public boolean existsByTournamentId(Long tournamentId) {
        return cricketRulesRepo.findByTournament_Id(tournamentId).isPresent();
    }
}

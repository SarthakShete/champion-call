package com.champions_Call.service.impl.Tournament;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.champions_Call.model.Tournament.FootballTournamentRules;
import com.champions_Call.repository.Tournament.FootballTournamentRulesRepository;
import com.champions_Call.service.Tournament.FootballTournamentRulesService;

@Service 
public class FootballTournamentRulesServiceImpl implements FootballTournamentRulesService{

    @Autowired
    private FootballTournamentRulesRepository footballRulesRepo;

    @Override
    public FootballTournamentRules getFootballRules(Long tournamentId) {

        return footballRulesRepo.findByTournament_Id(tournamentId)
                .orElse(null);
    }

    @Override
    public FootballTournamentRules saveFootballRules(
            Long tournamentId,
            FootballTournamentRules rules) {

        FootballTournamentRules existingRules =
                footballRulesRepo.findByTournament_Id(tournamentId)
                        .orElse(rules);

        // Associate with the correct tournament
        existingRules.setTournament(rules.getTournament());

        // Format
        existingRules.setFormatPreset(rules.getFormatPreset());

        // Team setup
        existingRules.setPlayersOnField(rules.getPlayersOnField());
        existingRules.setSquadSize(rules.getSquadSize());
        existingRules.setSubstitutesAllowed(rules.getSubstitutesAllowed());

        // Match duration
        existingRules.setNumberOfHalves(rules.getNumberOfHalves());
        existingRules.setMinutesPerHalf(rules.getMinutesPerHalf());
        existingRules.setHalfTimeBreakMinutes(rules.getHalfTimeBreakMinutes());

        // Match rules
        existingRules.setDrawAllowed(rules.isDrawAllowed());
        existingRules.setExtraTimeEnabled(rules.isExtraTimeEnabled());
        existingRules.setExtraTimeMinutesPerHalf(rules.getExtraTimeMinutesPerHalf());
        existingRules.setPenaltyShootoutEnabled(rules.isPenaltyShootoutEnabled());
        existingRules.setKicksBeforeSuddenDeath(rules.getKicksBeforeSuddenDeath());
        existingRules.setOffsideEnabled(rules.isOffsideEnabled());
        existingRules.setYellowCardsForSendingOff(rules.getYellowCardsForSendingOff());

        // Points
        existingRules.setPointsForWin(rules.getPointsForWin());
        existingRules.setPointsForDraw(rules.getPointsForDraw());
        existingRules.setPointsForLoss(rules.getPointsForLoss());

        // Tie breakers
        existingRules.setTableTieBreakers(rules.getTableTieBreakers());

        return footballRulesRepo.save(existingRules);
    }

        @Override
        public boolean existsByTournamentId(Long tournamentId) {
                return footballRulesRepo.findByTournament_Id(tournamentId).isPresent();
        }
} 

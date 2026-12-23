package com.champions_Call.service.impl.Tournament;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.champions_Call.model.Tournament.KabaddiTournamentRules;
import com.champions_Call.repository.Tournament.KabaddiTournamentRulesRepository;
import com.champions_Call.service.Tournament.KabaddiTournamentRulesService;

@Service 
public class KabaddiTournamentRulesServiceImpl implements KabaddiTournamentRulesService{

    @Autowired
    private KabaddiTournamentRulesRepository kabaddiRulesRepo;

    @Override
    public KabaddiTournamentRules getKabaddiRules(Long tournamentId) {

        return kabaddiRulesRepo.findByTournament_Id(tournamentId)
                .orElse(null);
    }

     @Override
    public KabaddiTournamentRules saveKabaddiRules(
            Long tournamentId,
            KabaddiTournamentRules rules) {

        KabaddiTournamentRules existingRules =
                kabaddiRulesRepo.findByTournament_Id(tournamentId)
                        .orElse(rules);

        // Associate with the correct tournament
        existingRules.setTournament(rules.getTournament());

        // Format
        existingRules.setFormatPreset(rules.getFormatPreset());

        // Team setup
        existingRules.setPlayersOnMat(rules.getPlayersOnMat());
        existingRules.setSquadSize(rules.getSquadSize());
        existingRules.setSubstitutesAllowed(rules.getSubstitutesAllowed());

        // Match duration
        existingRules.setNumberOfHalves(rules.getNumberOfHalves());
        existingRules.setMinutesPerHalf(rules.getMinutesPerHalf());
        existingRules.setHalfTimeBreakMinutes(rules.getHalfTimeBreakMinutes());

        // Raid rules
        existingRules.setRaidTimeLimitSeconds(rules.getRaidTimeLimitSeconds());
        existingRules.setDoOrDieOnThirdEmptyRaid(rules.isDoOrDieOnThirdEmptyRaid());

        // Bonus and tackle rules
        existingRules.setDefendersRequiredForBonus(rules.getDefendersRequiredForBonus());
        existingRules.setSuperTackleDefenderCount(rules.getSuperTackleDefenderCount());
        existingRules.setAllOutBonusPoints(rules.getAllOutBonusPoints());

        // Timeout rules
        existingRules.setTimeoutsPerHalf(rules.getTimeoutsPerHalf());
        existingRules.setTimeoutLengthMinutes(rules.getTimeoutLengthMinutes());

        // Tie-break and points style
        existingRules.setTieBreakMethod(rules.getTieBreakMethod());
        existingRules.setPointsStyle(rules.getPointsStyle());

        // Simple points
        existingRules.setSimpleWinPoints(rules.getSimpleWinPoints());
        existingRules.setSimpleTiePoints(rules.getSimpleTiePoints());
        existingRules.setSimpleLossPoints(rules.getSimpleLossPoints());

        // Pro points
        existingRules.setProWinPoints(rules.getProWinPoints());
        existingRules.setProTiePoints(rules.getProTiePoints());
        existingRules.setProCloseLossMaxMargin(rules.getProCloseLossMaxMargin());
        existingRules.setProCloseLossPoints(rules.getProCloseLossPoints());
        existingRules.setProBigLossPoints(rules.getProBigLossPoints());

        return kabaddiRulesRepo.save(existingRules);
    }

        @Override
        public boolean existsByTournamentId(Long tournamentId) {
        return kabaddiRulesRepo.findByTournament_Id(tournamentId).isPresent();
        }
}

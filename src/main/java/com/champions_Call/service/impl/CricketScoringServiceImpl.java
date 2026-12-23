package com.champions_Call.service.impl;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.champions_Call.Form.Managing_Score.Cricket.CricketMatchSquadsDTO;
import com.champions_Call.Form.Managing_Score.Cricket.CricketMatchStateDTO;
import com.champions_Call.Form.Managing_Score.Cricket.CricketScoringRequest;
import com.champions_Call.Form.Managing_Score.Cricket.CricketSquadPlayerDTO;
import com.champions_Call.Form.Managing_Score.Cricket.TossRequest;
import com.champions_Call.Helper.MatchStatus;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketBallEvent;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketInnings;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketMatch;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketPlayerStats;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketMatch.TossDecision;
import com.champions_Call.model.Team.TeamRegistration;
import com.champions_Call.model.Team.TeamRoster;
import com.champions_Call.model.Tournament.CricketTournamentRules;
import com.champions_Call.model.match.Match;
import com.champions_Call.model.player.PlayerProfile;
import com.champions_Call.repository.TeamRosterRepository;
import com.champions_Call.repository.Managing_Scoring.Manging_Score_Cricket.CricketBallEventRepository;
import com.champions_Call.repository.Managing_Scoring.Manging_Score_Cricket.CricketInningsRepository;
import com.champions_Call.repository.Managing_Scoring.Manging_Score_Cricket.CricketMatchRepository;
import com.champions_Call.repository.Managing_Scoring.Manging_Score_Cricket.CricketPlayerStatsRepository;
import com.champions_Call.repository.Tournament.CricketTournamentRulesRepository;
import com.champions_Call.service.CricketScoringService;
import com.champions_Call.service.MatchService;
import com.champions_Call.service.TeamRosterService;

@Service
public class CricketScoringServiceImpl implements CricketScoringService {

    private final MatchService matchService;
    private final CricketMatchRepository cricketMatchRepository;
    private final CricketInningsRepository cricketInningsRepository;
    private final CricketPlayerStatsRepository cricketPlayerStatsRepository;
    private final CricketBallEventRepository cricketBallEventRepository;
    private final TeamRosterService teamRosterService;
    private final CricketTournamentRulesRepository rulesRepository;

    public CricketScoringServiceImpl(
            CricketMatchRepository cricketMatchRepository,
            CricketInningsRepository cricketInningsRepository,
            CricketPlayerStatsRepository cricketPlayerStatsRepository,
            CricketBallEventRepository cricketBallEventRepository,
            MatchService matchService,
            TeamRosterService teamRosterService,
            CricketTournamentRulesRepository rulesRepository) {

        this.cricketMatchRepository = cricketMatchRepository;
        this.cricketInningsRepository = cricketInningsRepository;
        this.cricketPlayerStatsRepository = cricketPlayerStatsRepository;
        this.cricketBallEventRepository = cricketBallEventRepository;
        this.matchService = matchService;
        this.teamRosterService = teamRosterService;
        this.rulesRepository = rulesRepository;
    }

    // ---------------------------------------------------------
    // MAIN METHOD
    // ---------------------------------------------------------

    @Override
    @Transactional
    public CricketMatchStateDTO processScoringEvent(CricketScoringRequest request) {

        validateScoringRequest(request);

        Match match = matchService.getById(request.matchId());
        if (match == null) {
            throw new IllegalArgumentException("Match not found");
        }

        boolean undo = request.actionType() == CricketScoringRequest.ActionType.UNDO;

        if (match.getStatus() != MatchStatus.LIVE
                && !(undo && match.getStatus() == MatchStatus.COMPLETED)) {
            throw new IllegalStateException("Scoring is allowed only for live matches");
        }

        CricketMatch cricketMatch = getCricketMatch(request.matchId());
        CricketInnings innings = getCurrentInnings(cricketMatch);

        // Undo pressed before any 2nd innings ball: go back to the 1st innings
        if (undo && innings.getInningsNumber() == 2 && findLatestEventId(innings) == null) {
            innings = cricketInningsRepository
                    .findByCricketMatch_IdAndInningsNumber(cricketMatch.getId(), 1)
                    .orElseThrow(() -> new IllegalStateException("First innings not found"));
            cricketMatch.setCurrentInningsNumber(1);
            cricketMatchRepository.save(cricketMatch);
        }

        if (innings.getStatus() == CricketInnings.InningsStatus.COMPLETED && !undo) {
            throw new IllegalStateException("This innings is already completed");
        }

        switch (request.actionType()) {
            case BALL -> processBall(innings, request);
            case SWAP_STRIKE -> swapStrike(innings);
            case UNDO -> undoLastBall(innings, request);
            default -> throw new IllegalArgumentException("Unsupported scoring action");
        }

        cricketInningsRepository.save(innings);

        boolean completed = innings.getStatus() == CricketInnings.InningsStatus.COMPLETED;

        if (completed && innings.getInningsNumber() == 1) {
            innings = openSecondInnings(cricketMatch, innings);
            match.setStatus(MatchStatus.LIVE);
        } else if (completed) {
            match.setStatus(MatchStatus.COMPLETED);
            saveFinalScores(match, innings);
        } else {
            match.setStatus(MatchStatus.LIVE);
        }

        return buildMatchState(match, cricketMatch, innings);
    }
  
    @Override
    @Transactional
    public CricketMatchStateDTO selectIncomingBatter(
            Long matchId,
            Long playerId) {

        // 1. Validate input
        if (matchId == null || playerId == null) {
            throw new IllegalArgumentException(
                    "Match ID and player ID are required");
        }

        // 2. Fetch match and validate its status
        Match match = matchService.getById(matchId);

        if (match == null) {
            throw new IllegalArgumentException("Match not found");
        }

        if (match.getStatus() != MatchStatus.LIVE) {
            throw new IllegalStateException(
                    "Incoming batter can only be selected during a live match");
        }

        // 3. Fetch cricket match and current innings
        CricketMatch cricketMatch = getCricketMatch(matchId);
        CricketInnings innings = getCurrentInnings(cricketMatch);

        // 4. Check innings status
        if (innings.getStatus() == CricketInnings.InningsStatus.COMPLETED) {
            throw new IllegalStateException(
                    "This innings is already completed");
        }

        if (innings.getStatus() == CricketInnings.InningsStatus.NOT_STARTED) {
            throw new IllegalStateException(
                    "This innings has not started yet");
        }

        // 5. Check that exactly one batting position is vacant
        boolean strikerVacant = innings.getStrikerId() == null;
        boolean nonStrikerVacant = innings.getNonStrikerId() == null;

        if (strikerVacant == nonStrikerVacant) {
            throw new IllegalStateException(
                    "There must be exactly one vacant batting position");
        }

        // 6. Player must belong to the batting team's actual squad
        PlayerProfile incomingBatter = findPlayerInTeam(
                innings.getBattingTeam(),
                playerId);

        if (incomingBatter == null) {
            throw new IllegalArgumentException(
                    "Selected player does not belong to the batting team");
        }

        // 7. Player must not already be dismissed
        CricketPlayerStats playerStats =
                getStatsForPlayer(innings, playerId);

        if (playerStats != null && playerStats.isDismissed()) {
            throw new IllegalArgumentException(
                    "This player has already been dismissed");
        }

        // 8. Player must not already be at the crease
        if (playerId.equals(innings.getStrikerId())
                || playerId.equals(innings.getNonStrikerId())) {

            throw new IllegalArgumentException(
                    "This player is already at the crease");
        }

        // 9. Assign incoming batter to the vacant position
        if (strikerVacant) {
            innings.setStrikerId(playerId);
        } else {
            innings.setNonStrikerId(playerId);
        }

        // 10. Save updated innings
        cricketInningsRepository.save(innings);

        // 11. Return updated scoreboard
        return buildMatchState(match, cricketMatch, innings);
    }


    // ---------------------------------------------------------
    // FETCH MATCH AND INNINGS
    // ---------------------------------------------------------

    private CricketMatch getCricketMatch(Long matchId) {

        return cricketMatchRepository.findByMatch_Id(matchId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Cricket match not found for match ID: " + matchId));
    }

    private Optional<CricketInnings> findCurrentInnings(CricketMatch cricketMatch) {
        int number = cricketMatch.getCurrentInningsNumber();

        // first, because looking up innings number 0 would be pointless.
        if (number < 1) {
            return Optional.empty();   // match not started
        }
        return cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(cricketMatch.getId(), number);
    }
    private CricketInnings getCurrentInnings(CricketMatch cricketMatch) {

        return cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(
                        cricketMatch.getId(),
                        cricketMatch.getCurrentInningsNumber())
                .orElseThrow(() ->
                        new IllegalArgumentException("Current innings not found"));
    }

    // ---------------------------------------------------------
    // PROCESS A BALL
    // ---------------------------------------------------------

    private void processBall(
            CricketInnings innings,
            CricketScoringRequest request) {

        validateBallRequest(innings, request);

        // Prevent duplicate frontend submissions.
        if (cricketBallEventRepository.findByEventId(request.eventId()).isPresent()) {
            throw new IllegalArgumentException("This scoring event was already processed");
        }

        Long strikerId = innings.getStrikerId();
        Long nonStrikerId = innings.getNonStrikerId();
        Long bowlerId = innings.getCurrentBowlerId();

        PlayerProfile striker = findPlayer(innings, strikerId);
        PlayerProfile bowler = findPlayer(innings, bowlerId);

        int totalRuns = calculateTotalRuns(request);
        boolean legalDelivery = isLegalDelivery(request);

        // Save the event BEFORE updating legal balls, so over/ball numbers are correct.
        saveBallEvent(
                innings,
                request,
                strikerId,
                nonStrikerId,
                bowlerId);

        // Update innings score.
        innings.setTotalRuns(innings.getTotalRuns() + totalRuns);
        innings.setTotalExtras(
                innings.getTotalExtras() + request.extraRuns());

        if (legalDelivery) {
            innings.setLegalBalls(innings.getLegalBalls() + 1);
        }

        updateExtras(innings, request);

        // Update batter statistics.
        updateBattingStats(innings, request, striker);

        // Update bowler statistics.
        updateBowlingStats(innings, request, bowler);

        // Update wicket information.
        if (request.wicket()) {

            innings.setTotalWickets(innings.getTotalWickets() + 1);

            updateDismissedBatter(innings, request);

            updateBowlerWickets(innings, request, bowler);
        }

        // Rotate strike based on runs scored.
        if (totalRuns % 2 != 0) {
            swapStrikeIds(innings);
        }

        // Replace dismissed batter with incoming batter.
        if (request.wicket()) {
            replaceDismissedBatter(innings, request);
        }

        // At the end of an over, strike changes.
        if (legalDelivery && innings.getLegalBalls() % 6 == 0) {
            swapStrikeIds(innings);
        }

        updateInningsStatus(innings);

        // Check whether a new bowler must be selected.
        if (legalDelivery
                && innings.getLegalBalls() > 0
                && innings.getLegalBalls() % 6 == 0
                && innings.getStatus() != null
                && innings.getStatus().name().equals("IN_PROGRESS")) {

            innings.setBowlerSelectionPending(true);
        }

        cricketInningsRepository.save(innings);
    }

    // ---------------------------------------------------------
    // SAVE BALL EVENT
    // ---------------------------------------------------------

    private CricketBallEvent saveBallEvent(
            CricketInnings innings,
            CricketScoringRequest request,
            Long strikerId,
            Long nonStrikerId,
            Long bowlerId) {

        CricketBallEvent event = new CricketBallEvent();

        event.setEventId(request.eventId());
        event.setInnings(innings);

        event.setOverNumber((innings.getLegalBalls() / 6) + 1);
        event.setBallNumber((innings.getLegalBalls() % 6) + 1);

        event.setEventSequence(getNextEventSequence(innings));

        event.setStrikerId(strikerId);
        event.setNonStrikerId(nonStrikerId);
        event.setBowlerId(bowlerId);
        event.setFielderId(request.fielderId());

        event.setRunsOffBat(request.runsOffBat());
        event.setCompletedRuns(request.completedRuns());

        // FIX: this was setExtraRuns(...) with an enum; it must be setExtraType(...)
        // and both branches of the ternary must be the entity enum.
        event.setExtraType(
                request.extraType() == null
                        ? CricketBallEvent.ExtraType.NONE
                        : CricketBallEvent.ExtraType.valueOf(
                                request.extraType().name()));

        event.setExtraRuns(request.extraRuns());

        event.setWicket(request.wicket());

        if (request.wicketType() != null) {
            event.setWicketType(
                    CricketBallEvent.WicketType.valueOf(
                            request.wicketType().name()));
        }

        event.setDismissedBatterId(request.dismissedBatterId());
        event.setNewBatterId(request.newBatterId());
        event.setUndone(false);

        return cricketBallEventRepository.save(event);
    }

    private long getNextEventSequence(CricketInnings innings) {

        return cricketBallEventRepository
                .findByInnings_IdOrderByEventSequenceAsc(innings.getId())
                .stream()
                .mapToLong(CricketBallEvent::getEventSequence)
                .max()
                .orElse(0L) + 1;
    }

    // ---------------------------------------------------------
    // RUN CALCULATIONS
    // ---------------------------------------------------------

    private int calculateTotalRuns(CricketScoringRequest request) {

        return request.runsOffBat() + request.extraRuns();
    }

    private boolean isLegalDelivery(CricketScoringRequest request) {

        return request.extraType() != CricketScoringRequest.ExtraType.WIDE
                && request.extraType() != CricketScoringRequest.ExtraType.NO_BALL;
    }

    // ---------------------------------------------------------
    // PLAYER LOOKUP
    // ---------------------------------------------------------

    private PlayerProfile findPlayer(
            CricketInnings innings,
            Long playerId) {

        if (playerId == null) {
            throw new IllegalArgumentException("Player ID is required");
        }

        PlayerProfile player = findPlayerInTeam(
                innings.getBattingTeam(), playerId);

        if (player == null) {
            player = findPlayerInTeam(
                    innings.getBowlingTeam(), playerId);
        }

        if (player == null) {
            throw new IllegalArgumentException(
                    "Player " + playerId + " is not part of this match");
        }

        return player;
    }

    private PlayerProfile findPlayerInTeam(
            TeamRegistration team,
            Long playerId) {

        if (team == null || team.getRoster() == null) {
            return null;
        }

        for (TeamRoster roster : team.getRoster()) {

            PlayerProfile player = roster.getPlayerProfile();

            if (player != null && playerId.equals(player.getId())) {
                return player;
            }
        }

        return null;
    }

    private CricketPlayerStats getOrCreatePlayerStats(
            CricketInnings innings,
            PlayerProfile player) {

        return cricketPlayerStatsRepository
                .findByInnings_IdAndPlayer_Id(
                        innings.getId(),
                        player.getId())
                .orElseGet(() -> {

                    CricketPlayerStats stats = new CricketPlayerStats();

                    stats.setInnings(innings);
                    stats.setPlayer(player);

                    return cricketPlayerStatsRepository.save(stats);
                });
    }

    // ---------------------------------------------------------
    // BATTING STATISTICS
    // ---------------------------------------------------------

    private void updateBattingStats(
            CricketInnings innings,
            CricketScoringRequest request,
            PlayerProfile striker) {

        CricketPlayerStats stats =
                getOrCreatePlayerStats(innings, striker);

        stats.setRuns(stats.getRuns() + request.runsOffBat());

        if (isLegalDelivery(request)) {
            stats.setBallsFaced(stats.getBallsFaced() + 1);
        }

        if (request.runsOffBat() == 4) {
            stats.setFours(stats.getFours() + 1);
        }

        if (request.runsOffBat() == 6) {
            stats.setSixes(stats.getSixes() + 1);
        }

        cricketPlayerStatsRepository.save(stats);
    }

    // ---------------------------------------------------------
    // BOWLING STATISTICS
    // ---------------------------------------------------------

    private void updateBowlingStats(
            CricketInnings innings,
            CricketScoringRequest request,
            PlayerProfile bowler) {

        CricketPlayerStats stats =
                getOrCreatePlayerStats(innings, bowler);

        if (isLegalDelivery(request)) {
            stats.setLegalBallsBowled(
                    stats.getLegalBallsBowled() + 1);
        }

        int runsChargedToBowler = request.runsOffBat();

        if (request.extraType() == CricketScoringRequest.ExtraType.WIDE
                || request.extraType() == CricketScoringRequest.ExtraType.NO_BALL) {

            runsChargedToBowler += request.extraRuns();
        }

        stats.setRunsConceded(
                stats.getRunsConceded() + runsChargedToBowler);

        cricketPlayerStatsRepository.save(stats);
    }

    private void updateBowlerWickets(
            CricketInnings innings,
            CricketScoringRequest request,
            PlayerProfile bowler) {

        if (!isBowlerCreditedWicket(request.wicketType())) {
            return;
        }

        CricketPlayerStats stats =
                getOrCreatePlayerStats(innings, bowler);

        stats.setWickets(stats.getWickets() + 1);

        cricketPlayerStatsRepository.save(stats);
    }

    /**
     * Works with both CricketScoringRequest.WicketType and
     * CricketBallEvent.WicketType by comparing enum names.
     */
    private boolean isBowlerCreditedWicket(Enum<?> wicketType) {

        if (wicketType == null) {
            return false;
        }

        return switch (wicketType.name()) {
            case "BOWLED", "CAUGHT", "LBW", "STUMPED", "HIT_WICKET" -> true;
            default -> false;
        };
    }

    // ---------------------------------------------------------
    // WICKET HANDLING
    // ---------------------------------------------------------

    private void updateDismissedBatter(
            CricketInnings innings,
            CricketScoringRequest request) {

        PlayerProfile dismissedPlayer =
                findPlayer(innings, request.dismissedBatterId());

        CricketPlayerStats stats =
                getOrCreatePlayerStats(innings, dismissedPlayer);

        stats.setDismissed(true);
        stats.setDismissalType(request.wicketType().name());

        cricketPlayerStatsRepository.save(stats);
    }

    private void replaceDismissedBatter(
            CricketInnings innings,
            CricketScoringRequest request) {

        Long dismissedId = request.dismissedBatterId();
        Long newBatterId = request.newBatterId();

        // If the scorer has not selected the incoming batter yet,
        // leave that batting position empty.
        if (newBatterId == null) {

            if (dismissedId.equals(innings.getStrikerId())) {
                innings.setStrikerId(null);

            } else if (dismissedId.equals(innings.getNonStrikerId())) {
                innings.setNonStrikerId(null);

            } else {
                throw new IllegalArgumentException(
                        "Dismissed batter is not currently at the crease");
            }

            return;
        }

        // Validate the incoming batter.
        findPlayer(innings, newBatterId);

        if (dismissedId.equals(innings.getStrikerId())) {
            innings.setStrikerId(newBatterId);
        } else if (dismissedId.equals(innings.getNonStrikerId())) {
            innings.setNonStrikerId(newBatterId);
        } else {
            throw new IllegalArgumentException(
                    "Dismissed batter is not currently at the crease");
        }
    }

    // ---------------------------------------------------------
    // EXTRAS
    // ---------------------------------------------------------

    private void updateExtras(
            CricketInnings innings,
            CricketScoringRequest request) {

        if (request.extraType() == null) {
            return;
        }

        switch (request.extraType()) {

            case WIDE:
                innings.setWides(
                        innings.getWides() + request.extraRuns());
                break;

            case NO_BALL:
                innings.setNoBalls(
                        innings.getNoBalls() + request.extraRuns());
                break;

            case BYE:
                innings.setByes(
                        innings.getByes() + request.extraRuns());
                break;

            case LEG_BYE:
                innings.setLegByes(
                        innings.getLegByes() + request.extraRuns());
                break;

            case NONE:
                break;
        }
    }

    // ---------------------------------------------------------
    // STRIKE MANAGEMENT
    // ---------------------------------------------------------

    private void swapStrike(CricketInnings innings) {

        if (innings.getStrikerId() == null
                || innings.getNonStrikerId() == null) {

            throw new IllegalStateException(
                    "Both striker and non-striker must be selected");
        }

        swapStrikeIds(innings);
        cricketInningsRepository.save(innings);
    }

    private void swapStrikeIds(CricketInnings innings) {

        Long striker = innings.getStrikerId();

        innings.setStrikerId(innings.getNonStrikerId());
        innings.setNonStrikerId(striker);
    }

    // ---------------------------------------------------------
    // UNDO LATEST BALL
    // ---------------------------------------------------------

    private void undoLastBall(
            CricketInnings innings,
            CricketScoringRequest request) {

        if (request.targetEventId() == null
                || request.targetEventId().isBlank()) {

            throw new IllegalArgumentException(
                    "Target event ID is required for undo");
        }

        CricketBallEvent event = cricketBallEventRepository
                .findByEventId(request.targetEventId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Scoring event not found"));

        if (!event.getInnings().getId().equals(innings.getId())) {
            throw new IllegalArgumentException(
                    "Event does not belong to the current innings");
        }

        if (event.isUndone()
            || event.getOverNumber() != innings.getLegalBalls() / 6 + 1) {
            throw new IllegalStateException("This event has already been undone");
        }

        CricketBallEvent latestEvent = cricketBallEventRepository
                .findByInnings_IdOrderByEventSequenceAsc(innings.getId())
                .stream()
                .filter(e -> !e.isUndone())
                .max((a, b) ->
                        Long.compare(a.getEventSequence(), b.getEventSequence()))
                .orElseThrow(() ->
                        new IllegalStateException("No active ball event to undo"));

        if (!latestEvent.getId().equals(event.getId())) {
            throw new IllegalStateException(
                    "Only the latest active ball can be undone");
        }

        reverseBallEvent(innings, event);

        // Restore the players who were at the crease before the ball.
        innings.setStrikerId(event.getStrikerId());
        innings.setNonStrikerId(event.getNonStrikerId());
        innings.setCurrentBowlerId(event.getBowlerId());

        innings.setBowlerSelectionPending(
                innings.getLegalBalls() > 0
                && innings.getLegalBalls() % 6 == 0
                && innings.getStatus() == CricketInnings.InningsStatus.IN_PROGRESS
        );

        event.setUndone(true);
        cricketBallEventRepository.save(event);

        updateInningsStatus(innings);
        cricketInningsRepository.save(innings);
    }

    private void reverseBallEvent(
            CricketInnings innings,
            CricketBallEvent event) {

        innings.setTotalRuns(
                innings.getTotalRuns()
                        - event.getRunsOffBat()
                        - event.getExtraRuns());

        innings.setTotalExtras(
                innings.getTotalExtras() - event.getExtraRuns());

        if (event.getExtraType() != null) {

            switch (event.getExtraType()) {

                case WIDE:
                    innings.setWides(
                            innings.getWides() - event.getExtraRuns());
                    break;

                case NO_BALL:
                    innings.setNoBalls(
                            innings.getNoBalls() - event.getExtraRuns());
                    break;

                case BYE:
                    innings.setByes(
                            innings.getByes() - event.getExtraRuns());
                    break;

                case LEG_BYE:
                    innings.setLegByes(
                            innings.getLegByes() - event.getExtraRuns());
                    break;

                case NONE:
                    break;
            }
        }

        boolean legal = event.getExtraType() != CricketBallEvent.ExtraType.WIDE
                && event.getExtraType() != CricketBallEvent.ExtraType.NO_BALL;

        if (legal) {
            innings.setLegalBalls(
                    Math.max(0, innings.getLegalBalls() - 1));
        }

        PlayerProfile striker =
                findPlayer(innings, event.getStrikerId());

        CricketPlayerStats batterStats =
                getOrCreatePlayerStats(innings, striker);

        batterStats.setRuns(
                Math.max(0, batterStats.getRuns() - event.getRunsOffBat()));

        if (legal) {
            batterStats.setBallsFaced(
                    Math.max(0, batterStats.getBallsFaced() - 1));
        }

        if (event.getRunsOffBat() == 4) {
            batterStats.setFours(
                    Math.max(0, batterStats.getFours() - 1));
        }

        if (event.getRunsOffBat() == 6) {
            batterStats.setSixes(
                    Math.max(0, batterStats.getSixes() - 1));
        }

        cricketPlayerStatsRepository.save(batterStats);

        PlayerProfile bowler =
                findPlayer(innings, event.getBowlerId());

        CricketPlayerStats bowlerStats =
                getOrCreatePlayerStats(innings, bowler);

        if (legal) {
            bowlerStats.setLegalBallsBowled(
                    Math.max(0, bowlerStats.getLegalBallsBowled() - 1));
        }

        int runsChargedToBowler = event.getRunsOffBat();

        if (event.getExtraType() == CricketBallEvent.ExtraType.WIDE
                || event.getExtraType() == CricketBallEvent.ExtraType.NO_BALL) {

            runsChargedToBowler += event.getExtraRuns();
        }

        bowlerStats.setRunsConceded(
                Math.max(0,
                        bowlerStats.getRunsConceded() - runsChargedToBowler));

        if (event.isWicket()) {

            innings.setTotalWickets(
                    Math.max(0, innings.getTotalWickets() - 1));

            if (event.getDismissedBatterId() != null) {

                PlayerProfile dismissedPlayer =
                        findPlayer(innings, event.getDismissedBatterId());

                CricketPlayerStats dismissedStats =
                        getOrCreatePlayerStats(innings, dismissedPlayer);

                dismissedStats.setDismissed(false);
                dismissedStats.setDismissalType(null);

                cricketPlayerStatsRepository.save(dismissedStats);
            }

            if (isBowlerCreditedWicket(event.getWicketType())) {
                bowlerStats.setWickets(
                        Math.max(0, bowlerStats.getWickets() - 1));
            }
        }

        cricketPlayerStatsRepository.save(bowlerStats);
    }

    // ---------------------------------------------------------
    // INNINGS STATUS
    // ---------------------------------------------------------

    private void updateInningsStatus(CricketInnings innings) {

        Long tournamentId = innings.getCricketMatch().getMatch().getTournament().getId();

        CricketTournamentRules rules = rulesRepository
                .findByTournament_Id(tournamentId)
                .orElseThrow(() -> new IllegalStateException(
                        "Save the Match Rules before scoring"));

        boolean oversDone = innings.getLegalBalls() >= rules.getOversPerInnings() * 6;
        boolean allOut = innings.getTotalWickets() >= rules.getMaxWickets();
        boolean targetReached = innings.getTarget() != null
                && innings.getTotalRuns() >= innings.getTarget();

        innings.setStatus(oversDone || allOut || targetReached
                ? CricketInnings.InningsStatus.COMPLETED
                : CricketInnings.InningsStatus.IN_PROGRESS);
    }

    private CricketInnings openSecondInnings(CricketMatch cricketMatch, CricketInnings first) {

        // Reuse the row if it already exists (after an undo)
        CricketInnings second = cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(cricketMatch.getId(), 2)
                .orElseGet(CricketInnings::new);

        second.setCricketMatch(cricketMatch);
        second.setInningsNumber(2);
        second.setBattingTeam(first.getBowlingTeam());
        second.setBowlingTeam(first.getBattingTeam());
        second.setTarget(first.getTotalRuns() + 1);

        second.setTotalRuns(0);
        second.setTotalWickets(0);
        second.setLegalBalls(0);
        second.setTotalExtras(0);
        second.setWides(0);
        second.setNoBalls(0);
        second.setByes(0);
        second.setLegByes(0);
        second.setStrikerId(null);
        second.setNonStrikerId(null);
        second.setCurrentBowlerId(null);
        second.setBowlerSelectionPending(false);
        second.setStatus(CricketInnings.InningsStatus.NOT_STARTED);

        cricketMatch.setCurrentInningsNumber(2);
        cricketMatchRepository.save(cricketMatch);

        return cricketInningsRepository.save(second);
    }

    private void saveFinalScores(Match match, CricketInnings second) {

        int secondRuns = second.getTotalRuns();
        int firstRuns = second.getTarget() - 1;
        boolean teamABattedSecond =
                second.getBattingTeam().getId().equals(match.getTeamA().getId());

        match.setTeamAScore(teamABattedSecond ? secondRuns : firstRuns);
        match.setTeamBScore(teamABattedSecond ? firstRuns : secondRuns);
    }

    private String findLatestEventId(CricketInnings innings) {

        return cricketBallEventRepository
                .findByInnings_IdOrderByEventSequenceAsc(innings.getId())
                .stream()
                .filter(e -> !e.isUndone())
                .max(Comparator.comparingLong(CricketBallEvent::getEventSequence))
                .map(CricketBallEvent::getEventId)
                .orElse(null);
    }

    // ---------------------------------------------------------
    // MATCH STATE DTO
    // ---------------------------------------------------------

    private CricketMatchStateDTO buildMatchState(
            Match match,
            CricketMatch cricketMatch,
            CricketInnings innings) {

                // NEW: if no innings exists yet, return an "empty scoreboard" and stop

        Long matchAid = match.getTeamA() != null ? match.getTeamA().getId() : null;
        Long matchBid = match.getTeamB() != null ? match.getTeamB().getId() : null;

        

        if (innings == null) {
            String teamAName = match.getTeamA() != null ? match.getTeamA().getTeamName() : "";
            String teamBName = match.getTeamB() != null ? match.getTeamB().getTeamName() : "";

            return new CricketMatchStateDTO(
                    match.getId(),
                    null,
                    match.getStatus().name(),
                    teamAName,          // team A name (real, from the match)
                    teamBName,          // team B name (real, from the match)
                    matchAid,
                    matchBid,
                    // Saved toss information
                    cricketMatch.getTossWinnerTeamId(),
                    cricketMatch.getTossDecision() != null
                            ? cricketMatch.getTossDecision().name()
                            : null,
                    0,                  // total runs
                    0,                  // wickets
                    0,                  // overs
                    0,                  // balls in current over
                    0.0,                // run rate
                    0,                  // target
                    0,                  // runs required
                    null,               // striker
                    null,               // non-striker
                    null,               // bowler
                    List.of(),          // recent balls (empty list)
                    0,                  // extras
                    0,                  // wides
                    0,                  // no balls
                    0,                  // byes
                    0,                  // leg byes
                    cricketMatch.getCurrentInningsNumber(),
        false,
        null,  // first innings batting team
        0,     // first innings runs
        0,     // first innings wickets
        0,     // first innings overs
        0  
                    );
        }

        String latestEventId = findLatestEventId(innings);

        if (latestEventId == null && innings.getInningsNumber() == 2) {
            latestEventId = cricketInningsRepository
                    .findByCricketMatch_IdAndInningsNumber(cricketMatch.getId(), 1)
                    .map(this::findLatestEventId)
                    .orElse(null);
        }

        CricketInnings firstInnings =
        cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(
                        cricketMatch.getId(), 1)
                .orElse(null);
        
        
        CricketPlayerStats strikerStats =
                getStatsForPlayer(innings, innings.getStrikerId());

        CricketPlayerStats nonStrikerStats =
                getStatsForPlayer(innings, innings.getNonStrikerId());

        CricketPlayerStats bowlerStats =
                getStatsForPlayer(innings, innings.getCurrentBowlerId());

        CricketMatchStateDTO.Batter striker =
                buildBatter(innings, innings.getStrikerId(), strikerStats);

        CricketMatchStateDTO.Batter nonStriker =
                buildBatter(innings, innings.getNonStrikerId(), nonStrikerStats);

        CricketMatchStateDTO.Bowler bowler =
                buildBowler(innings, innings.getCurrentBowlerId(), bowlerStats);

        boolean awaitingNextBowler =
                innings.isBowlerSelectionPending();

        List<String> recentBalls = buildRecentBalls(innings);

       

        return new CricketMatchStateDTO(
                match.getId(),
                latestEventId,
                match.getStatus().name(),
                innings.getBattingTeam().getTeamName(),
                innings.getBowlingTeam().getTeamName(),
                matchAid,
                matchBid,
                // Saved toss information
                cricketMatch.getTossWinnerTeamId(),
                cricketMatch.getTossDecision() != null
                        ? cricketMatch.getTossDecision().name()
                        : null,
                innings.getTotalRuns(),
                innings.getTotalWickets(),
                innings.getLegalBalls() / 6,
                innings.getLegalBalls() % 6,
                calculateRunRate(innings),
                innings.getTarget() == null ? 0 : innings.getTarget(),
                calculateRunsRequired(innings),
                striker,
                nonStriker,
                bowler,
                recentBalls,
                innings.getTotalExtras(),
                innings.getWides(),
                innings.getNoBalls(),
                innings.getByes(),
                innings.getLegByes(),
                cricketMatch.getCurrentInningsNumber(),
awaitingNextBowler,
firstInnings != null && firstInnings.getBattingTeam() != null
        ? firstInnings.getBattingTeam().getTeamName() : null,
firstInnings != null ? firstInnings.getTotalRuns() : 0,
firstInnings != null ? firstInnings.getTotalWickets() : 0,
firstInnings != null ? firstInnings.getLegalBalls() / 6 : 0,
firstInnings != null ? firstInnings.getLegalBalls() % 6 : 0
        );
    }

    // saving toss in DB
    @Transactional 
    public void saveToss(Long matchId, Long tossWinnerTeamId, TossDecision decision){

        Match match = matchService.getById(matchId);
        CricketMatch cricketMatch = getCricketMatch(matchId);

        if (match.getStatus() == MatchStatus.LIVE || match.getStatus() == MatchStatus.COMPLETED) {
            throw new IllegalArgumentException("Toss can only be changed before the match starts.");
        }

        boolean validTeam =
                (match.getTeamA() != null && match.getTeamA().getId().equals(tossWinnerTeamId)) ||
                (match.getTeamB() != null && match.getTeamB().getId().equals(tossWinnerTeamId));
        if (!validTeam) {
            throw new IllegalArgumentException("Toss winner must be one of the two teams in this match.");
        }

        cricketMatch.setTossWinnerTeamId(tossWinnerTeamId);
        cricketMatch.setTossDecision(decision);
        cricketMatchRepository.save(cricketMatch);
    }

    private CricketPlayerStats getStatsForPlayer(
            CricketInnings innings,
            Long playerId) {

        if (playerId == null) {
            return null;
        }

        return cricketPlayerStatsRepository
                .findByInnings_IdAndPlayer_Id(
                        innings.getId(), playerId)
                .orElse(null);
    }

    private CricketMatchStateDTO.Batter buildBatter(
            CricketInnings innings,
            Long playerId,
            CricketPlayerStats stats) {

        if (playerId == null) {
            return null;
        }

        PlayerProfile player = findPlayer(innings, playerId);

        int runs = stats == null ? 0 : stats.getRuns();
        int balls = stats == null ? 0 : stats.getBallsFaced();
        int fours = stats == null ? 0 : stats.getFours();
        int sixes = stats == null ? 0 : stats.getSixes();

        double strikeRate = balls == 0
                ? 0.0
                : (runs * 100.0) / balls;

        return new CricketMatchStateDTO.Batter(
                player.getId(),
                player.getFullName(),
                runs,
                balls,
                fours,
                sixes,
                strikeRate
        );
    }

    private CricketMatchStateDTO.Bowler buildBowler(
            CricketInnings innings,
            Long playerId,
            CricketPlayerStats stats) {

        if (playerId == null) {
            return null;
        }

        PlayerProfile player = findPlayer(innings, playerId);

        int legalBalls = stats == null ? 0 : stats.getLegalBallsBowled();
        int runs = stats == null ? 0 : stats.getRunsConceded();
        int wickets = stats == null ? 0 : stats.getWickets();
        int maidens = stats == null ? 0 : stats.getMaidens();

        double economy = legalBalls == 0
                ? 0.0
                : (runs * 6.0) / legalBalls;

        return new CricketMatchStateDTO.Bowler(
                player.getId(),
                player.getFullName(),
                legalBalls / 6,
                legalBalls % 6,
                runs,
                wickets,
                maidens,
                economy
        );
    }

    private List<String> buildRecentBalls(CricketInnings innings) {

        List<CricketBallEvent> events =
                cricketBallEventRepository
                        .findByInnings_IdOrderByEventSequenceAsc(innings.getId());

        List<String> recent = new ArrayList<>();

        for (CricketBallEvent event : events) {

            if (event.isUndone()) {
                continue;
            }

            String label;

            if (event.isWicket()) {
                label = "W";
            } else if (event.getExtraType() == CricketBallEvent.ExtraType.WIDE) {
                label = event.getExtraRuns() + "Wd";
            } else if (event.getExtraType() == CricketBallEvent.ExtraType.NO_BALL) {
                label = event.getExtraRuns() + "Nb";
            } else if (event.getExtraType() == CricketBallEvent.ExtraType.BYE) {
                label = event.getExtraRuns() + "B";
            } else if (event.getExtraType() == CricketBallEvent.ExtraType.LEG_BYE) {
                label = event.getExtraRuns() + "Lb";
            } else {
                label = String.valueOf(event.getRunsOffBat());
            }

            recent.add(label);
        }

        int fromIndex = Math.max(0, recent.size() - 6);

        return new ArrayList<>(recent.subList(fromIndex, recent.size()));
    }

    // ---------------------------------------------------------
    // RUN RATE
    // ---------------------------------------------------------

    private double calculateRunRate(CricketInnings innings) {

        if (innings.getLegalBalls() == 0) {
            return 0.0;
        }

        return (innings.getTotalRuns() * 6.0)
                / innings.getLegalBalls();
    }

    private int calculateRunsRequired(CricketInnings innings) {

        if (innings.getTarget() == null) {
            return 0;
        }

        return Math.max(
                0,
                innings.getTarget() - innings.getTotalRuns());
    }

    // ---------------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------------

    private void validateScoringRequest(CricketScoringRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Scoring request cannot be null");
        }

        if (request.matchId() == null) {
            throw new IllegalArgumentException("Match ID is required");
        }

        if (request.actionType() == null) {
            throw new IllegalArgumentException("Action type is required");
        }

        if (request.eventId() == null || request.eventId().isBlank()) {
            throw new IllegalArgumentException("Event ID is required");
        }

        if (request.actionType() == CricketScoringRequest.ActionType.UNDO
                && (request.targetEventId() == null
                    || request.targetEventId().isBlank())) {

            throw new IllegalArgumentException(
                    "Target event ID is required for undo");
        }
    }

    private void validateBallRequest(
            CricketInnings innings,
            CricketScoringRequest request) {

        if (innings.getStrikerId() == null
                || innings.getNonStrikerId() == null
                || innings.getCurrentBowlerId() == null) {

            throw new IllegalStateException(
                    "Select striker, non-striker and bowler before scoring");
        }

        // Prevent scoring until the next bowler is selected.
        if (innings.isBowlerSelectionPending()) {
            throw new IllegalStateException(
                    "Select the next bowler before scoring another delivery");
        }

        if (request.runsOffBat() < 0 || request.extraRuns() < 0
                || request.completedRuns() < 0) {

            throw new IllegalArgumentException(
                    "Runs cannot be negative");
        }

        if (request.extraType() == null) {
            throw new IllegalArgumentException(
                    "Extra type is required. Use NONE when there are no extras");
        }

        if (request.wicket()) {

            if (request.wicketType() == null) {
                throw new IllegalArgumentException(
                        "Wicket type is required");
            }

            if (request.dismissedBatterId() == null) {
                throw new IllegalArgumentException(
                        "Dismissed batter ID is required");
            }

            if (!request.dismissedBatterId().equals(innings.getStrikerId())
                    && !request.dismissedBatterId().equals(
                            innings.getNonStrikerId())) {

                throw new IllegalArgumentException(
                        "Dismissed batter must be one of the current batters");
            }
        }
    }
    // fallback for innings break / number advanced before the next innings exists
    private Optional<CricketInnings> findPreviousInnings(CricketMatch cricketMatch) {
        Integer number = cricketMatch.getCurrentInningsNumber();
        if (number == null || number <= 1) {
            return Optional.empty();
        }
        return cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(cricketMatch.getId(), number - 1);
    }

   // @Transactional(readOnly = true) : 
    // Tells Spring this method only reads from the database. It never saves or updates, so it’s slightly faster and safer.
    @Override
    @Transactional 
    public CricketMatchStateDTO getMatchState(Long matchId){

        // Your processScoringEvent() ->  can only build the scoreboard after a scorer sends a ball. Think about a viewer who opens the match page in the middle of the match:

        // They have missed all previous WebSocket messages.
        // Nothing arrives until the scorer enters the next ball.
        // So they would see an empty scoreboard until then.

        // getMatchState() fixes that:

        // The viewer opens the page → the browser calls GET /api/public/matches/{id}/cricket/state → shows the current score immediately.
        // The browser then subscribes to /topic/matches/{id}/cricket → the score keeps updating live from there.

        Match match = matchService.getById(matchId);
        CricketMatch cricketMatch = getCricketMatch(matchId);
        CricketInnings innings = findCurrentInnings(cricketMatch)
            .or(() -> findPreviousInnings(cricketMatch))
            .orElse(null);

        return buildMatchState(match, cricketMatch, innings);
    }

    // helper method start
    private void populateSquadStatistics(
            List<CricketSquadPlayerDTO> squad,
            CricketInnings innings) {

        Long strikerId = innings.getStrikerId();
        Long nonStrikerId = innings.getNonStrikerId();

        for (CricketSquadPlayerDTO player : squad) {

            Long playerId = player.getPlayerId();

            // 1. Get player's batting statistics
            CricketPlayerStats stats =
                    getStatsForPlayer(innings, playerId);

            if (stats != null) {
                player.setRuns(stats.getRuns());
                player.setBallsFaced(stats.getBallsFaced());

                player.setDismissed(stats.isDismissed());
                player.setDismissalType(stats.getDismissalType());
            }

            // 2. Check whether the player is currently batting
            boolean currentlyBatting =
                    playerId.equals(strikerId)
                    || playerId.equals(nonStrikerId);

            player.setCurrentlyBatting(currentlyBatting);

            // 3. Find dismissal details if the player is out
            if (stats != null && stats.isDismissed()) {

                CricketBallEvent dismissalEvent =
                        findDismissalEvent(innings, playerId);

                if (dismissalEvent != null) {

                    // Get bowler name
                    if (dismissalEvent.getBowlerId() != null) {

                        PlayerProfile bowler = findPlayer(
                                innings,
                                dismissalEvent.getBowlerId());

                        player.setBowlerName(bowler.getFullName());
                    }

                    // Get fielder name
                    if (dismissalEvent.getFielderId() != null) {

                        PlayerProfile fielder = findPlayer(
                                innings,
                                dismissalEvent.getFielderId());

                        player.setFielderName(fielder.getFullName());
                    }
                }
            }
        }
    }


    private CricketBallEvent findDismissalEvent(
            CricketInnings innings,
            Long dismissedPlayerId) {

        return cricketBallEventRepository
                .findByInnings_IdOrderByEventSequenceAsc(innings.getId())
                .stream()
                .filter(event -> !event.isUndone())
                .filter(event -> event.isWicket())
                .filter(event -> dismissedPlayerId.equals(
                        event.getDismissedBatterId()))
                .max((event1, event2) ->
                        Long.compare(
                                event1.getEventSequence(),
                                event2.getEventSequence()))
                .orElse(null);
    }
    // Helper method ends..

    // get full squad of particular match

    public CricketMatchSquadsDTO getMatchSquads(Long matchId){

        // 1. Fetch the match
        Match match = matchService.getById(matchId);

        if (match == null) {
            throw new IllegalArgumentException("Match not found");
        }

        // 2. Validate both teams
        TeamRegistration teamA = match.getTeamA();
        TeamRegistration teamB = match.getTeamB();

        if (teamA == null || teamB == null) {
            throw new IllegalStateException(
                    "Both teams must be assigned to fetch squads");
        }

        // 3. Fetch both team rosters
        List<TeamRoster> teamARoster =
                teamRosterService.getByTeamRegistrationId(teamA.getId());

        List<TeamRoster> teamBRoster =
                teamRosterService.getByTeamRegistrationId(teamB.getId());

        // 4. Convert rosters into DTOs
        List<CricketSquadPlayerDTO> teamASquad =
                convertRosterToSquad(teamARoster);

        List<CricketSquadPlayerDTO> teamBSquad =
                convertRosterToSquad(teamBRoster);

        // 5. Find the current innings, or previous innings if
        // the match has advanced to the next innings.
        CricketMatch cricketMatch = getCricketMatch(matchId);

        CricketInnings innings = findCurrentInnings(cricketMatch)
                .or(() -> findPreviousInnings(cricketMatch))
                .orElse(null);

        // 6. Populate batting and dismissal information
        if (innings != null) {
            populateSquadStatistics(teamASquad, innings);
            populateSquadStatistics(teamBSquad, innings);
        }

        // 7. Prepare final response
        CricketMatchSquadsDTO response = new CricketMatchSquadsDTO();

        response.setTeamAId(teamA.getId());
        response.setTeamAName(teamA.getTeamName());
        response.setTeamASquad(teamASquad);

        response.setTeamBId(teamB.getId());
        response.setTeamBName(teamB.getTeamName());
        response.setTeamBSquad(teamBSquad);

        return response;

    }

    private List<CricketSquadPlayerDTO> convertRosterToSquad(
        List<TeamRoster> rosterList) {

        List<CricketSquadPlayerDTO> squad = new ArrayList<>();

        for (TeamRoster roster : rosterList) {

            PlayerProfile player = roster.getPlayerProfile();

            if (player == null) {
                continue;
            }

            CricketSquadPlayerDTO dto = new CricketSquadPlayerDTO();

            dto.setPlayerId(player.getId());
            dto.setFullName(player.getFullName());

            dto.setPlayerRole(
                    player.getPlayerRole() != null
                            ? player.getPlayerRole().toString()
                            : null);

            dto.setJerseyNumber(roster.getJerseyNumber());

            dto.setRoleInTeam(
                    roster.getRoleInTeam() != null
                            ? roster.getRoleInTeam().toString()
                            : null);

            dto.setProfileImage(player.getProfileImage());

            squad.add(dto);
        }

        return squad;
    }

    @Override
    public CricketMatchStateDTO initializeFirstInnings(TossRequest request) {
        
        // 1. Validate request
        if (request == null) {
            throw new IllegalArgumentException("Toss request cannot be null");
        }

        if (request.getMatchId() == null ||
            request.getTossWinnerTeamId() == null ||
            request.getTossDecision() == null ||
            request.getTossDecision().isBlank()) {

            throw new IllegalArgumentException("Toss details are incomplete");
        }

        // 2. Fetch the common Match
        Match match = matchService.getById(request.getMatchId());

        if (match == null) {
            throw new IllegalArgumentException("Match not found");
        }

        // 3. Validate that both teams are available
        if (match.getTeamA() == null || match.getTeamB() == null) {
            throw new IllegalArgumentException("Both teams must be assigned before the toss");
        }

        Long teamAId = match.getTeamA().getId();
        Long teamBId = match.getTeamB().getId();
        Long tossWinnerId = request.getTossWinnerTeamId();

        // 4. Validate toss winner
        if (!tossWinnerId.equals(teamAId) && !tossWinnerId.equals(teamBId)) {
            throw new IllegalArgumentException("Toss winner must be one of the teams in this match");
        }

        // 5. Validate toss decision
        CricketMatch.TossDecision decision;

        try {
            decision = CricketMatch.TossDecision.valueOf(
                request.getTossDecision().trim().toUpperCase()
            );
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid toss decision. Choose BAT or BOWL");
        }

        // 6. Fetch the CricketMatch record
        CricketMatch cricketMatch = getCricketMatch(request.getMatchId());

        // 7. Prevent duplicate first innings initialization
        if (cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(cricketMatch.getId(), 1)
                .isPresent()) {

            throw new IllegalStateException("First innings has already been initialized");
        }

        // 8. Determine batting and bowling teams
        TeamRegistration battingTeam; 
        TeamRegistration bowlingTeam;

        if (decision == CricketMatch.TossDecision.BAT) {

            // Toss winner chooses to bat
            battingTeam = tossWinnerId.equals(teamAId)
                    ? match.getTeamA()
                    : match.getTeamB();

            bowlingTeam = tossWinnerId.equals(teamAId)
                    ? match.getTeamB()
                    : match.getTeamA();

        } else {

            // Toss winner chooses to bowl
            bowlingTeam = tossWinnerId.equals(teamAId)
                    ? match.getTeamA()
                    : match.getTeamB();

            battingTeam = tossWinnerId.equals(teamAId)
                    ? match.getTeamB()
                    : match.getTeamA();
        }

        // 9. Save toss details
        cricketMatch.setTossWinnerTeamId(tossWinnerId);
        cricketMatch.setTossDecision(decision);
        cricketMatch.setCurrentInningsNumber(1);

        cricketMatchRepository.save(cricketMatch);

        // 10. Create first innings
        CricketInnings innings = new CricketInnings();

        innings.setCricketMatch(cricketMatch);
        innings.setInningsNumber(1);

        innings.setBattingTeam(battingTeam);
        innings.setBowlingTeam(bowlingTeam);

        innings.setTotalRuns(0);
        innings.setTotalWickets(0);
        innings.setLegalBalls(0);
        innings.setTotalExtras(0);

        innings.setTarget(null);

        innings.setStrikerId(null);
        innings.setNonStrikerId(null);
        innings.setCurrentBowlerId(null);

        innings.setStatus(CricketInnings.InningsStatus.NOT_STARTED);

        // 11. Save innings
        cricketInningsRepository.save(innings);

        // 12. Return updated match state
        return buildMatchState(match, cricketMatch, innings);

    }

    
    @Override
    @Transactional
    public CricketMatchStateDTO startMatch(
            Long matchId,
            Long strikerId,
            Long nonStrikerId,
            Long bowlerId){

        // 1. Validate input
        if (matchId == null || strikerId == null
                || nonStrikerId == null || bowlerId == null) {

            throw new IllegalArgumentException(
                    "Match ID and all three player IDs are required");
        }

        if (strikerId.equals(nonStrikerId)) {
            throw new IllegalArgumentException(
                    "Striker and non-striker must be different");
        }

        // 2. Fetch Match and CricketMatch
        Match match = matchService.getById(matchId);

        if (match == null) {
            throw new IllegalArgumentException("Match not found");
        }

        CricketMatch cricketMatch = getCricketMatch(matchId);

        // 3. Check match status
        if (match.getStatus() != MatchStatus.SCHEDULED) {
            throw new IllegalStateException(
                    "Match is not available to start");
        }

        // 4. Check both teams
        if (match.getTeamA() == null || match.getTeamB() == null) {
            throw new IllegalStateException(
                    "Both teams must be assigned");
        }

        // 5. Check toss details
        Long tossWinnerId = cricketMatch.getTossWinnerTeamId();
        TossDecision decision = cricketMatch.getTossDecision();

        if (tossWinnerId == null || decision == null) {
            throw new IllegalStateException(
                    "Complete the toss before starting the match");
        }

        Long teamAId = match.getTeamA().getId();
        Long teamBId = match.getTeamB().getId();

        if (!tossWinnerId.equals(teamAId)
                && !tossWinnerId.equals(teamBId)) {

            throw new IllegalStateException("Invalid toss winner");
        }

        // 6. Check whether first innings already exists
        if (cricketInningsRepository
                .findByCricketMatch_IdAndInningsNumber(
                        cricketMatch.getId(), 1)
                .isPresent()) {

            throw new IllegalStateException(
                    "First innings already exists");
        }

        // 7. Determine batting and bowling teams
        TeamRegistration battingTeam;
        TeamRegistration bowlingTeam;

        if (decision == TossDecision.BAT) {

            if (tossWinnerId.equals(teamAId)) {
                battingTeam = match.getTeamA();
                bowlingTeam = match.getTeamB();
            } else {
                battingTeam = match.getTeamB();
                bowlingTeam = match.getTeamA();
            }

        } else {

            if (tossWinnerId.equals(teamAId)) {
                bowlingTeam = match.getTeamA();
                battingTeam = match.getTeamB();
            } else {
                bowlingTeam = match.getTeamB();
                battingTeam = match.getTeamA();
            }
        }

        // 8. Validate striker belongs to batting team
        PlayerProfile striker =
                findPlayerInTeam(battingTeam, strikerId);

        if (striker == null) {
            throw new IllegalArgumentException(
                    "Striker does not belong to batting team");
        }

        // 9. Validate non-striker belongs to batting team
        PlayerProfile nonStriker =
                findPlayerInTeam(battingTeam, nonStrikerId);

        if (nonStriker == null) {
            throw new IllegalArgumentException(
                    "Non-striker does not belong to batting team");
        }

        // 10. Validate bowler belongs to bowling team
        PlayerProfile bowler =
                findPlayerInTeam(bowlingTeam, bowlerId);

        if (bowler == null) {
            throw new IllegalArgumentException(
                    "Bowler does not belong to bowling team");
        }

        // 11. Create first innings
        CricketInnings innings = new CricketInnings();

        innings.setCricketMatch(cricketMatch);
        innings.setInningsNumber(1);

        innings.setBattingTeam(battingTeam);
        innings.setBowlingTeam(bowlingTeam);

        innings.setTotalRuns(0);
        innings.setTotalWickets(0);
        innings.setLegalBalls(0);

        innings.setTotalExtras(0);
        innings.setWides(0);
        innings.setNoBalls(0);
        innings.setByes(0);
        innings.setLegByes(0);

        innings.setTarget(null);

        // Set opening players
        innings.setStrikerId(strikerId);
        innings.setNonStrikerId(nonStrikerId);
        innings.setCurrentBowlerId(bowlerId);

        innings.setStatus(
                CricketInnings.InningsStatus.IN_PROGRESS);

        // 12. Update CricketMatch
        cricketMatch.setCurrentInningsNumber(1);

        // 13. Update main Match status
        match.setStatus(MatchStatus.LIVE);

        // 14. Save database changes
        cricketInningsRepository.save(innings);
        cricketMatchRepository.save(cricketMatch);

        // 15. Return updated match state
        return buildMatchState(match, cricketMatch, innings);
    }


    @Override
    @Transactional
    public CricketMatchStateDTO startSecondInnings(
            Long matchId,
            Long strikerId,
            Long nonStrikerId,
            Long bowlerId) {

        // 1. Validate input
        if (matchId == null || strikerId == null
                || nonStrikerId == null || bowlerId == null) {

            throw new IllegalArgumentException(
                    "Match ID and all three player IDs are required");
        }

        if (strikerId.equals(nonStrikerId)) {
            throw new IllegalArgumentException(
                    "Striker and non-striker must be different");
        }

        // 2. Fetch Match and CricketMatch
        Match match = matchService.getById(matchId);

        if (match == null) {
            throw new IllegalArgumentException("Match not found");
        }

        CricketMatch cricketMatch = getCricketMatch(matchId);

        // 3. Match must already be LIVE
        if (match.getStatus() != MatchStatus.LIVE) {
            throw new IllegalStateException(
                    "Match must be LIVE to start the second innings");
        }

        // 4. Verify current innings number
        if (cricketMatch.getCurrentInningsNumber() != 2) {
            throw new IllegalStateException(
                    "Second innings is not ready to start");
        }

        // 5. Fetch first innings
        CricketInnings firstInnings =
                cricketInningsRepository
                        .findByCricketMatch_IdAndInningsNumber(
                                cricketMatch.getId(), 1)
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "First innings not found"));

        if (firstInnings.getStatus()
                != CricketInnings.InningsStatus.COMPLETED) {

            throw new IllegalStateException(
                    "First innings is not completed");
        }

        // 6. Fetch existing second innings
        CricketInnings secondInnings =
                cricketInningsRepository
                        .findByCricketMatch_IdAndInningsNumber(
                                cricketMatch.getId(), 2)
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "Second innings not found"));

        // 7. Prevent starting an already-started innings
        if (secondInnings.getStatus()
                != CricketInnings.InningsStatus.NOT_STARTED) {

            throw new IllegalStateException(
                    "Second innings has already started");
        }

        // 8. Get batting and bowling teams
        TeamRegistration battingTeam =
                secondInnings.getBattingTeam();

        TeamRegistration bowlingTeam =
                secondInnings.getBowlingTeam();

        if (battingTeam == null || bowlingTeam == null) {
            throw new IllegalStateException(
                    "Second innings teams are not assigned");
        }

        // 9. Validate opening striker
        PlayerProfile striker =
                findPlayerInTeam(battingTeam, strikerId);

        if (striker == null) {
            throw new IllegalArgumentException(
                    "Striker does not belong to batting team");
        }

        // 10. Validate opening non-striker
        PlayerProfile nonStriker =
                findPlayerInTeam(battingTeam, nonStrikerId);

        if (nonStriker == null) {
            throw new IllegalArgumentException(
                    "Non-striker does not belong to batting team");
        }

        // 11. Validate opening bowler
        PlayerProfile bowler =
                findPlayerInTeam(bowlingTeam, bowlerId);

        if (bowler == null) {
            throw new IllegalArgumentException(
                    "Bowler does not belong to bowling team");
        }

        // 12. Assign opening players
        secondInnings.setStrikerId(strikerId);
        secondInnings.setNonStrikerId(nonStrikerId);
        secondInnings.setCurrentBowlerId(bowlerId);

        secondInnings.setBowlerSelectionPending(false);

        secondInnings.setStatus(
                CricketInnings.InningsStatus.IN_PROGRESS);

        // 13. Save existing second innings
        cricketInningsRepository.save(secondInnings);

        // 14. Return updated match state
        return buildMatchState(match, cricketMatch, secondInnings);
    }

    
    @Override
    public CricketMatchStateDTO selectNextBowler(Long matchId, Long playerId) {

        // 1. Validate player ID
        if (playerId == null) {
            throw new IllegalArgumentException("Bowler ID cannot be null");
        }

        // 2. Get match and validate its status
        Match match = matchService.getById(matchId);

        if (match.getStatus() == null ||
                !"LIVE".equals(match.getStatus().name())) {
            throw new IllegalArgumentException("Match is not live");
        }

        // 3. Get cricket match and current innings
        CricketMatch cricketMatch = getCricketMatch(matchId);
        CricketInnings innings = getCurrentInnings(cricketMatch);

        // 4. Ensure innings is in progress
        if (innings.getStatus() == null ||
                !"IN_PROGRESS".equals(innings.getStatus().name())) {
            throw new IllegalArgumentException("Innings is not in progress");
        }

        // 5. Ensure the previous over is completed
        int legalBalls = innings.getLegalBalls();

        if (legalBalls == 0 || legalBalls % 6 != 0) {
            throw new IllegalArgumentException(
                    "The current over is not completed yet"
            );
        }

        //check whether a bowler selection is actually pending
        if (!innings.isBowlerSelectionPending()) {
            throw new IllegalArgumentException(
                    "Next bowler selection is not pending"
            );
        }

        // 6. Prevent the previous bowler from bowling consecutive overs
        if (playerId.equals(innings.getCurrentBowlerId())) {
            throw new IllegalArgumentException(
                    "The same bowler cannot bowl consecutive overs"
            );
        }

        // 7. Verify that the selected player belongs to the bowling team
        findPlayerInTeam(innings.getBowlingTeam(), playerId);

        // 8. Update the current bowler
        innings.setCurrentBowlerId(playerId);

        updateInningsStatus(innings);
        innings.setBowlerSelectionPending(false);

        // 9. Save updated innings
        cricketInningsRepository.save(innings);

        // 10. Return updated scoreboard
        return buildMatchState(match, cricketMatch, innings);
    }
}

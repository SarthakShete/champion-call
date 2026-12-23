package com.champions_Call.Form.Managing_Score.Cricket;

import java.util.List;

public record CricketMatchStateDTO(

        Long matchId,

        // required for undo
        String latestEventId,


        // Match information
        String matchStatus,
        String battingTeam,
        String bowlingTeam,

        Long teamAId,
        Long teamBId,

        // Toss information
        Long tossWinnerTeamId,
        String tossDecision,    

        // Innings score
        int totalRuns,
        int wickets,
        int overs,
        int balls,
        double runRate,
        int target,
        int runsRequired,

        // Current players
        Batter currentStriker,
        Batter currentNonStriker,
        Bowler currentBowler,

        // Recent deliveries
        List<String> recentBalls,

        // Extras
        int totalExtras,
        int wides,
        int noBalls,
        int byes,
        int legByes,

        // Current innings
        int inningsNumber,
        boolean awaitingNextBowler,

        String firstInningsBattingTeam,
        int firstInningsTotalRuns,
        int firstInningsWickets,
        int firstInningsOvers,
        int firstInningsBalls


) {

    public record Batter(
            Long playerId,
            String playerName,
            int runs,
            int ballsFaced,
            int fours,
            int sixes,
            double strikeRate
    ) {}

    public record Bowler(
            Long playerId,
            String playerName,
            int overs,
            int balls,
            int runsConceded,
            int wickets,
            int maidens,
            double economy
    ) {}
}
package com.champions_Call.service;

import com.champions_Call.Form.Managing_Score.Cricket.CricketMatchSquadsDTO;
import com.champions_Call.Form.Managing_Score.Cricket.CricketMatchStateDTO;
import com.champions_Call.Form.Managing_Score.Cricket.CricketScoringRequest;
import com.champions_Call.Form.Managing_Score.Cricket.TossRequest;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketMatch.TossDecision;


public interface CricketScoringService {

  // Processes the scoring event and updates the match score. We'll create this service separately.

    CricketMatchStateDTO processScoringEvent(CricketScoringRequest request);

    CricketMatchStateDTO getMatchState(Long matchId);
    

    // Saves toss details and initializes the first innings.
    CricketMatchStateDTO initializeFirstInnings(TossRequest request);

    void saveToss(Long matchId, Long tossWinnerTeamId,TossDecision decision);

    CricketMatchSquadsDTO getMatchSquads(Long matchId);

    public CricketMatchStateDTO startMatch(Long matchId,Long strikerId,Long nonStrikerId, Long bowlerId);
    
    // Initializes the second innings with opening players.
    CricketMatchStateDTO startSecondInnings(
        Long matchId,
        Long strikerId,
        Long nonStrikerId,
        Long bowlerId
    );

    CricketMatchStateDTO selectIncomingBatter(
        Long matchId,
        Long playerId);

    CricketMatchStateDTO selectNextBowler(Long matchId, Long playerId);
  
}


package com.champions_Call.Controller;

import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseBody;

import com.champions_Call.Form.Managing_Score.Cricket.CricketMatchSquadsDTO;
import com.champions_Call.Form.Managing_Score.Cricket.CricketMatchStateDTO;
import com.champions_Call.Form.Managing_Score.Cricket.CricketScoringRequest;
import com.champions_Call.Form.Managing_Score.Cricket.IncomingBatterRequest;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketMatch.TossDecision;
import com.champions_Call.service.CricketScoringService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import java.util.Map;

@Controller
public class CricketWebSocketController {

    private final CricketScoringService cricketScoringService;
    private final SimpMessagingTemplate messagingTemplate;

    public CricketWebSocketController(
            CricketScoringService cricketScoringService,
            SimpMessagingTemplate messagingTemplate) {

        this.cricketScoringService = cricketScoringService;
        this.messagingTemplate = messagingTemplate;
    }

    // Receives scoring events from the frontend.
    // WebSocketAuthInterceptor checks whether the sender is authorized
    // before this method is executed.
    @MessageMapping("/matches/{matchId}/cricket/events")
    public void handleScoringEvents(
            @DestinationVariable Long matchId,
            CricketScoringRequest request) {

        // Ensure the request contains the same match ID as the destination.
        if (request == null || !matchId.equals(request.matchId())) {
            throw new IllegalArgumentException("Match Id mismatched...");
        }

        // Process the scoring event and get the updated scoreboard.
        CricketMatchStateDTO updatedScore =
                cricketScoringService.processScoringEvent(request);

        // Broadcast the updated scoreboard to all subscribed viewers.
        messagingTemplate.convertAndSend(
                "/topic/matches/" + matchId + "/cricket",
                updatedScore);
    }

    // Allows viewers to fetch the current scoreboard.
    @GetMapping("/api/public/matches/{matchId}/cricket/state")
    @ResponseBody
    public CricketMatchStateDTO getState(@PathVariable Long matchId) {
        return cricketScoringService.getMatchState(matchId);
    }

    // Handles exceptions thrown inside controller message handling.
    @MessageExceptionHandler
    @SendToUser("/queue/errors")
    public String handleError(Exception ex) {
        return ex.getMessage();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadState(IllegalArgumentException ex) {
        String message = ex.getMessage() == null ? "Invalid request" : ex.getMessage();
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", message));
    }

    // Saves toss details for a cricket match.
    @PostMapping("/api/scorer/match/{matchId}/toss")
    @ResponseBody
    public ResponseEntity<Map<String, String>> saveToss(
            @PathVariable Long matchId,
            @RequestBody Map<String, String> request) {

        System.out.println("The toss winner is : "+matchId);

        Long tossWinnerTeamId =
                Long.valueOf(request.get("tossWinnerTeamId"));

        TossDecision decision =
                TossDecision.valueOf(request.get("tossDecision").toUpperCase());

        cricketScoringService.saveToss(
                matchId,
                tossWinnerTeamId,
                decision
        );

        return ResponseEntity.ok(
                Map.of("message", "Toss saved successfully")
        );
    }

    // Fetch real squads of both teams for a cricket match.
    @GetMapping("/api/public/matches/{matchId}/cricket/squads")
    @ResponseBody
    public ResponseEntity<CricketMatchSquadsDTO> getMatchSquads(
            @PathVariable Long matchId) {

        CricketMatchSquadsDTO squads =
                cricketScoringService.getMatchSquads(matchId);

        return ResponseEntity.ok(squads);
    }


    @PostMapping("/api/scorer/match/{matchId}/start")
    @ResponseBody
    public ResponseEntity<CricketMatchStateDTO> startMatch(
            @PathVariable Long matchId,
            @RequestBody Map<String, Long> request) {

        CricketMatchStateDTO state =
                cricketScoringService.startMatch(
                        matchId,
                        request.get("strikerId"),
                        request.get("nonStrikerId"),
                        request.get("bowlerId")
                );

        return ResponseEntity.ok(state);
    }

        @PostMapping("/api/scorer/match/{matchId}/incoming-batter")
                public ResponseEntity<CricketMatchStateDTO> selectIncomingBatter(
                        @PathVariable Long matchId,
                        @RequestBody IncomingBatterRequest request) {

                CricketMatchStateDTO state =
                        cricketScoringService.selectIncomingBatter(
                                matchId,
                                request.playerId());

                messagingTemplate.convertAndSend(
                        "/topic/matches/" + matchId + "/cricket",
                        state);

                return ResponseEntity.ok(state);
        }

        @PostMapping("/api/scorer/match/{matchId}/next-bowler")
        @ResponseBody
        public ResponseEntity<CricketMatchStateDTO> selectNextBowler(
                @PathVariable Long matchId,
                @RequestBody Map<String, Long> request) {

                CricketMatchStateDTO state =
                        cricketScoringService.selectNextBowler(
                                matchId,
                                request.get("playerId")
                        );

                messagingTemplate.convertAndSend(
                        "/topic/matches/" + matchId + "/cricket",
                        state
                );

                return ResponseEntity.ok(state);
        }

        
        @PostMapping("/api/scorer/match/{matchId}/start-second-innings")
        @ResponseBody
        public ResponseEntity<CricketMatchStateDTO> startSecondInnings(
                @PathVariable Long matchId,
                @RequestBody Map<String, Long> request) {

                CricketMatchStateDTO state =
                        cricketScoringService.startSecondInnings(
                                matchId,
                                request.get("strikerId"),
                                request.get("nonStrikerId"),
                                request.get("bowlerId")
                        );

                messagingTemplate.convertAndSend(
                        "/topic/matches/" + matchId + "/cricket",
                        state
                );

                return ResponseEntity.ok(state);
        }




}

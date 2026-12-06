package com.champions_Call.Understanding;

import java.net.http.WebSocket;

import javax.swing.Spring;

import org.aspectj.weaver.ast.And;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.config.ChannelRegistration;

import com.champions_Call.Configuration.WebSocketAuthInterceptor;
import com.champions_Call.Configuration.WebSocketConfig;
import com.champions_Call.Controller.CricketWebSocketController;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketMatch;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketPlayerStats;

public class websocket {

//   step 1 : 
//   first we create a controller to 
//   we need a dedicated place to handle communication between:
//   a: Organizer's scoring page.
//   b : Spring Boot backend.
//   c : Players and viewers watching the match.

    // step 2 : create a constructor 

    // Why constructor injection? Spring automatically provides these dependencies when creating the controller. Using final ensures they cannot be reassigned.

    // CricketScoringService: Processes the scoring event and updates the match score. We'll create this service separately.

    // SimpMessagingTemplate: Sends the updated score to all clients subscribed to that match's WebSocket topic.


    // step 3 : creating a method of handleScoringEvents

    // step 4 : creating new DTO for sending the data from the backend to frontend...   

    // step 5 : fetching the match using the match id

    // step 6 : check to the match status it should not be a completed or cancelled

    // step 7 :we need to decide which team is currently batting and which team is bowling.     

    // 8 : created four entity :
    // CricketMatch
    // CricketInnings
    // CricketPlayerStats
    // CricketBallEvent


    // The complete request flow

                //     Frontend JavaScript
                // Sends scoring request using STOMP
                //             |
                //             |
                        // WebSocketConfig
                    // Registers the inbound interceptor
                //             |
                //             |
                    // WebSocketAuthInterceptor
                // Checks organizer/scorer authorization
                //             |
                //             |
                    // CricketWebSocketController
                    // Processes the scoring request
                //             |
                //             |
                    // CricketScoringService
                    // Updates the cricket score
                //             |
                //             |
                    // SimpMessagingTemplate
                    // Broadcasts updated scoreboard to subscribers

    // How did we connect the interceptor?

    // We connected it inside WebSocketConfig.java using this method:
    // @Override
    // public void configureClientInboundChannel(ChannelRegistration registration) {

    //     // Register interceptor for incoming WebSocket messages.
    //     registration.interceptors(webSocketAuthInterceptor);
    // }


    // And we inject the interceptor through the constructor:
    // private final WebSocketAuthInterceptor webSocketAuthInterceptor;

    // public WebSocketConfig(WebSocketAuthInterceptor webSocketAuthInterceptor) {
    //     this.webSocketAuthInterceptor = webSocketAuthInterceptor;
    // }


    // 3. What happens internally?
    // When JavaScript sends:
    // stompClient.publish({
    //     destination: "/app/matches/10/cricket/events",
    //     body: JSON.stringify(request)
    // });


    // Spring receives that STOMP message :

    // - WebSocketConfig has registered our interceptor.
    // - Spring invokes WebSocketAuthInterceptor.preSend() before dispatching the message.
    // - The interceptor checks whether the sender is authorized.
    // - If authorized, it returns the message.
    // - Spring forwards the message to CricketWebSocketController.
    // - If unauthorized, the interceptor rejects the message, so the controller does not process it.
}

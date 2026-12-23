package com.champions_Call.Form.Tournament;

import java.util.Map;

public record TournamentRulesResponseDTO(
    Map<String, Object> cricket,
    Map<String, Object> football,
    Map<String, Object> kabaddi,
    Map<String, Object> tournament) {
}

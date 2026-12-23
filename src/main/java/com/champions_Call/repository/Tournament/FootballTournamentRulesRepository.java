package com.champions_Call.repository.Tournament;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.champions_Call.model.Tournament.FootballTournamentRules;

@Repository 
public interface FootballTournamentRulesRepository extends JpaRepository<FootballTournamentRules,Long>{

  Optional<FootballTournamentRules> findByTournament_Id(Long tournamentId);
  
} 

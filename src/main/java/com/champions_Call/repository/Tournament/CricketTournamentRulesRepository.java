package com.champions_Call.repository.Tournament;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.champions_Call.model.Tournament.CricketTournamentRules;

@Repository 
public interface CricketTournamentRulesRepository extends JpaRepository<CricketTournamentRules,Long>{

  Optional<CricketTournamentRules> findByTournament_Id(Long tournamentId);

}

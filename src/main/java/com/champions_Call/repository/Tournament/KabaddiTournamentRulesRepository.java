package com.champions_Call.repository.Tournament;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.champions_Call.model.Tournament.KabaddiTournamentRules;

@Repository 
public interface KabaddiTournamentRulesRepository extends JpaRepository<KabaddiTournamentRules,Long>{

  Optional<KabaddiTournamentRules> findByTournament_Id(Long tournamentId);
}

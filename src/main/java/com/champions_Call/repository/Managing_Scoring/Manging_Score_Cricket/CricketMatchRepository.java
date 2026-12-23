package com.champions_Call.repository.Managing_Scoring.Manging_Score_Cricket;

import com.champions_Call.model.Manging_Scoring.Cricket.CricketBallEvent;
import com.champions_Call.model.Manging_Scoring.Cricket.CricketMatch;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository 
public interface CricketMatchRepository extends JpaRepository<CricketMatch
,Long>{

  
  Optional<CricketMatch> findByMatch_Id(Long matchId);

  boolean existsByMatch_Id(Long matchId);
}

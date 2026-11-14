package com.example.cinem.landing.repository;

import com.example.cinem.landing.entity.LandingHeroSlide;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LandingHeroSlideRepository extends JpaRepository<LandingHeroSlide, Long> {

    List<LandingHeroSlide> findByIsActiveTrueOrderByDisplayOrderAscCreatedAtDesc();

    List<LandingHeroSlide> findAllByOrderByDisplayOrderAscCreatedAtDesc();
}

package com.example.cinem.landing.service;

import com.example.cinem.landing.dto.CreateHeroSlideRequest;
import com.example.cinem.landing.dto.LandingHeroSlideDTO;
import com.example.cinem.landing.dto.ReorderHeroSlidesRequest;
import com.example.cinem.landing.dto.UpdateHeroSlideRequest;

import java.util.List;

public interface LandingService {

    List<LandingHeroSlideDTO> getActiveHeroSlides();

    List<LandingHeroSlideDTO> getAllHeroSlides();

    LandingHeroSlideDTO createHeroSlide(CreateHeroSlideRequest request, Long managerId);

    LandingHeroSlideDTO updateHeroSlide(Long id, UpdateHeroSlideRequest request, Long managerId);

    void reorderHeroSlides(ReorderHeroSlidesRequest request, Long managerId);

    LandingHeroSlideDTO toggleHeroSlideActive(Long id, Long managerId);

    void deleteHeroSlide(Long id, Long managerId);
}

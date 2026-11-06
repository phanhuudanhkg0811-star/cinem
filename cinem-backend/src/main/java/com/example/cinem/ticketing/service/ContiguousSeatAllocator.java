package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.entity.PhysicalSeat;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Core algorithm for UC08: Group Booking - Automatic Contiguous Seat Allocation.
 * Finds the optimal cluster of N contiguous available seats in the theater
 * closest to the center of the screen without physical aisle gaps.
 */
@Component
public class ContiguousSeatAllocator {

    public record ScoredCluster(
            List<PhysicalSeat> seats,
            double score,
            String rowLabel,
            int startColumn,
            int endColumn
    ) {}

    public Optional<List<PhysicalSeat>> findBestCluster(
            List<PhysicalSeat> allSeats,
            Set<Long> bookedSeatIds,
            Map<Long, String> activeLocks,
            String clientToken,
            int groupSize,
            String preferredSeatType
    ) {
        if (allSeats == null || allSeats.isEmpty() || groupSize < 2) {
            return Optional.empty();
        }

        // Group seats by row
        Map<String, List<PhysicalSeat>> seatsByRow = allSeats.stream()
                .collect(Collectors.groupingBy(
                        PhysicalSeat::getSeatRow,
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        List<String> sortedRows = new ArrayList<>(seatsByRow.keySet());
        Collections.sort(sortedRows);
        int totalRows = sortedRows.size();

        // Calculate maximum column across the room
        int maxColumn = allSeats.stream()
                .mapToInt(PhysicalSeat::getSeatColumn)
                .max()
                .orElse(10);

        // Optimal viewing row: around 60% of the room depth (0-indexed)
        int optimalRowIdx = Math.max(0, (int) Math.round(totalRows * 0.6) - 1);
        double midColumn = (maxColumn + 1) / 2.0;

        List<ScoredCluster> candidateClusters = new ArrayList<>();

        for (int rIdx = 0; rIdx < sortedRows.size(); rIdx++) {
            String row = sortedRows.get(rIdx);
            List<PhysicalSeat> rowSeats = new ArrayList<>(seatsByRow.get(row));
            // Sort by column ascending
            rowSeats.sort(Comparator.comparingInt(PhysicalSeat::getSeatColumn));

            int rowDist = Math.abs(rIdx - optimalRowIdx);

            // Slide a window of size groupSize
            for (int i = 0; i <= rowSeats.size() - groupSize; i++) {
                List<PhysicalSeat> window = rowSeats.subList(i, i + groupSize);

                if (!isValidContiguousWindow(window, bookedSeatIds, activeLocks, clientToken, preferredSeatType)) {
                    continue;
                }

                int startCol = window.get(0).getSeatColumn();
                int endCol = window.get(window.size() - 1).getSeatColumn();
                double clusterMidCol = (startCol + endCol) / 2.0;
                double colDist = Math.abs(clusterMidCol - midColumn);

                // VIP bonus: if cluster consists of VIP seats, give a bonus when ANY preference
                double vipBonus = 0.0;
                boolean isVip = window.stream().allMatch(s -> "VIP".equalsIgnoreCase(s.getSeatType()));
                if (isVip && (preferredSeatType == null || "ANY".equalsIgnoreCase(preferredSeatType))) {
                    vipBonus = 2.0;
                }

                // Orphan seat penalty: leaving 1 isolated empty seat
                double orphanPenalty = 0.0;
                // Check left orphan
                if (i > 0) {
                    PhysicalSeat leftSeat = rowSeats.get(i - 1);
                    if (isAvailable(leftSeat, bookedSeatIds, activeLocks, clientToken)) {
                        boolean leftWallOrUnavailable = (i - 1 == 0) ||
                                !isAvailable(rowSeats.get(i - 2), bookedSeatIds, activeLocks, clientToken) ||
                                (rowSeats.get(i - 1).getSeatColumn() - rowSeats.get(i - 2).getSeatColumn() > 1);
                        if (leftWallOrUnavailable) {
                            orphanPenalty += 5.0;
                        }
                    }
                }
                // Check right orphan
                if (i + groupSize < rowSeats.size()) {
                    PhysicalSeat rightSeat = rowSeats.get(i + groupSize);
                    if (isAvailable(rightSeat, bookedSeatIds, activeLocks, clientToken)) {
                        boolean rightWallOrUnavailable = (i + groupSize == rowSeats.size() - 1) ||
                                !isAvailable(rowSeats.get(i + groupSize + 1), bookedSeatIds, activeLocks, clientToken) ||
                                (rowSeats.get(i + groupSize + 1).getSeatColumn() - rowSeats.get(i + groupSize).getSeatColumn() > 1);
                        if (rightWallOrUnavailable) {
                            orphanPenalty += 5.0;
                        }
                    }
                }

                double score = (rowDist * 3.0) + (colDist * 1.5) + orphanPenalty - vipBonus;

                candidateClusters.add(new ScoredCluster(window, score, row, startCol, endCol));
            }
        }

        if (candidateClusters.isEmpty()) {
            return Optional.empty();
        }

        // Sort by score ascending (lowest score is best)
        candidateClusters.sort(Comparator.comparingDouble(ScoredCluster::score));

        return Optional.of(new ArrayList<>(candidateClusters.get(0).seats()));
    }

    private boolean isValidContiguousWindow(
            List<PhysicalSeat> window,
            Set<Long> bookedSeatIds,
            Map<Long, String> activeLocks,
            String clientToken,
            String preferredSeatType
    ) {
        for (int j = 0; j < window.size(); j++) {
            PhysicalSeat current = window.get(j);

            // 1. Must be physically active and available
            if (!isAvailable(current, bookedSeatIds, activeLocks, clientToken)) {
                return false;
            }

            // 2. No BLOCKED seats
            if ("BLOCKED".equalsIgnoreCase(current.getSeatType())) {
                return false;
            }

            // 3. Avoid SWEETBOX seats unless specifically matched
            if ("SWEETBOX".equalsIgnoreCase(current.getSeatType()) && !"SWEETBOX".equalsIgnoreCase(preferredSeatType)) {
                return false;
            }

            // 4. Preferred seat type filter
            if (preferredSeatType != null && !preferredSeatType.isBlank() && !"ANY".equalsIgnoreCase(preferredSeatType)) {
                if (!preferredSeatType.equalsIgnoreCase(current.getSeatType())) {
                    return false;
                }
            }

            // 5. Must be strictly adjacent in columns (no aisle gap)
            if (j < window.size() - 1) {
                PhysicalSeat next = window.get(j + 1);
                if (next.getSeatColumn() != current.getSeatColumn() + 1) {
                    return false; // gap in columns = aisle!
                }
            }
        }

        return true;
    }

    private boolean isAvailable(
            PhysicalSeat seat,
            Set<Long> bookedSeatIds,
            Map<Long, String> activeLocks,
            String clientToken
    ) {
        if (seat == null) return false;
        if (Boolean.FALSE.equals(seat.getIsActive())) return false;
        if (bookedSeatIds != null && bookedSeatIds.contains(seat.getId())) return false;
        if (activeLocks != null && activeLocks.containsKey(seat.getId())) {
            String holder = activeLocks.get(seat.getId());
            // Available if held by the exact same clientToken
            return clientToken != null && clientToken.equals(holder);
        }
        return true;
    }
}


package com.example.cinem.pos.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "fnb_order_lines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FnbOrderLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fnb_order_id", nullable = false)
    private FnbOrder fnbOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fnb_item_id", nullable = false)
    private FnbItem fnbItem;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "subtotal_price", nullable = false)
    private Integer subtotalPrice;
}


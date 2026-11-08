package com.example.cinem.common.audit;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * Writes audit_logs rows inside the caller's transaction.
 * Generic counterpart of the pricing-specific writer, for modules outside revenue.
 */
@Component
public class AuditLogWriter {

    @PersistenceContext
    private EntityManager entityManager;

    public void record(Long userId, String action, String entityName, String entityId, String summary) {
        entityManager
                .createNativeQuery("INSERT INTO audit_logs (user_id, action, entity_name, entity_id, details) "
                        + "VALUES (:userId, :action, :entityName, :entityId, to_jsonb(CAST(:summary AS text)))")
                .setParameter("userId", userId)
                .setParameter("action", action)
                .setParameter("entityName", entityName)
                .setParameter("entityId", entityId)
                .setParameter("summary", summary)
                .executeUpdate();
    }
}

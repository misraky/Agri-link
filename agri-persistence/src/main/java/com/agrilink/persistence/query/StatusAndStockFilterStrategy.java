package com.agrilink.persistence.query;

import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.UserStatus;
import com.agrilink.domain.model.ProductSearchCriteria;
import com.agrilink.persistence.entity.ProductEntity;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

@Component
public class StatusAndStockFilterStrategy implements ProductFilterStrategy {
    @Override
    public Specification<ProductEntity> toSpecification(ProductSearchCriteria criteria) {
        if (criteria.status() == null && !criteria.onlyInStock()) {
            return null;
        }
        return (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (criteria.status() != null) {
                preds.add(cb.equal(root.get("status"), criteria.status()));
                if (criteria.status() == ProductStatus.ACTIVE && criteria.sellerId() == null) {
                    preds.add(cb.isTrue(root.get("category").get("active")));
                    preds.add(cb.equal(root.get("seller").get("status"), UserStatus.ACTIVE));
                }
            }
            if (criteria.onlyInStock()) {
                preds.add(cb.greaterThan(root.get("quantity"), BigDecimal.ZERO));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
    }
}
